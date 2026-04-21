import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  Card,
  DatePicker,
  Form,
  Select,
  Table,
  message,
  Spin,
} from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { useHistory, useParams } from "react-router-dom";
import moment from "moment";
import { connect } from "react-redux";
import {
  getObligationStatusReportFunc,
  getObligationPriorityReportFunc,
  getObligationFrequencyReportFunc,
  getComprehensiveObligationReportFunc,
  startDownloadObligationReportFunc,
  getTaskStatusForReportFunc,
  getUserLoginReportFunc,
  getDownloadAuditLogsFunc,
} from "../../../apis/dashboard/metrics";
import { BACKEND_URL_2 } from "../../../actions/types";
import { FREQUENCY_OPTIONS } from "../../../configs/FrequencyOptions";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import { normalizeRoleString } from "../../../utils/roleUtils";

const { RangePicker } = DatePicker;
const { Option } = Select;

const REPORT_STATUS_OPTIONS = [
  "Completed",
  "Inactive",
  "Over Due",
  "Due",
  "In Progress",
  "Not Yet Due",
  "Archived",
  "Draft",
];
const PRIORITY_OPTIONS = ["High", "Medium", "Low"];

const DEFAULT_PAGE_SIZE = 20;

const API_MAP = {
  status: getObligationStatusReportFunc,
  priority: getObligationPriorityReportFunc,
  frequency: getObligationFrequencyReportFunc,
  comprehensive: getComprehensiveObligationReportFunc,
};

const formatDate = (m) => (m && m.isValid() ? m.format("DD-MM-YYYY") : null);

/** Readable table header from API snake_case / lowercase keys */
const formatDataColumnTitle = (key) => {
  if (key == null || key === "") return "";
  const spaced = String(key).replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return spaced
    .split(" ")
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (lower === "id") return "ID";
      if (lower === "ip") return "IP";
      if (lower === "uuid") return "UUID";
      if (lower === "url") return "URL";
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
};

const DOWNLOAD_TYPE_MAP = {
  status: "STATUS_REPORT",
  priority: "PRIORITY_REPORT",
  frequency: "FREQUENCY_REPORT",
  comprehensive: "COMPREHENSIVE_REPORT",
};

const AUDIT_LOG_CATEGORIES = [
  "Contracts",
  "Obligations",
  "TeamObligation",
  "TeamObligationUsers",
  "DueDateManager",
];

const ReportDetail = ({ isAuthenticated, authLoading }) => {
  const { reportType } = useParams();
  const history = useHistory();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageRef = useRef(1);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const companyId = parseInt(localStorage.getItem("company_selected"), 10);
  const teamId = localStorage.getItem("team_selected_id");
  const roleRaw = localStorage.getItem("role") || "";
  const normalizedRole = normalizeRoleString(roleRaw);
  const isSuperUser = normalizedRole === "SUPER USER";
  const isAuditBlockedRole =
    normalizedRole === "USER" || normalizedRole === "CUSTOM USER";

  const isStatus = reportType === "status";
  const isPriority = reportType === "priority";
  const isFrequency = reportType === "frequency";
  const isComprehensive = reportType === "comprehensive";
  const isUserLogin = reportType === "user-login";
  const isAudit = reportType === "audit";
  const canAccessUserLogin = !isUserLogin || isSuperUser;
  const canAccessAudit = !isAudit || !isAuditBlockedRole;
  const validType = isStatus || isPriority || isFrequency || isComprehensive || isUserLogin || isAudit;

  const loadData = useCallback(
    (pageOverride) => {
    if (!validType || !isAuthenticated || !companyId) {
      setData([]);
      return;
    }
    if (isAudit && isAuditBlockedRole) {
      setData([]);
      setTotal(0);
      return;
    }
    if (isUserLogin && !teamId) {
      setData([]);
      return;
    }
    const values = form.getFieldValue();
    const [start, end] = values.dateRange || [moment().startOf("year"), moment()];
    const start_date = formatDate(start);
    const end_date = formatDate(end);
    if (!start_date || !end_date) return;

    if (isUserLogin) {
      setLoading(true);
      getUserLoginReportFunc({
        company: companyId,
        team: parseInt(teamId, 10),
        from_id: 0,
        to_id: DEFAULT_PAGE_SIZE * 10,
        start_date,
        end_date,
        is_download: false,
      })
        .then((res) => {
          if (res?.data?.statuscode === 200) {
            const raw = res.data;
            const arr = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
            setData(arr);
            const apiTotal = Number(raw?.total ?? raw?.Total ?? raw?.count);
            setTotal(
              Number.isFinite(apiTotal) && apiTotal >= 0 ? apiTotal : arr.length
            );
          } else {
            setData([]);
            setTotal(0);
          }
        })
        .catch(() => {
          message.error("Failed to load report.");
          setData([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
      return;
    }

    if (isAudit) {
      const category = values.auditCategory && values.auditCategory.length ? values.auditCategory : AUDIT_LOG_CATEGORIES;
      setLoading(true);
      getDownloadAuditLogsFunc(
        {
          category,
          company: companyId,
          start_date,
          end_date,
        },
        { responseType: "json" }
      )
        .then((res) => {
          if (res?.data && res.data?.statuscode === 200) {
            const raw = res.data;
            const arr = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
            setData(Array.isArray(arr) ? arr : []);
            setTotal(Array.isArray(arr) ? arr.length : 0);
          } else if (res?.data && typeof res.data === "object" && !(res.data instanceof Blob)) {
            const arr = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
            setData(arr);
            setTotal(arr.length);
          } else {
            setData([]);
            setTotal(0);
          }
        })
        .catch(() => {
          message.error("Failed to load report.");
          setData([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
      return;
    }

    if (!teamId) {
      setData([]);
      return;
    }
    const obligationPage =
      typeof pageOverride === "number" && pageOverride >= 1
        ? pageOverride
        : pageRef.current;
    const fromId = (obligationPage - 1) * DEFAULT_PAGE_SIZE;
    const toId = obligationPage * DEFAULT_PAGE_SIZE;
    const payload = {
      company: companyId,
      team: parseInt(teamId, 10),
      from_id: fromId,
      to_id: toId,
      start_date,
      end_date,
    };
    if (isStatus && values.status?.length) payload.status = values.status;
    if (isPriority && values.priority?.length) payload.priority = values.priority;
    if (isFrequency && values.frequency?.length) payload.frequency = values.frequency;

    setLoading(true);
    const api = API_MAP[reportType];
    api(payload)
      .then((res) => {
        if (res?.data?.statuscode === 200) {
          const raw = res.data;
          const arr = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
          const seen = new Set();
          const deduped = arr.filter((row, idx) => {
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
          setData(deduped);
          const apiTotal = Number(raw?.total ?? raw?.Total ?? raw?.count);
          setTotal(
            Number.isFinite(apiTotal) && apiTotal >= 0 ? apiTotal : deduped.length
          );
        } else {
          setData([]);
          setTotal(0);
        }
      })
      .catch(() => {
        message.error("Failed to load report.");
        setData([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  },
  [
    validType,
    isAuthenticated,
    companyId,
    teamId,
    reportType,
    isStatus,
    isPriority,
    isFrequency,
    isUserLogin,
    isAudit,
    isAuditBlockedRole,
    form,
  ]
  );

  const pollTaskAndDownload = useCallback((tracking_id, task_type, fileKey, downloadFilename) => {
    const pollPayload = {
      company: companyId,
      task_type,
      tracking_id,
      file: fileKey,
    };
    const pollOnce = () =>
      getTaskStatusForReportFunc(pollPayload).then((res) => {
        if (!res) {
          setDownloading(false);
          message.error("Download failed.");
          return;
        }
        if (!res.data) {
          setDownloading(false);
          message.error(res?.data?.message ?? "Download failed.");
          return;
        }
        if (res.data.isDownloading === true) {
          setTimeout(pollOnce, 3000);
          return;
        }
        if (res.data.isError === true) {
          setDownloading(false);
          message.error(res.data.message ?? "Download failed.");
          return;
        }
        const filePath = res.data?.data;
        if (!filePath) {
          setDownloading(false);
          message.error(res.data.message ?? "Download failed: no file path.");
          return;
        }
        setDownloading(false);
        const token = localStorage.getItem("token");
        const base = (BACKEND_URL_2 || "").replace(/\/$/, "");
        const fullUrl = (filePath || "").startsWith("http") ? filePath : `${base}${filePath.startsWith("/") ? filePath : `/${filePath}`}`;
        const req = new XMLHttpRequest();
        req.open("GET", fullUrl, true);
        if (token) req.setRequestHeader("Authorization", token);
        req.responseType = "blob";
        req.onload = () => {
          const blob = req.response;
          const link = document.createElement("a");
          link.href = window.URL.createObjectURL(blob);
          link.download = downloadFilename;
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
  }, [companyId]);

  const handleDownloadUserLogin = useCallback(async () => {
    if (!isAuthenticated || !companyId || !teamId) {
      message.warning("Select company and team from header.");
      return;
    }
    const values = form.getFieldValue();
    const [start, end] = values.dateRange || [moment().startOf("year"), moment()];
    const start_date = formatDate(start);
    const end_date = formatDate(end);
    if (!start_date || !end_date) {
      message.warning("Select date range.");
      return;
    }
    setDownloading(true);
    const startRes = await getUserLoginReportFunc({
      company: companyId,
      team: parseInt(teamId, 10),
      from_id: 0,
      to_id: 99999,
      start_date,
      end_date,
      is_download: true,
    });
    if (!startRes) {
      setDownloading(false);
      message.error("Download failed.");
      return;
    }
    if (startRes.data?.statuscode !== 200) {
      setDownloading(false);
      message.error(startRes.data?.message ?? "Download failed.");
      return;
    }
    const tracking_id = startRes.data?.tracking_id;
    if (!tracking_id) {
      setDownloading(false);
      message.error(startRes.data?.message ?? "Download failed: no tracking id.");
      return;
    }
    pollTaskAndDownload(
      tracking_id,
      "DOWNLOAD_USER_LOGS",
      "user-login",
      `user-login-report-${moment().format("YYYY-MM-DD")}.xlsx`
    );
  }, [isAuthenticated, companyId, teamId, form, pollTaskAndDownload]);

  const handleDownloadAudit = useCallback(async () => {
    if (isAuditBlockedRole) {
      message.warning("You do not have access to this report.");
      return;
    }
    if (!isAuthenticated || !companyId) {
      message.warning("Select company from header.");
      return;
    }
    const values = form.getFieldValue();
    const [start, end] = values.dateRange || [moment().startOf("year"), moment()];
    const start_date = formatDate(start);
    const end_date = formatDate(end);
    if (!start_date || !end_date) {
      message.warning("Select date range.");
      return;
    }
    const category = values.auditCategory && values.auditCategory.length ? values.auditCategory : AUDIT_LOG_CATEGORIES;
    setDownloading(true);
    const startRes = await getDownloadAuditLogsFunc({
      category,
      company: companyId,
      start_date,
      end_date,
    });
    if (!startRes) {
      setDownloading(false);
      message.error("Download failed.");
      return;
    }
    if (startRes.data?.statuscode !== 200) {
      setDownloading(false);
      message.error(startRes.data?.message ?? "Download failed.");
      return;
    }
    const tracking_id = startRes.data?.tracking_id;
    if (!tracking_id) {
      setDownloading(false);
      message.error(startRes.data?.message ?? "Download failed: no tracking id.");
      return;
    }
    pollTaskAndDownload(
      tracking_id,
      "DOWNLOAD_AUDIT_LOGS",
      "audit",
      `audit-log-${moment().format("YYYY-MM-DD")}.xlsx`
    );
  }, [isAuthenticated, companyId, form, pollTaskAndDownload, isAuditBlockedRole]);

  const handleDownload = useCallback(async () => {
    if (!validType || !isAuthenticated || !companyId || !teamId) {
      message.warning("Select company and team to download.");
      return;
    }
    const values = form.getFieldValue();
    const [start, end] = values.dateRange || [moment().startOf("year"), moment()];
    const start_date = formatDate(start);
    const end_date = formatDate(end);
    if (!start_date || !end_date) {
      message.warning("Select date range.");
      return;
    }
    const download_type = DOWNLOAD_TYPE_MAP[reportType];
    const payload = {
      company: companyId,
      team: parseInt(teamId, 10),
      from_id: 0,
      to_id: 99999,
      download_type,
      start_date,
      end_date,
    };
    if (isStatus && values.status?.length) payload.status = values.status;
    if (isPriority && values.priority?.length) payload.priority = values.priority;
    if (isFrequency && values.frequency?.length) payload.frequency = values.frequency;

    setDownloading(true);
    const startRes = await startDownloadObligationReportFunc(payload);
    if (!startRes) {
      setDownloading(false);
      message.error("Download failed.");
      return;
    }
    if (startRes.data?.statuscode !== 200) {
      setDownloading(false);
      message.error(startRes.data?.message ?? "Download failed.");
      return;
    }
    const tracking_id = startRes.data?.tracking_id;
    if (!tracking_id) {
      setDownloading(false);
      message.error(startRes.data?.message ?? "Download failed: no tracking id.");
      return;
    }
    const pollPayload = {
      company: companyId,
      task_type: "DOWNLOAD_OBLIGATION_DATA",
      tracking_id,
      file: reportType,
    };
    const pollOnce = () =>
      getTaskStatusForReportFunc(pollPayload).then((res) => {
        if (!res) {
          setDownloading(false);
          message.error("Download failed.");
          return;
        }
        if (!res.data) {
          setDownloading(false);
          message.error(res?.data?.message ?? "Download failed.");
          return;
        }
        if (res.data.isDownloading === true) {
          setTimeout(pollOnce, 3000);
          return;
        }
        if (res.data.isError === true) {
          setDownloading(false);
          message.error(res.data.message ?? "Download failed.");
          return;
        }
        const filePath = res.data?.data;
        if (!filePath) {
          setDownloading(false);
          message.error(res.data.message ?? "Download failed: no file path.");
          return;
        }
        setDownloading(false);
        const token = localStorage.getItem("token");
        const base = (BACKEND_URL_2 || "").replace(/\/$/, "");
        const fullUrl = (filePath || "").startsWith("http") ? filePath : `${base}${filePath.startsWith("/") ? filePath : `/${filePath}`}`;
        const req = new XMLHttpRequest();
        req.open("GET", fullUrl, true);
        if (token) req.setRequestHeader("Authorization", token);
        req.responseType = "blob";
        req.onload = () => {
          const blob = req.response;
          const link = document.createElement("a");
          link.href = window.URL.createObjectURL(blob);
          link.download = `${reportType}-report-${moment().format("YYYY-MM-DD")}.xlsx`;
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
  }, [
    validType,
    isAuthenticated,
    companyId,
    teamId,
    reportType,
    isStatus,
    isPriority,
    isFrequency,
    form,
  ]);

  useEffect(() => {
    if (!validType || !isAuthenticated || !companyId) return;
    if (isUserLogin && !teamId) return;
    if (isAudit && isAuditBlockedRole) return;
    const isObligationReport =
      isStatus || isPriority || isFrequency || isComprehensive;
    if (isObligationReport) {
      setPage(1);
      loadData(1);
      return;
    }
    loadData();
  }, [
    validType,
    isAuthenticated,
    companyId,
    teamId,
    isUserLogin,
    isAudit,
    isAuditBlockedRole,
    loadData,
    isStatus,
    isPriority,
    isFrequency,
    isComprehensive,
  ]);

  if (!validType || !canAccessUserLogin || !canAccessAudit) {
    history.replace(`${APP_PREFIX_PATH}/analytics/reports`);
    return null;
  }

  if (!isAuthenticated && !authLoading) return null;

  const getContractDisplay = (row) =>
    row?.contract_name ?? row?.contract_title ?? row?.c_title ?? "";
  const getObligationDisplay = (row) =>
    row?.obligation_name ?? row?.obligation_title ?? row?.o_title ?? "";
  const rawKeys =
    data.length > 0 && typeof data[0] === "object" ? Object.keys(data[0]) : [];
  const skipKeys = new Set(["contract_id", "obligation_id", "team_id"]);
  const contractNameKeys = ["contract_name", "contract_title", "c_title"];
  const obligationNameKeys = ["obligation_name", "obligation_title", "o_title"];
  const contractKey = contractNameKeys.find((k) => rawKeys.includes(k));
  const obligationKey = obligationNameKeys.find((k) => rawKeys.includes(k));
  const nameKeysSet = new Set([
    ...contractNameKeys,
    ...obligationNameKeys,
  ]);
  const otherKeys = rawKeys.filter(
    (k) =>
      !skipKeys.has(k) &&
      !(k === "id" && rawKeys.includes("user_id")) &&
      k !== contractKey &&
      k !== obligationKey &&
      !nameKeysSet.has(k)
  );
  const seenNormalizedTitles = new Set();
  const dedupedOtherKeys = otherKeys.filter((key) => {
    const normalized = key.replace(/[_\s-]/g, "").toLowerCase();
    if (normalized === "teamid") return false;
    if (seenNormalizedTitles.has(normalized)) return false;
    seenNormalizedTitles.add(normalized);
    return true;
  });
  const contractColumn =
    contractKey != null
      ? {
          title: "Contract",
          key: "contract",
          dataIndex: contractKey,
          ellipsis: true,
          render: (_, row) => String(getContractDisplay(row) ?? ""),
        }
      : null;
  const obligationColumn =
    obligationKey != null
      ? {
          title: "Obligation",
          key: "obligation",
          dataIndex: obligationKey,
          ellipsis: true,
          render: (_, row) => String(getObligationDisplay(row) ?? ""),
        }
      : null;
  const dataDrivenColumns = [
    ...(obligationColumn ? [obligationColumn] : []),
    ...(contractColumn ? [contractColumn] : []),
    ...dedupedOtherKeys.map((key) => ({
      title: formatDataColumnTitle(key),
      dataIndex: key,
      key,
      ellipsis: true,
      render: (val) =>
        val != null && typeof val === "object"
          ? JSON.stringify(val)
          : String(val ?? ""),
    })),
  ];
  const defaultColumns = [
    { title: "Obligation", key: "obligation", dataIndex: "obligation_title", ellipsis: true, render: (_, row) => String(getObligationDisplay(row) ?? "") },
    { title: "Contract", key: "contract", dataIndex: "contract_title", ellipsis: true, render: (_, row) => String(getContractDisplay(row) ?? "") },
    { title: "Report Number", key: "report_number", dataIndex: "report_number", ellipsis: true, render: (v) => String(v ?? "") },
    { title: "Status", key: "status", dataIndex: "status", ellipsis: true, render: (v) => String(v ?? "") },
    { title: "Priority", key: "priority", dataIndex: "priority", ellipsis: true, render: (v) => String(v ?? "") },
    { title: "Due Date", key: "due_date", dataIndex: "due_date", ellipsis: true, render: (v) => String(v ?? "") },
    { title: "Type", key: "types", dataIndex: "types", ellipsis: true, render: (v) => String(v ?? "") },
    { title: "Frequency", key: "frequency", dataIndex: "frequency", ellipsis: true, render: (v) => String(v ?? "") },
  ];
  const columns = dataDrivenColumns.length > 0 ? dataDrivenColumns : defaultColumns;

  return (
    <Spin spinning={loading}>
      <div style={{ padding: "24px", backgroundColor: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <Form
              form={form}
              layout="inline"
              onValuesChange={() => {}}
              initialValues={{
                dateRange: [moment().startOf("year"), moment()],
                status: ["Completed"],
                priority: ["High", "Medium", "Low"],
                frequency: ["One time", "Weekly"],
                auditCategory: [],
              }}
            >
              <Form.Item name="dateRange" rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                <RangePicker format="DD-MM-YYYY" />
              </Form.Item>
              {isStatus && (
                <Form.Item name="status" style={{ marginBottom: 0 }}>
                  <Select mode="multiple" placeholder="Select status" style={{ minWidth: 160 }} allowClear>
                    {REPORT_STATUS_OPTIONS.map((s) => (
                      <Option key={s} value={s}>{s}</Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
              {isPriority && (
                <Form.Item name="priority" style={{ marginBottom: 0 }}>
                  <Select mode="multiple" placeholder="Select priority" style={{ minWidth: 160 }} allowClear>
                    {PRIORITY_OPTIONS.map((p) => (
                      <Option key={p} value={p}>{p}</Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
              {isFrequency && (
                <Form.Item name="frequency" style={{ marginBottom: 0 }}>
                  <Select mode="multiple" placeholder="Select frequency" style={{ minWidth: 160 }} allowClear>
                    {FREQUENCY_OPTIONS.map((f) => (
                      <Option key={f} value={f}>{f}</Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
              {isAudit && (
                <Form.Item name="auditCategory" label="Category" style={{ marginBottom: 0 }}>
                  <Select mode="multiple" placeholder="Select categories" style={{ minWidth: 220 }} allowClear>
                    {AUDIT_LOG_CATEGORIES.map((c) => (
                      <Option key={c} value={c}>{c}</Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
              <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                onClick={() => {
                  if (isUserLogin || isAudit) {
                    loadData();
                    return;
                  }
                  setPage(1);
                  loadData(1);
                }}
              >
                Apply
              </Button>
            </Form.Item>
            </Form>
          </div>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            onClick={isUserLogin ? handleDownloadUserLogin : isAudit ? handleDownloadAudit : handleDownload}
            loading={downloading}
            style={{ flexShrink: 0 }}
          >
            Download Excel
          </Button>
        </div>
        {!isAudit && (
          <Card bordered bodyStyle={{ padding: 0 }}>
            <Table
              size="small"
              rowKey={(r, idx) =>
                `report-${r.report_number ?? r.id ?? r.task_id ?? ""}-${r.obligation_id ?? ""}-${r.contract_id ?? ""}-${idx}`
              }
              columns={columns}
              dataSource={data ?? []}
              pagination={{
                current: isStatus || isPriority || isFrequency || isComprehensive ? page : undefined,
                pageSize: DEFAULT_PAGE_SIZE,
                total,
                showSizeChanger: false,
                ...(isStatus || isPriority || isFrequency || isComprehensive
                  ? {
                      onChange: (p) => {
                        setPage(p);
                        loadData(p);
                      },
                    }
                  : {}),
                showTotal: (t, range) =>
                  range[0] && range[1] ? `${range[0]}-${range[1]} of ${t} items` : `${t} items`,
              }}
              scroll={{ x: "max-content" }}
              locale={{
                emptyText: isUserLogin
                  ? "Select date range and click Download Excel to generate the report."
                  : !companyId || !teamId
                    ? "Select company and team from header"
                    : "No data",
              }}
            />
          </Card>
        )}
      </div>
    </Spin>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
});

export default connect(mapStateToProps)(ReportDetail);
