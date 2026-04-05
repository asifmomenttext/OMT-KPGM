  import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, Col, DatePicker, Input, Modal, Popover, Row, Spin, Table, message } from "antd";
import { DownloadOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { connect } from "react-redux";
import moment from "moment";
import ApexChart from "react-apexcharts";
import {
  getInstancesMetricsFunc,
  getDashboardDetailsFunc,
  getTaskStatusForReportFunc,
  startDownloadObligationReportFunc,
} from "../../../apis/dashboard/metrics";
import {
  BACKEND_URL_2,
  LIST_DASHBOARD_DATA,
  LIST_DASHBOARD_DATA_LOADING,
  RESET_DASHBOARD_CACHE,
} from "../../../actions/types";

const { RangePicker } = DatePicker;

const DASHBOARD_CATEGORIES = [
  "Contracts",
  "Obligations",
  "TeamObligation",
  "TeamObligationUsers",
  "DueDateManager",
];

/** Same chart pixel height + card shell so all overview cards align. */
const OVERVIEW_CHART_HEIGHT = 280;
const OVERVIEW_CARD_MIN_HEIGHT = 404;
const overviewChartCardCommon = {
  bordered: true,
  style: {
    borderRadius: 8,
    marginBottom: 0,
    width: "100%",
    minHeight: OVERVIEW_CARD_MIN_HEIGHT,
    height: "100%",
    display: "flex",
    flexDirection: "column",
  },
  bodyStyle: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "stretch",
    minHeight: OVERVIEW_CHART_HEIGHT,
  },
};

const formatDate = (m) => (m && m.isValid() ? m.format("DD-MM-YYYY") : null);
const isUserRoleSelected = () =>
  String(localStorage.getItem("role") || "")
    .trim()
    .toUpperCase() === "USER";

const OBLIGATION_OVERVIEW_DATE_RANGE_KEY = "omt_obligation_overview_date_range";

const readStoredDateRange = () => {
  try {
    const raw = localStorage.getItem(OBLIGATION_OVERVIEW_DATE_RANGE_KEY);
    if (!raw) return null;
    const pair = JSON.parse(raw);
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    const start = moment(pair[0], ["YYYY-MM-DD", moment.ISO_8601], true);
    const end = moment(pair[1], ["YYYY-MM-DD", moment.ISO_8601], true);
    if (!start.isValid() || !end.isValid()) return null;
    return [start, end];
  } catch {
    return null;
  }
};

const normalizeCategories = (arr) =>
  Array.isArray(arr) ? [...arr].map((x) => String(x)).sort() : [];

/**
 * get-task-status / instances-metrics may return rows as a bare array, nested under data/rows/items,
 * or as a JSON string. Redux + charts expect an array of row objects.
 */
const normalizeInstancesMetricsRows = (raw, depth = 0) => {
  if (raw == null || depth > 6) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    const t = raw.trim();
    if (!t) return [];
    try {
      return normalizeInstancesMetricsRows(JSON.parse(t), depth + 1);
    } catch {
      return [];
    }
  }
  if (typeof raw === "object") {
    const keys = ["data", "rows", "records", "items", "instances", "result", "list", "obligations"];
    for (const k of keys) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) continue;
      const inner = raw[k];
      if (Array.isArray(inner)) return inner;
      if (inner != null && typeof inner === "object") {
        const nested = normalizeInstancesMetricsRows(inner, depth + 1);
        if (nested.length) return nested;
      }
    }
  }
  return [];
};

/** Same shape for sync `get-instances-metrics` and final `get-task-status` payloads. */
const extractMetricsRowsFromResponseBody = (body) => {
  if (body == null) return [];
  if (Array.isArray(body)) return normalizeInstancesMetricsRows(body);
  if (typeof body !== "object") return [];
  const rawPayload =
    body.data !== undefined && body.data !== null
      ? body.data
      : body.payload ??
        body.rows ??
        body.records ??
        body.items ??
        body.list ??
        body.instances ??
        body.result;
  return normalizeInstancesMetricsRows(rawPayload);
};

const extractGetStatsFromResponseBody = (body) => {
  if (body == null || typeof body !== "object") return null;
  const gs = body.getStats;
  return gs != null && typeof gs === "object" ? gs : null;
};

const extractMetricsTotalFromResponseBody = (body) => {
  if (body == null || typeof body !== "object") return null;
  const t = body.total;
  if (t == null || t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

const STATUS_ORDER = [
  "Draft",
  "Inactive",
  "Completed",
  "Archived",
  "In-Progress",
  "Over Due",
  "Not Yet Due",
  "Due",
];

const mapStatusKeyToLabel = (key) => {
  const normalized = String(key || "").toLowerCase().trim();
  if (normalized === "in_progress") return "In-Progress";
  if (normalized === "over_due") return "Over Due";
  if (normalized === "not_yet_due") return "Not Yet Due";
  return normalized
    .split("_")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ");
};

/** Chart slice label → `category` for `metrics/get-dashboard-details` (and legacy report filters). */
const chartLabelToDashboardCategory = (chartLabel) => {
  const s = String(chartLabel || "").trim();
  if (s === "In-Progress") return "In Progress";
  return s;
};

const STATUS_REPORT_MODAL_PAGE_SIZE = 20;

const dedupeStatusReportRows = (arr) => {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  return arr.filter((row, idx) => {
    const parts = [
      row?.report_number,
      row?.id ?? row?.task_id,
      row?.obligation_id,
      row?.contract_id,
    ].filter((v) => v != null && v !== "");
    const key = parts.length > 0 ? parts.join("-") : `idx-${idx}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const statusModalDash = (v) => {
  if (v == null || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
};

const statusModalObligationName = (row) =>
  row?.obligation_name ?? row?.obligation_title ?? row?.o_title ?? "";

const statusModalObligationStatus = (row) =>
  row?.obligation_status ?? row?.status ?? row?.user_status ?? row?.admin_status ?? "";

const statusModalClause = (row) => {
  const no = row?.clause_no != null && String(row.clause_no).trim() !== "" ? String(row.clause_no).trim() : "";
  const name = row?.clause_name != null && String(row.clause_name).trim() !== "" ? String(row.clause_name).trim() : "";
  if (!no && !name) return "—";
  if (no && name) return `${no} — ${name}`;
  return no || name;
};

/** Client-side modal search for USER role (no second `get-dashboard-details` call). */
const statusModalRowMatchesSearch = (row, term) => {
  const t = String(term || "").trim().toLowerCase();
  if (!t) return true;
  const statusStr = String(statusModalObligationStatus(row) ?? "").toLowerCase();
  const parts = [
    statusModalObligationName(row),
    row?.report_number,
    row?.obligation_id,
    row?.contract_id,
    row?.obligation_description,
    statusStr,
    row?.due_date,
    row?.types,
    row?.frequency,
    row?.priority,
    row?.owner,
    row?.approver,
  ].map((x) => String(x ?? "").toLowerCase());
  return parts.some((p) => p.includes(t));
};

/** Columns aligned with `get-obligation-status-report` / comprehensive obligation row shape. */
const STATUS_MODAL_TABLE_COLUMNS = [
  { title: "Obligation ID", dataIndex: "obligation_id", key: "obligation_id", width: 120, ellipsis: true, render: (v) => statusModalDash(v) },
  {
    title: "Obligation name",
    key: "obligation_name",
    width: 200,
    ellipsis: true,
    render: (_, row) => statusModalDash(statusModalObligationName(row)),
  },
  {
    title: "Description",
    dataIndex: "obligation_description",
    key: "obligation_description",
    width: 220,
    ellipsis: true,
    render: (v) => statusModalDash(v),
  },
  { title: "Report number", dataIndex: "report_number", key: "report_number", width: 200, ellipsis: true, render: (v) => statusModalDash(v) },
  {
    title: "Status",
    key: "obligation_status",
    width: 120,
    ellipsis: true,
    render: (_, row) => statusModalDash(statusModalObligationStatus(row)),
  },
  { title: "Due date", dataIndex: "due_date", key: "due_date", width: 110, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Completed date", dataIndex: "completed_date", key: "completed_date", width: 120, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Priority", dataIndex: "priority", key: "priority", width: 90, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Type", dataIndex: "types", key: "types", width: 110, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Frequency", dataIndex: "frequency", key: "frequency", width: 110, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Category", dataIndex: "obligation_category", key: "obligation_category", width: 140, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Performance", dataIndex: "performance_type", key: "performance_type", width: 120, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Responsibility", dataIndex: "responsibility", key: "responsibility", width: 110, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Contract ID", dataIndex: "contract_id", key: "contract_id", width: 100, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Contract type", dataIndex: "contract_type", key: "contract_type", width: 110, ellipsis: true, render: (v) => statusModalDash(v) },
  {
    title: "Contract entity",
    key: "contract_entity",
    width: 140,
    ellipsis: true,
    render: (_, row) => statusModalDash(row?.contract_entity_name || row?.contract_entity),
  },
  { title: "Party", dataIndex: "party_name", key: "party_name", width: 120, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Counterparty", dataIndex: "counterparty_name", key: "counterparty_name", width: 120, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Owner", dataIndex: "owner", key: "owner", width: 200, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Approver", dataIndex: "approver", key: "approver", width: 200, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Contract owner", dataIndex: "contract_owner", key: "contract_owner", width: 200, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Company", dataIndex: "company", key: "company", width: 140, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Clause", key: "clause", width: 160, ellipsis: true, render: (_, row) => statusModalClause(row) },
  { title: "Effective date", dataIndex: "effective_date", key: "effective_date", width: 140, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Expiration date", dataIndex: "expiration_date", key: "expiration_date", width: 140, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Amendments", dataIndex: "amendments", key: "amendments", width: 120, ellipsis: true, render: (v) => statusModalDash(v) },
  { title: "Amendment", dataIndex: "amendment", key: "amendment", width: 96, render: (v) => statusModalDash(v) },
];

const toTitle = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

/** Sum all numeric values under keys in getStats approver / owner / contract_owner maps. */
const isStakeholderCountMap = (obj) =>
  obj != null && typeof obj === "object" && !Array.isArray(obj);

const sumStakeholderBucketValues = (obj) => {
  if (!isStakeholderCountMap(obj)) return 0;
  let sum = 0;
  for (const key of Object.keys(obj)) {
    if (String(key).trim() === "") continue;
    const v = obj[key];
    sum += Number(v) || 0;
  }
  return sum;
};

/** Row fallback: same semantics as API maps — per-email counts, then sum all bucket values. */
const tallyStakeholderFieldFromRows = (rowList, field) => {
  const acc = {};
  rowList.forEach((r) => {
    const k = String(r?.[field] ?? "").trim();
    if (!k) return;
    acc[k] = (acc[k] || 0) + 1;
  });
  return Object.values(acc).reduce((s, v) => s + (Number(v) || 0), 0);
};

/** One color per bar when plotOptions.bar.distributed is true (cycles if more bars than entries). */
const OVERVIEW_DISTRIBUTED_BAR_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
  "#8b5cf6",
  "#84cc16",
  "#f97316",
  "#14b8a6",
  "#a855f7",
  "#ef4444",
  "#22c55e",
  "#2ca6d8",
  "#e9742f",
  "#f27a2f",
  "#16a9e0",
  "#9333ea",
  "#0d9488",
  "#ea580c",
  "#4f46e5",
  "#0891b2",
  "#db2777",
  "#65a30d",
];

/** Priority pie chart: High = red, Medium = orange, Low = green (same order as priorityChart.labels). */
const PRIORITY_PIE_COLORS = ["#dc2626", "#f97316", "#16a34a"];

const renderChartNoData = () => (
  <div
    style={{
      minHeight: OVERVIEW_CHART_HEIGHT,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "rgba(0, 0, 0, 0.45)",
      fontSize: 14,
      fontWeight: 500,
    }}
  >
    No data
  </div>
);

const ObligationOverview = ({
  isAuthenticated,
  authLoading,
  checkToken,
  dashboardLoaded,
  dashboardParams,
  dashboardData,
  dashboardGetStats,
  dashboardMetricsTotal,
  companyList,
  companyLoading,
  setDashboardLoading,
  setDashboardData,
  refreshDashboard,
}) => {
  const [dateRange, setDateRange] = useState(
    () => readStoredDateRange() || [moment().startOf("year"), moment()]
  );
  const [category] = useState(DASHBOARD_CATEGORIES);
  const [loadingCharts, setLoadingCharts] = useState(false);
  /** Bumps on Refresh so useEffect always re-runs and calls the metrics API (not only on param change). */
  const [refreshTick, setRefreshTick] = useState(0);
  const inFlightKeyRef = useRef(null);
  /** Set true on Refresh button so next metrics request includes isRefresh: true. */
  const pendingManualRefreshRef = useRef(false);
  const rows = useMemo(
    () => (Array.isArray(dashboardData) ? dashboardData : []),
    [dashboardData]
  );

  const getStats =
    dashboardGetStats != null && typeof dashboardGetStats === "object" ? dashboardGetStats : null;

  const statusChartLabelsRef = useRef([]);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusModalLabel, setStatusModalLabel] = useState("");
  const [statusModalLoading, setStatusModalLoading] = useState(false);
  const [statusModalRows, setStatusModalRows] = useState([]);
  const [statusSearchInput, setStatusSearchInput] = useState("");
  const [statusSearchTerm, setStatusSearchTerm] = useState("");
  const [statusSearchPanelVisible, setStatusSearchPanelVisible] = useState(false);
  const [statusModalDownloading, setStatusModalDownloading] = useState(false);
  /** USER: rows from the single chart-click `get-dashboard-details` call; reset/search filter this in memory. */
  const statusModalBaselineRef = useRef([]);

  /** Loads modal table via `metrics/get-dashboard-details` (payload matches backend contract). */
  const fetchStatusModalReport = useCallback(
    async (chartLabel, searchText) => {
      if (!chartLabel) return;
      const companyId = parseInt(localStorage.getItem("company_selected"), 10);
      if (!Number.isFinite(companyId) || companyId <= 0) {
        message.warning("Select company from header.");
        return;
      }
      const [start, end] = dateRange;
      const start_date = formatDate(start);
      const end_date = formatDate(end);
      if (!start_date || !end_date) {
        message.warning("Select a valid date range.");
        return;
      }
      const category = chartLabelToDashboardCategory(chartLabel);
      const searchTrim = String(searchText ?? "").trim();
      setStatusModalLoading(true);
      try {
        const res = await getDashboardDetailsFunc({
          company: companyId,
          team: null,
          start_date,
          end_date,
          category,
          from_id: 0,
          to_id: STATUS_REPORT_MODAL_PAGE_SIZE,
          query: [],
          search: searchTrim,
          dashboard_filter: [],
        });
        if (res?.data?.statuscode === 200) {
          const raw = res.data;
          const arr = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
          const nextRows = dedupeStatusReportRows(arr);
          setStatusModalRows(nextRows);
          if (isUserRoleSelected()) {
            statusModalBaselineRef.current = nextRows;
          }
        } else {
          setStatusModalRows([]);
          message.error(res?.data?.message ?? "Failed to load obligations for this status.");
        }
      } catch {
        setStatusModalRows([]);
        message.error("Failed to load obligations for this status.");
      } finally {
        setStatusModalLoading(false);
      }
    },
    [dateRange]
  );

  const openStatusSliceDetail = useCallback(
    async (sliceIndex) => {
      const label = statusChartLabelsRef.current[sliceIndex];
      if (!label) return;
      const companyId = parseInt(localStorage.getItem("company_selected"), 10);
      if (!Number.isFinite(companyId) || companyId <= 0) {
        message.warning("Select company from header.");
        return;
      }
      const [start, end] = dateRange;
      if (!formatDate(start) || !formatDate(end)) {
        message.warning("Select a valid date range.");
        return;
      }
      setStatusModalLabel(label);
      setStatusSearchInput("");
      setStatusSearchTerm("");
      setStatusSearchPanelVisible(false);
      setStatusModalOpen(true);
      if (isUserRoleSelected()) {
        statusModalBaselineRef.current = [];
      }
      await fetchStatusModalReport(label, "");
    },
    [dateRange, fetchStatusModalReport]
  );

  const handleStatusModalDownloadExcel = useCallback(async () => {
    if (!isAuthenticated) {
      message.warning("Please sign in.");
      return;
    }
    const companyId = parseInt(localStorage.getItem("company_selected"), 10);
    const teamIdRaw = localStorage.getItem("team_selected_id");
    const teamId = teamIdRaw != null && String(teamIdRaw).trim() !== "" ? parseInt(teamIdRaw, 10) : NaN;
    if (!Number.isFinite(companyId) || companyId <= 0 || !Number.isFinite(teamId) || teamId <= 0) {
      message.warning("Select company and team from header.");
      return;
    }
    if (!statusModalLabel) {
      message.warning("No status context.");
      return;
    }
    const [start, end] = dateRange;
    const start_date = formatDate(start);
    const end_date = formatDate(end);
    if (!start_date || !end_date) {
      message.warning("Select a valid date range on the overview.");
      return;
    }
    const statusFilter = chartLabelToDashboardCategory(statusModalLabel);
    setStatusModalDownloading(true);
    const searchTrim = statusSearchTerm.trim();
    const startRes = await startDownloadObligationReportFunc({
      company: companyId,
      team: teamId,
      from_id: 0,
      to_id: 99999,
      download_type: "STATUS_REPORT",
      start_date,
      end_date,
      status: [statusFilter],
      ...(searchTrim ? { search: searchTrim } : {}),
    });
    if (!startRes) {
      setStatusModalDownloading(false);
      message.error("Download failed.");
      return;
    }
    if (startRes.data?.statuscode !== 200) {
      setStatusModalDownloading(false);
      message.error(startRes.data?.message ?? "Download failed.");
      return;
    }
    const tracking_id = startRes.data?.tracking_id;
    if (!tracking_id) {
      setStatusModalDownloading(false);
      message.error(startRes.data?.message ?? "Download failed: no tracking id.");
      return;
    }
    const pollPayload = {
      company: companyId,
      task_type: "DOWNLOAD_OBLIGATION_DATA",
      tracking_id,
      file: "status",
    };
    const pollOnce = () =>
      getTaskStatusForReportFunc(pollPayload).then((res) => {
        if (!res) {
          setStatusModalDownloading(false);
          message.error("Download failed.");
          return;
        }
        if (!res.data) {
          setStatusModalDownloading(false);
          message.error(res?.data?.message ?? "Download failed.");
          return;
        }
        if (res.data.isDownloading === true) {
          setTimeout(pollOnce, 3000);
          return;
        }
        if (res.data.isError === true) {
          setStatusModalDownloading(false);
          message.error(res.data.message ?? "Download failed.");
          return;
        }
        const filePath = res.data?.data;
        if (!filePath) {
          setStatusModalDownloading(false);
          message.error(res.data.message ?? "Download failed: no file path.");
          return;
        }
        setStatusModalDownloading(false);
        const token = localStorage.getItem("token");
        const base = (BACKEND_URL_2 || "").replace(/\/$/, "");
        const fullUrl = (filePath || "").startsWith("http")
          ? filePath
          : `${base}${filePath.startsWith("/") ? filePath : `/${filePath}`}`;
        const req = new XMLHttpRequest();
        req.open("GET", fullUrl, true);
        if (token) req.setRequestHeader("Authorization", token);
        req.responseType = "blob";
        req.onload = () => {
          const blob = req.response;
          const link = document.createElement("a");
          link.href = window.URL.createObjectURL(blob);
          link.download = `status-report-${moment().format("YYYY-MM-DD")}.xlsx`;
          link.click();
          window.URL.revokeObjectURL(link.href);
          message.success("Report downloaded.");
        };
        req.onerror = () => {
          message.error("Download failed.");
        };
        req.send();
      });
    pollOnce();
  }, [isAuthenticated, dateRange, statusModalLabel, statusSearchTerm]);

  useEffect(() => {
    const [start, end] = dateRange;
    if (!start || !end || !moment.isMoment(start) || !moment.isMoment(end)) return;
    if (!start.isValid() || !end.isValid()) return;
    try {
      localStorage.setItem(
        OBLIGATION_OVERVIEW_DATE_RANGE_KEY,
        JSON.stringify([start.format("YYYY-MM-DD"), end.format("YYYY-MM-DD")])
      );
    } catch {
      /* ignore quota / private mode */
    }
  }, [dateRange]);

  const statusChart = useMemo(() => {
    const preferUserStatus = isUserRoleSelected();
    const buildFromRowObjects = () => {
      const statusTotals = {};
      rows.forEach((row) => {
        const userStatus = row?.user_status && typeof row.user_status === "object" ? row.user_status : null;
        const adminStatus = row?.admin_status && typeof row.admin_status === "object" ? row.admin_status : null;
        const source = preferUserStatus ? (userStatus || {}) : (adminStatus || {});
        Object.entries(source).forEach(([k, v]) => {
          const count = Number(v) || 0;
          const label = mapStatusKeyToLabel(k);
          statusTotals[label] = (statusTotals[label] || 0) + count;
        });
      });
      return statusTotals;
    };

    let statusTotals = {};
    if (getStats) {
      const userSt = getStats.user_status && typeof getStats.user_status === "object" ? getStats.user_status : null;
      const adminSt = getStats.admin_status && typeof getStats.admin_status === "object" ? getStats.admin_status : null;
      const source = preferUserStatus ? (userSt || {}) : (adminSt || {});
      if (Object.keys(source).length > 0) {
        Object.entries(source).forEach(([k, v]) => {
          const label = mapStatusKeyToLabel(k);
          statusTotals[label] = Number(v) || 0;
        });
      }
    }
    if (Object.keys(statusTotals).length === 0) {
      statusTotals = buildFromRowObjects();
    }
    const labels = STATUS_ORDER.filter((label) => (statusTotals[label] || 0) > 0);
    const series = labels.map((label) => statusTotals[label]);
    return { labels, series };
  }, [rows, getStats]);

  statusChartLabelsRef.current = statusChart.labels;

  const obligationStatusDonutOptions = useMemo(
    () => ({
      labels: statusChart.labels,
      legend: { position: "bottom" },
      dataLabels: { enabled: false },
      chart: {
        toolbar: { show: false },
        events: {
          dataPointSelection(_event, _chartCtx, config) {
            const idx = config?.dataPointIndex;
            if (typeof idx !== "number" || idx < 0) return;
            openStatusSliceDetail(idx);
          },
        },
      },
      plotOptions: {
        pie: {
          expandOnClick: false,
        },
      },
    }),
    [statusChart.labels, openStatusSliceDetail]
  );

  const triggeredChart = useMemo(() => {
    if (getStats?.types && typeof getStats.types === "object") {
      let yes = 0;
      let typeSum = 0;
      Object.entries(getStats.types).forEach(([k, v]) => {
        const n = Number(v) || 0;
        typeSum += n;
        if (String(k).toLowerCase().replace(/\s+/g, " ").trim() === "event based") {
          yes += n;
        }
      });
      const total =
        dashboardMetricsTotal != null && dashboardMetricsTotal >= 0 ? dashboardMetricsTotal : typeSum;
      const no = Math.max(0, total - yes);
      if (yes === 0 && no === 0) return { labels: ["Yes", "No"], series: [0, 0] };
      return { labels: ["Yes", "No"], series: [yes, no] };
    }
    let yes = 0;
    let no = 0;
    rows.forEach((row) => {
      const isEventBased = String(row?.types || "").toLowerCase().trim() === "event based";
      const hasApprovedOn = row?.approved_on != null && String(row.approved_on).trim() !== "";
      if (isEventBased || hasApprovedOn) yes += 1;
      else no += 1;
    });
    if (yes === 0 && no === 0) return { labels: ["Yes", "No"], series: [0, 0] };
    return { labels: ["Yes", "No"], series: [yes, no] };
  }, [rows, getStats, dashboardMetricsTotal]);

  const stakeholderChart = useMemo(() => {
    const categories = [
      "Obligation Approver",
      "Obligation Owner",
      "Business User/Contract Owner",
    ];
    const approverTotal = isStakeholderCountMap(getStats?.approver)
      ? sumStakeholderBucketValues(getStats.approver)
      : tallyStakeholderFieldFromRows(rows, "approver");
    const ownerTotal = isStakeholderCountMap(getStats?.owner)
      ? sumStakeholderBucketValues(getStats.owner)
      : tallyStakeholderFieldFromRows(rows, "owner");
    const contractOwnerTotal = isStakeholderCountMap(getStats?.contract_owner)
      ? sumStakeholderBucketValues(getStats.contract_owner)
      : tallyStakeholderFieldFromRows(rows, "contract_owner");
    return {
      categories,
      series: [approverTotal, ownerTotal, contractOwnerTotal],
    };
  }, [rows, getStats]);

  const categoryChart = useMemo(() => {
    if (getStats?.obligation_category && typeof getStats.obligation_category === "object") {
      const entries = Object.entries(getStats.obligation_category).filter(
        ([k]) => String(k).trim() !== ""
      );
      if (entries.length > 0) {
        const categories = entries.map(([k]) => k);
        const series = entries.map(([, v]) => Math.round(Number(v)) || 0);
        return { categories, series };
      }
    }
    const counts = {};
    rows.forEach((row) => {
      const key = String(row?.obligation_category || "").trim() || "Others";
      counts[key] = (counts[key] || 0) + 1;
    });
    const categories = Object.keys(counts);
    return {
      categories: categories.length ? categories : [],
      series: categories.length ? categories.map((c) => counts[c]) : [],
    };
  }, [rows, getStats]);

  const priorityChart = useMemo(() => {
    if (getStats?.priority && typeof getStats.priority === "object") {
      const counts = { High: 0, Medium: 0, Low: 0 };
      Object.entries(getStats.priority).forEach(([k, v]) => {
        const p = toTitle(k);
        if (p === "High" || p === "Medium" || p === "Low") {
          counts[p] += Math.round(Number(v)) || 0;
        }
      });
      const labels = ["High", "Medium", "Low"];
      const series = labels.map((k) => counts[k]);
      if (series.some((n) => n > 0)) {
        return { labels, series };
      }
    }
    const counts = { High: 0, Medium: 0, Low: 0 };
    rows.forEach((row) => {
      const p = toTitle(row?.priority || "");
      if (p === "High" || p === "Medium" || p === "Low") counts[p] += 1;
    });
    const labels = ["High", "Medium", "Low"];
    const series = labels.map((k) => counts[k]);
    return { labels, series };
  }, [rows, getStats]);

  /** One bar per unique contract: total obligation row count (no category split / stacking). */
  const contractWiseCategoryChart = useMemo(() => {
    const displayNameOf = (row) => {
      const raw =
        row?.contract_title ??
        row?.c_title ??
        row?.contract_name ??
        row?.contract_code ??
        row?.c_code ??
        "";
      const s = String(raw).trim();
      return s || "Unknown contract";
    };

    const contractIdOf = (row) => {
      const candidates = [
        row?.contract_id,
        row?.contractId,
        row?.c_id,
        row?.cid,
        row?.contract?.id,
        row?.contract_meta?.id,
        row?.c_meta?.id,
      ];
      for (let i = 0; i < candidates.length; i += 1) {
        const v = candidates[i];
        if (v != null && String(v).trim() !== "") return String(v).trim();
      }
      return null;
    };

    const normalizeLabelKey = (s) =>
      String(s || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

    /** stableKey -> { label, count } */
    const buckets = {};
    rows.forEach((row) => {
      const id = contractIdOf(row);
      const label = displayNameOf(row);
      const stableKey = id != null ? `id:${id}` : `lbl:${normalizeLabelKey(label)}`;
      if (!buckets[stableKey]) {
        buckets[stableKey] = { label, count: 0 };
      } else {
        const cur = buckets[stableKey].label;
        const isUnknown = !cur || cur === "Unknown contract";
        const nextIsBetter = label && label !== "Unknown contract" && isUnknown;
        if (nextIsBetter) buckets[stableKey].label = label;
      }
      buckets[stableKey].count += 1;
    });

    const stableKeys = Object.keys(buckets);
    if (stableKeys.length === 0) {
      return {
        contractLabels: [],
        counts: [],
      };
    }

    const MAX_CONTRACTS = 8;
    const topContracts = stableKeys
      .map((stableKey) => ({
        stableKey,
        label: buckets[stableKey].label,
        count: buckets[stableKey].count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, MAX_CONTRACTS);

    const contractLabels = topContracts.map(({ label }) =>
      label.length > 36 ? `${label.slice(0, 34)}…` : label
    );

    const counts = topContracts.map(({ count }) => Math.round(Number(count) || 0));

    return { contractLabels, counts };
  }, [rows]);

  const chartHasData = useMemo(
    () => ({
      status:
        statusChart.labels.length > 0 && statusChart.series.some((n) => Number(n) > 0),
      triggered: triggeredChart.series.some((n) => Number(n) > 0),
      stakeholder: stakeholderChart.series.some((n) => Number(n) > 0),
      category:
        categoryChart.categories.length > 0 &&
        categoryChart.series.some((n) => Number(n) > 0),
      priority: priorityChart.series.some((n) => Number(n) > 0),
      contractWise:
        contractWiseCategoryChart.contractLabels.length > 0 &&
        contractWiseCategoryChart.counts.length > 0 &&
        contractWiseCategoryChart.counts.some((n) => Number(n) > 0),
    }),
    [
      statusChart,
      triggeredChart,
      stakeholderChart,
      categoryChart,
      priorityChart,
      contractWiseCategoryChart,
    ]
  );

  useEffect(() => {
    if (!checkToken || !isAuthenticated || authLoading) return;
    if (companyLoading) return;

    let companyId = parseInt(localStorage.getItem("company_selected"), 10);
    if (!Number.isFinite(companyId) || companyId <= 0) {
      const list = Array.isArray(companyList) ? companyList : [];
      if (list.length > 0) {
        const first = list[0];
        const id = parseInt(first?.id, 10);
        if (Number.isFinite(id) && id > 0) {
          try {
            localStorage.setItem("company_selected", String(id));
            localStorage.setItem(
              "company_selected_name",
              String(first.name ?? first.company_name ?? "")
            );
          } catch {
            /* ignore */
          }
          companyId = id;
        }
      }
    }
    if (!Number.isFinite(companyId) || companyId <= 0) return;

    const [start, end] = dateRange;
    const start_date = formatDate(start);
    const end_date = formatDate(end);
    if (!start_date || !end_date) return;

    const selectedCategories = category && category.length ? category : DASHBOARD_CATEGORIES;
    const baseParams = {
      company: companyId,
      start_date,
      end_date,
      category: selectedCategories,
    };

    const isManualRefresh = pendingManualRefreshRef.current;
    pendingManualRefreshRef.current = false;
    const metricsRequestPayload = isManualRefresh
      ? { ...baseParams, isRefresh: true }
      : baseParams;

    const currentParamsKey = JSON.stringify({
      company: baseParams.company,
      start_date: baseParams.start_date,
      end_date: baseParams.end_date,
      category: normalizeCategories(baseParams.category),
    });
    const cachedParamsKey = dashboardParams
      ? JSON.stringify({
          company: dashboardParams.company,
          start_date: dashboardParams.start_date,
          end_date: dashboardParams.end_date,
          category: normalizeCategories(dashboardParams.category),
        })
      : null;

    if (dashboardLoaded && cachedParamsKey === currentParamsKey) {
      setLoadingCharts(false);
      return;
    }
    if (inFlightKeyRef.current === currentParamsKey) {
      return;
    }

    inFlightKeyRef.current = currentParamsKey;
    setLoadingCharts(true);
    setDashboardLoading(true);

    getInstancesMetricsFunc(metricsRequestPayload)
      .then((startRes) => {
        if (!startRes?.data || startRes.data?.statuscode !== 200) {
          setLoadingCharts(false);
          setDashboardLoading(false);
          inFlightKeyRef.current = null;
          return;
        }
        const tracking_id = startRes.data?.tracking_id;
        if (!tracking_id) {
          const rowsForStore = extractMetricsRowsFromResponseBody(startRes.data);
          setDashboardData({
            data: rowsForStore,
            getStats: extractGetStatsFromResponseBody(startRes.data),
            metricsTotal: extractMetricsTotalFromResponseBody(startRes.data),
            params: baseParams,
          });
          setLoadingCharts(false);
          setDashboardLoading(false);
          inFlightKeyRef.current = null;
          return;
        }

        const pollPayload = {
          company: companyId,
          task_type: startRes.data?.task_type || "GET_INSTANCES_METRICS",
          tracking_id,
          file: "instances-metrics",
        };

        const pollOnce = () =>
          getTaskStatusForReportFunc(pollPayload).then((res) => {
            if (!res?.data) {
              setLoadingCharts(false);
              setDashboardLoading(false);
              inFlightKeyRef.current = null;
              return;
            }
            if (res.data.isDownloading === true) {
              setTimeout(pollOnce, 3000);
              return;
            }
            if (res.data.isError === true) {
              setLoadingCharts(false);
              setDashboardLoading(false);
              inFlightKeyRef.current = null;
              return;
            }
            const rowsForStore = extractMetricsRowsFromResponseBody(res.data);
            setDashboardData({
              data: rowsForStore,
              getStats: extractGetStatsFromResponseBody(res.data),
              metricsTotal: extractMetricsTotalFromResponseBody(res.data),
              params: baseParams,
            });
            setLoadingCharts(false);
            setDashboardLoading(false);
            inFlightKeyRef.current = null;
          });

        pollOnce();
      })
      .catch(() => {
        setLoadingCharts(false);
        setDashboardLoading(false);
        inFlightKeyRef.current = null;
      });
  }, [
    checkToken,
    isAuthenticated,
    authLoading,
    companyLoading,
    companyList,
    dateRange,
    category,
    dashboardLoaded,
    dashboardParams,
    setDashboardData,
    setDashboardLoading,
    refreshTick,
  ]);

  if (!isAuthenticated && !authLoading) return null;

  const statusModalSearchPanelContent = (
    <div style={{ width: 320 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 600, color: "rgba(0,0,0,.85)" }}>Search</span>
        <Button
          type="link"
          onClick={() => {
            setStatusSearchInput("");
            setStatusSearchTerm("");
            setStatusSearchPanelVisible(false);
            if (!statusModalLabel) return;
            if (isUserRoleSelected()) {
              const base = statusModalBaselineRef.current;
              setStatusModalRows(
                dedupeStatusReportRows(Array.isArray(base) ? [...base] : [])
              );
            } else {
              fetchStatusModalReport(statusModalLabel, "");
            }
          }}
          style={{ fontSize: 14, padding: 0, height: "auto" }}
        >
          Reset
        </Button>
      </div>
      <Input.Search
        placeholder="Search"
        value={statusSearchInput}
        onChange={(e) => setStatusSearchInput(e.target.value)}
        onSearch={() => {
          const t = statusSearchInput.trim();
          setStatusSearchTerm(t);
          setStatusSearchPanelVisible(false);
          if (!statusModalLabel) return;
          if (isUserRoleSelected()) {
            const base = statusModalBaselineRef.current;
            if (!Array.isArray(base) || base.length === 0) return;
            if (!t) {
              setStatusModalRows(dedupeStatusReportRows([...base]));
              return;
            }
            const filtered = base.filter((row) => statusModalRowMatchesSearch(row, t));
            setStatusModalRows(dedupeStatusReportRows(filtered));
          } else {
            fetchStatusModalReport(statusModalLabel, t);
          }
        }}
        enterButton
        allowClear
        style={{ marginBottom: 12 }}
      />
      <div style={{ textAlign: "right" }}>
        <Button size="small" onClick={() => setStatusSearchPanelVisible(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );

  return (
    <div style={{ padding: "24px", backgroundColor: "#fff", minHeight: "100%" }}>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
        <Button
          type="primary"
          icon={<ReloadOutlined />}
          loading={loadingCharts}
          onClick={() => {
            pendingManualRefreshRef.current = true;
            inFlightKeyRef.current = null;
            refreshDashboard();
            setRefreshTick((t) => t + 1);
          }}
        >
          Refresh
        </Button>
        <RangePicker
          value={dateRange}
          format="DD-MM-YYYY"
          onChange={(dates) => dates && dates.length === 2 && setDateRange(dates)}
        />
      </div>

      <Spin spinning={loadingCharts}>
        <Row gutter={[16, 16]} type="flex" align="stretch">
          <Col xs={24} sm={24} md={12} lg={8} xl={8} style={{ display: "flex" }}>
            <Card title="Obligation Status" {...overviewChartCardCommon}>
              {chartHasData.status ? (
                <ApexChart
                  type="donut"
                  height={OVERVIEW_CHART_HEIGHT}
                  series={statusChart.series}
                  options={obligationStatusDonutOptions}
                />
              ) : (
                renderChartNoData()
              )}
            </Card>
          </Col>

          <Col xs={24} sm={24} md={12} lg={8} xl={8} style={{ display: "flex" }}>
            <Card title="Triggered Obligations" {...overviewChartCardCommon}>
              {chartHasData.triggered ? (
                <ApexChart
                  type="pie"
                  height={OVERVIEW_CHART_HEIGHT}
                  series={triggeredChart.series}
                  options={{
                    labels: triggeredChart.labels,
                    legend: { position: "bottom" },
                    dataLabels: { enabled: false },
                    chart: { toolbar: { show: false } },
                    /* Yes = emerald, No = indigo — distinct, readable on white */
                    colors: ["#10b981", "#6366f1"],
                    stroke: { width: 2, colors: ["#fff"] },
                    plotOptions: {
                      pie: { expandOnClick: false },
                    },
                  }}
                />
              ) : (
                renderChartNoData()
              )}
            </Card>
          </Col>

          <Col xs={24} sm={24} md={12} lg={8} xl={8} style={{ display: "flex" }}>
            <Card title="Stakeholder wise Obligations" {...overviewChartCardCommon}>
              {chartHasData.stakeholder ? (
                <ApexChart
                  type="bar"
                  height={OVERVIEW_CHART_HEIGHT}
                  series={[
                    {
                      name: "count",
                      data: stakeholderChart.series.map((v) => Math.round(Number(v)) || 0),
                    },
                  ]}
                  options={{
                    chart: { toolbar: { show: false } },
                    plotOptions: {
                      bar: {
                        horizontal: true,
                        barHeight: "45%",
                        distributed: true,
                        borderRadius: 3,
                        borderRadiusApplication: "end",
                      },
                    },
                    dataLabels: { enabled: false },
                    xaxis: { categories: stakeholderChart.categories },
                    legend: { show: false },
                    colors: OVERVIEW_DISTRIBUTED_BAR_COLORS,
                    tooltip: {
                      y: {
                        formatter: (val) => `${Math.round(Number(val))}`,
                      },
                    },
                  }}
                />
              ) : (
                renderChartNoData()
              )}
            </Card>
          </Col>

          <Col xs={24} sm={24} md={12} lg={8} xl={8} style={{ display: "flex" }}>
            <Card title="Category wise Obligations" {...overviewChartCardCommon}>
              {chartHasData.category ? (
                <ApexChart
                  type="bar"
                  height={OVERVIEW_CHART_HEIGHT}
                  series={[
                    {
                      name: "count",
                      data: categoryChart.series.map((v) => Math.round(Number(v)) || 0),
                    },
                  ]}
                  options={{
                    chart: { toolbar: { show: false } },
                    plotOptions: {
                      bar: {
                        horizontal: false,
                        columnWidth: "55%",
                        distributed: true,
                        borderRadius: 3,
                        borderRadiusApplication: "end",
                      },
                    },
                    dataLabels: { enabled: false },
                    xaxis: { categories: categoryChart.categories, labels: { rotate: -35 } },
                    legend: { show: false },
                    colors: OVERVIEW_DISTRIBUTED_BAR_COLORS,
                    tooltip: {
                      y: {
                        formatter: (val) => `${Math.round(Number(val))}`,
                      },
                    },
                  }}
                />
              ) : (
                renderChartNoData()
              )}
            </Card>
          </Col>

          <Col xs={24} sm={24} md={12} lg={8} xl={8} style={{ display: "flex" }}>
            <Card title="Priority wise Obligations" {...overviewChartCardCommon}>
              {chartHasData.priority ? (
                <ApexChart
                  type="pie"
                  height={OVERVIEW_CHART_HEIGHT}
                  series={priorityChart.series}
                  options={{
                    labels: priorityChart.labels,
                    legend: { position: "bottom" },
                    dataLabels: { enabled: false },
                    chart: { toolbar: { show: false } },
                    colors: PRIORITY_PIE_COLORS,
                  }}
                />
              ) : (
                renderChartNoData()
              )}
            </Card>
          </Col>

          <Col xs={24} sm={24} md={12} lg={8} xl={8} style={{ display: "flex" }}>
            <Card title="Contract wise category" {...overviewChartCardCommon}>
              {chartHasData.contractWise ? (
                <ApexChart
                  type="bar"
                  height={OVERVIEW_CHART_HEIGHT}
                  series={[
                    {
                      name: "count",
                      data: contractWiseCategoryChart.counts.map((v) => Math.round(Number(v)) || 0),
                    },
                  ]}
                  options={{
                    chart: { toolbar: { show: false } },
                    plotOptions: {
                      bar: {
                        horizontal: false,
                        columnWidth: "55%",
                        distributed: true,
                        borderRadius: 3,
                        borderRadiusApplication: "end",
                      },
                    },
                    dataLabels: { enabled: false },
                    xaxis: {
                      categories: contractWiseCategoryChart.contractLabels,
                      labels: { rotate: -35 },
                    },
                    legend: { show: false },
                    colors: OVERVIEW_DISTRIBUTED_BAR_COLORS,
                    tooltip: {
                      y: {
                        title: { formatter: () => "" },
                        formatter: (val) => `${Math.round(Number(val))}`,
                      },
                    },
                  }}
                />
              ) : (
                renderChartNoData()
              )}
            </Card>
          </Col>
        </Row>
      </Spin>

      <Modal
        title={statusModalLabel ? `Obligation status — ${statusModalLabel}` : "Obligation status"}
        visible={statusModalOpen}
        onCancel={() => {
          setStatusModalOpen(false);
          setStatusModalRows([]);
          setStatusModalLabel("");
          setStatusSearchInput("");
          setStatusSearchTerm("");
          setStatusSearchPanelVisible(false);
          statusModalBaselineRef.current = [];
        }}
        footer={null}
        width="95%"
        centered
        style={{ maxWidth: 1600, paddingBottom: 0 }}
        destroyOnClose
        bodyStyle={{ paddingTop: 12, maxHeight: "calc(100vh - 120px)", overflow: "hidden" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <Popover
            content={statusModalSearchPanelContent}
            title={null}
            trigger="click"
            visible={statusSearchPanelVisible}
            onVisibleChange={setStatusSearchPanelVisible}
            placement="bottomRight"
          >
            <Button type="primary" icon={<SearchOutlined />}>
              Search
            </Button>
          </Popover>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            loading={statusModalDownloading}
            disabled={statusModalLoading || !statusModalLabel}
            onClick={handleStatusModalDownloadExcel}
          >
            Download Excel
          </Button>
        </div>
        <Spin spinning={statusModalLoading}>
          <Table
            size="small"
            rowKey={(r) =>
              `status-modal-${r.report_number ?? ""}-${r.id ?? r.task_id ?? ""}-${r.obligation_id ?? ""}-${r.contract_id ?? ""}`
            }
            columns={STATUS_MODAL_TABLE_COLUMNS}
            dataSource={statusModalRows}
            pagination={{
              pageSize: STATUS_REPORT_MODAL_PAGE_SIZE,
              showSizeChanger: false,
              showTotal: (total, range) =>
                range[0] && range[1] ? `${range[0]}-${range[1]} of ${total} items` : `${total} items`,
            }}
            scroll={{ x: "max-content", y: 520 }}
            locale={{ emptyText: statusModalLoading ? "Loading…" : "No data" }}
          />
        </Spin>
      </Modal>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
  checkToken: state.auth.checkToken,
  dashboardLoaded: state.analytics?.loaded,
  dashboardParams: state.analytics?.params,
  dashboardData: state.analytics?.data ?? [],
  dashboardGetStats: state.analytics?.getStats ?? null,
  dashboardMetricsTotal: state.analytics?.metricsTotal ?? null,
  /** Re-subscribe so first paint after OTP re-runs metrics when listCompany + NavTeamSelector settle */
  companyList: Array.isArray(state.company?.data) ? state.company.data : [],
  companyLoading: state.company?.loading ?? true,
});

const mapDispatchToProps = (dispatch) => ({
  setDashboardLoading: (loading) =>
    dispatch({ type: LIST_DASHBOARD_DATA_LOADING, payload: loading }),
  setDashboardData: (payload) => dispatch({ type: LIST_DASHBOARD_DATA, payload }),
  /** Invalidate cache only — useEffect refetches instances metrics (dashboard API). */
  refreshDashboard: () => dispatch({ type: RESET_DASHBOARD_CACHE }),
});

export default connect(mapStateToProps, mapDispatchToProps)(ObligationOverview);
