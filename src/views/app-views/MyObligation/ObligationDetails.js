import React, { useEffect, useRef, useState } from "react";
import {
  Row,
  Col,
  Button,
  Input,
  Upload,
  Table,
  Radio,
  Tabs,
  message,
  Tag,
  DatePicker,
  Spin,
  Modal,
} from "antd";
import moment from "moment";
import {
  UploadOutlined,
  SaveOutlined,
  SendOutlined,
  DownloadOutlined,
  ArrowLeftOutlined,
  SyncOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import { connect } from "react-redux";
import {
  getInstanceSavedDataFunc,
  getInstanceDetailFunc,
  saveInstanceFunc,
  submitInstanceFunc,
  saveRemarksFunc,
  addRemarkFunc,
  uploadInstanceFilesFunc,
  deleteInstanceFileFunc,
  getDownloadUrlFunc,
} from "../../../apis/dashboard/operations";
import { BACKEND_URL_2 } from "../../../actions/types";
import { isContractAdminEquivalent, isCompanyAdminEquivalent } from "../../../utils/roleUtils";
import DocView from "./DocView";

const { TextArea } = Input;
const { TabPane } = Tabs;

const getBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });

const STATUS_COLORS = {
  // Retain existing status colors
  completed: "green",
  inactive: "red",
  "in progress": "processing",
  "not yet due": "blue",
  "over due": "orange",
  overdue: "orange",
  due: "gold",
  complied: "green",
  "not complied": "red",
  // Add colors for ones that used default earlier
  archived: "blue",
  draft: "purple",
  "not applicable": "geekblue",
};

const getStatusTagColor = (status, apiColor) => {
  const normalized = String(status ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
  const api = String(apiColor ?? "").trim();
  if (api && api.toLowerCase() !== "default") return api;
  return STATUS_COLORS[normalized] || "geekblue";
};

/** API may return boolean `approval`, numeric 0/1, or strings; detail payload may omit it while list row has it. */
const normalizeApprovalState = (v) => {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") {
    if (v === 1) return true;
    if (v === 0) return false;
    return null;
  }
  const t = String(v).toLowerCase().trim();
  if (t === "true" || t === "1" || t === "yes" || t === "approved") return true;
  if (t === "false" || t === "0" || t === "no" || t === "rejected") return false;
  return null;
};

/** Backend may return audit_status as bool, 0/1, or strings like "Approved" / "Rejected". */
const isAuditDecisionRecorded = (v) => {
  if (v === undefined || v === null || v === "") return false;
  if (typeof v === "boolean") return true;
  if (typeof v === "number") return v === 0 || v === 1;
  const t = String(v).toLowerCase().trim();
  if (t === "true" || t === "false" || t === "1" || t === "0") return true;
  if (t === "approved" || t === "rejected" || t === "yes" || t === "no") return true;
  return false;
};

/** Detail API often returns role "auditor" for logged-in contract admins; Escalator 1 gate must use session role too. */
const isContractAdminAuditorContext = (instanceRole) =>
  isContractAdminEquivalent(instanceRole) ||
  isContractAdminEquivalent(localStorage.getItem("role"));

const normalizeRoleKey = (r) => String(r ?? "").toLowerCase().replace(/[-_\s]/g, "");

/** Company / contract admin viewing an instance outside Approvals should audit, not see Escalator 1 approve/reject. */
const shouldTreatCompanyAdminAsAuditorNotEsc1 = (roleContext) =>
  isCompanyAdminEquivalent(localStorage.getItem("role")) && roleContext !== "escalator1";

const leftColumns = [
  {
    title: "Field",
    dataIndex: "id",
    key: "id",
    width: "30%",
    onCell: () => ({ style: { backgroundColor: "rgba(0,0,0,0.03)", fontWeight: "bold" } }),
  },
  { title: "Value", dataIndex: "desc", key: "desc" },
];

const detailColumns = [
  {
    title: "Field",
    dataIndex: "id",
    key: "id",
    width: "40%",
    onCell: () => ({ style: { backgroundColor: "rgba(0,0,0,0.03)", fontWeight: "bold" } }),
  },
  { title: "Value", dataIndex: "desc", key: "desc" },
];

/**
 * roleContext: when opening from Approvals pass "escalator1", from Auditing pass "auditor".
 * Ensures correct role-based UI when API does not return role (KCRA alignment).
 */
const ObligationDetails = ({ taskId, reportNumber, types, instanceRow, setshow, isAuthenticated, roleContext, canAudit = true }) => {
  const isMounted = useRef(true);
  useEffect(() => { return () => { isMounted.current = false; }; }, []);

  const companyId = parseInt(localStorage.getItem("company_selected"), 10);
  const teamId = parseInt(localStorage.getItem("team_selected_id"), 10);

  // ── Loading ──────────────────────────────────────────────────────────────
  const [detailLoading, setDetailLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [fileUploadLoading, setFileUploadLoading] = useState(false);

  // ── Fetched data ──────────────────────────────────────────────────────────
  const [savedData, setSavedData] = useState({});

  // ── Left-panel editable fields ────────────────────────────────────────────
  const [statusRadio, setStatusRadio] = useState("");
  const [statusMeta, setStatusMeta] = useState({
    Pending_with_regulatory_authorities: false,
    Management_discussion_approval_pending: false,
    Absence_of_timely_information_to_perform_compliance: false,
    Others: false,
    comment: "",
  });
  const [compliedDate, setCompliedDate] = useState(null);
  const [penalty, setPenalty] = useState("");
  const [interest, setInterest] = useState("");
  const [remarkState, setRemarkState] = useState("");
  const [approvalState, setApprovalState] = useState(null);
  const [auditStatus, setAuditStatus] = useState(null);

  // ── Role (KCRA pattern: from API instanceSaveDetails.role) ─────────────────
  const [currentUser, setCurrentUser] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [isEsc1, setIsEsc1] = useState(false);
  const [isEsc2, setIsEsc2] = useState(false);
  const [isAuditor, setIsAuditor] = useState(false);
  const [draftVal, setDraftVal] = useState(false);

  // ── File upload ───────────────────────────────────────────────────────────
  const [fileData, setFileData] = useState([]);
  const [filesTable, setFilesTable] = useState([]);

  // ── Remarks/docs tables ───────────────────────────────────────────────────
  const [remarksData, setRemarksData] = useState([]);
  const [docsData, setDocsData] = useState([]);

  // ── Overview / Task Details tables ───────────────────────────────────────
  const [overviewData, setOverviewData] = useState([]);
  const [taskDetailsData, setTaskDetailsData] = useState([]);

  // ── Doc preview ───────────────────────────────────────────────────────────
  const [docView, setDocView] = useState(false);
  const [docUrl, setDocUrl] = useState("");
  const [docType, setDocType] = useState("");

  // ── Send email modal ──────────────────────────────────────────────────────
  const [emailVisible, setEmailVisible] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);

  // ── Tag state (work_flow label + color from API, mirrors KCRA tagState) ──
  const [tagState, setTagState] = useState([]);

  // ── Active tab ────────────────────────────────────────────────────────────
  const [activeKey, setActiveKey] = useState("obligation");

  // ─────────────────────────────────────────────────────────────────────────
  // Fetch on mount
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!taskId || !reportNumber) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, reportNumber]);

  // KCRA pattern: role flags from API `currentUser`, else explicit `roleContext` only. No guessing from owner/esc IDs when role is "".
  useEffect(() => {
    const gateAuditor = shouldTreatCompanyAdminAsAuditorNotEsc1(roleContext);
    const ruRaw = currentUser != null && String(currentUser).trim() !== "" ? String(currentUser) : "";
    const ruKey = normalizeRoleKey(ruRaw);
    const ctxKey = normalizeRoleKey(roleContext || "");

    const applyRoleKey = (key) => {
      const ruIsEsc1 = key === "escalator1";
      setIsOwner(key === "owner");
      setIsEsc1(ruIsEsc1 && !gateAuditor);
      setIsEsc2(key === "escalator2" || key === "escalator3");
      setIsAuditor(
        key === "auditor" || key === "contractadmin" || (gateAuditor && ruIsEsc1)
      );
    };

    if (ruKey) {
      applyRoleKey(ruKey);
    } else if (ctxKey) {
      applyRoleKey(ctxKey);
    } else {
      setIsOwner(false);
      setIsEsc1(false);
      setIsEsc2(false);
      setIsAuditor(false);
    }
  }, [currentUser, roleContext]);

  const fetchData = async () => {
    setDetailLoading(true);
    const payload = { company: companyId, team: teamId, types, task_id: taskId, report_number: reportNumber };
    const [savedRes, detailRes] = await Promise.all([
      getInstanceSavedDataFunc(payload),
      getInstanceDetailFunc(payload),
    ]);
    if (!isMounted.current) return;
    setDetailLoading(false);

    const s = savedRes?.data?.statuscode === 200 ? (savedRes.data.data ?? savedRes.data) : null;
    const detailFetchOk = detailRes?.data?.statuscode === 200;
    const detail = detailFetchOk ? (detailRes.data.data ?? detailRes.data) : null;

    const detailRoleNonEmpty = (v) => v != null && String(v).trim() !== "";
    const hasInstanceDetailRole =
      detailRoleNonEmpty(detail?.role) ||
      (detail?.overview &&
        typeof detail.overview === "object" &&
        detailRoleNonEmpty(detail.overview.role)) ||
      (detail?.details &&
        typeof detail.details === "object" &&
        detailRoleNonEmpty(detail.details.role));
    /* Save/Submit / Esc1 radios require a real instance role from get-team-instance-detail — not roleContext alone (e.g. Approvals). */
    const instanceAllowsWorkflowActions = !detailFetchOk || hasInstanceDetailRole;

    const roleFromApi = (detail?.role ?? detail?.overview?.role ?? s?.role) != null && String(detail?.role ?? detail?.overview?.role ?? s?.role).trim() !== ""
      ? String(detail?.role ?? detail?.overview?.role ?? s?.role).trim()
      : "";
    const roleFromRow =
      instanceRow?.role != null && String(instanceRow.role).trim() !== ""
        ? String(instanceRow.role).trim()
        : "";
    /* Saved/detail often send role: "" while the queue row still has the real role — prefer row before roleContext. */
    let effectiveRole = roleFromApi || roleFromRow || roleContext || "";
    if (
      shouldTreatCompanyAdminAsAuditorNotEsc1(roleContext) &&
      normalizeRoleKey(effectiveRole) === "escalator1"
    ) {
      effectiveRole = "contract admin";
    }
    setCurrentUser(effectiveRole);

    const overviewFlat =
      detail?.overview && typeof detail.overview === "object" && !Array.isArray(detail.overview)
        ? detail.overview
        : {};
    const mergedForPopulate = {
      ...(instanceRow ?? {}),
      ...overviewFlat,
      ...(s ?? {}),
    };
    if (roleFromRow && (!mergedForPopulate.role || String(mergedForPopulate.role).trim() === "")) {
      mergedForPopulate.role = roleFromRow;
    }

    if (s) {
      setSavedData(s);
    }
    populateSavedFields(mergedForPopulate, effectiveRole, instanceAllowsWorkflowActions);

    if (detail) {
      buildObligationTab(detail, s);
      buildContractTab(detail, s);
      buildWorkflowTab(detail);
      buildDocumentsTab(detail, s);
    } else {
      const fallback = s ?? instanceRow ?? {};
      buildObligationTab(fallback);
      buildContractTab(fallback);
      buildWorkflowTab(fallback);
      buildDocumentsTab(fallback);
    }

  };

  const getUserDisplay = (obj) => {
    if (obj == null || typeof obj !== "object") return "—";
    const part = obj.email ?? obj.name ?? [obj.first_name, obj.last_name].filter(Boolean).join(" ");
    return part != null && String(part).trim() !== "" ? String(part).trim() : "—";
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Build tab tables: get-team-instance-details returns { overview, remarks, details }
  // ─────────────────────────────────────────────────────────────────────────
  const buildObligationTab = (detailOrFlat, savedFromLeft) => {
    const fmt = (v) => (v != null && String(v).trim() !== "" ? v : "—");
    const hasStructure = detailOrFlat && (detailOrFlat.overview != null || detailOrFlat.details != null);
    const ov = hasStructure ? detailOrFlat.overview : detailOrFlat;
    const det = hasStructure ? detailOrFlat.details : detailOrFlat;
    setOverviewData([
      { key: "o1",  id: "Report Number",    desc: fmt(ov?.report_number ?? detailOrFlat?.report_number) },
      { key: "o2",  id: "Due Date",          desc: fmt(ov?.due_date ?? detailOrFlat?.due_date) },
      { key: "o3",  id: "Submitted On",      desc: fmt(ov?.submitted_on ?? detailOrFlat?.submitted_on) },
      { key: "o4",  id: "Obligation Code",   desc: fmt(det?.obligation_code ?? detailOrFlat?.o_code ?? detailOrFlat?.obligation_code) },
      { key: "o5",  id: "Obligation Title",  desc: fmt(det?.obligation_title ?? detailOrFlat?.o_title ?? detailOrFlat?.obligation_title ?? detailOrFlat?.name) },
      { key: "o6",  id: "Type",              desc: fmt(det?.types ?? detailOrFlat?.o_types ?? detailOrFlat?.types) },
      { key: "o7",  id: "Category",          desc: fmt(det?.obligation_category ?? detailOrFlat?.o_category ?? detailOrFlat?.obligation_category) },
      { key: "o8",  id: "Description",       desc: fmt(det?.obligation_description ?? detailOrFlat?.o_description ?? detailOrFlat?.description) },
      { key: "o9",  id: "Priority",          desc: fmt(det?.priority ?? detailOrFlat?.priority) },
      { key: "o10", id: "Performance Type",  desc: fmt(det?.performance_type ?? detailOrFlat?.performance_type) },
      { key: "o11", id: "Responsibility",    desc: fmt(det?.responsibility ?? detailOrFlat?.responsibility) },
      { key: "o12", id: "Frequency",         desc: fmt(det?.frequency ?? detailOrFlat?.frequency) },
      { key: "o13", id: "Clause No",         desc: fmt(det?.clause_no ?? detailOrFlat?.clause_no) },
      { key: "o14", id: "Clause Name",       desc: fmt(det?.clause_name ?? detailOrFlat?.clause_name) },
      { key: "o15", id: "Proof Required",    desc: (det?.file_flag ?? detailOrFlat?.proof) ? "Yes" : "No" },
    ]);
  };

  const buildContractTab = (detailOrFlat, savedFromLeft) => {
    const fmt = (v) => (v != null && String(v).trim() !== "" ? v : "—");
    const fmtDate = (v) => {
      if (!v) return "—";
      const m = moment(v);
      return m.isValid() ? m.format("DD-MM-YYYY") : fmt(v);
    };
    const hasStructure = detailOrFlat && detailOrFlat.details != null;
    const det = hasStructure ? detailOrFlat.details : detailOrFlat;
    setTaskDetailsData([
      { key: "c1",  id: "Contract Title",       desc: fmt(det?.contract_title ?? detailOrFlat?.c_title) },
      { key: "c2",  id: "Contract Code",        desc: fmt(det?.contract_code ?? detailOrFlat?.c_code) },
      { key: "c3",  id: "Contract Type",       desc: fmt(det?.contract_types ?? det?.contract_type ?? detailOrFlat?.contract_type ?? detailOrFlat?.c_type) },
      { key: "c4",  id: "Category",            desc: fmt(det?.contract_category ?? detailOrFlat?.c_category) },
      { key: "c5",  id: "Contract Status",     desc: fmt(det?.contract_status ?? detailOrFlat?.c_status) },
      { key: "c6",  id: "Party Name",          desc: fmt(det?.party_name ?? detailOrFlat?.party_name) },
      { key: "c7",  id: "Entity Name",         desc: fmt(det?.entity ?? detailOrFlat?.entity_name ?? detailOrFlat?.entity) },
      { key: "c8",  id: "Counterparty Name",   desc: fmt(det?.counterparty_name ?? detailOrFlat?.counterparty_name) },
      { key: "c9",  id: "Effective Date",      desc: fmtDate(det?.effective_date ?? detailOrFlat?.effective_date) },
      { key: "c10", id: "Expiry Date",         desc: fmtDate(det?.expiry_date ?? detailOrFlat?.expiry_date ?? detailOrFlat?.expiration_date) },
      { key: "c11", id: "Description",         desc: fmt(det?.contract_description ?? detailOrFlat?.c_description ?? detailOrFlat?.contract_description) },
    ]);
  };

  const buildWorkflowTab = (detailOrFlat) => {
    const hasStructure = detailOrFlat && Array.isArray(detailOrFlat.remarks);
    const list = hasStructure ? detailOrFlat.remarks : (detailOrFlat?.logs ?? detailOrFlat?.status_logs ?? []);
    const getRoleDisplay = (log) => {
      const roleVal =
        log?.remark_role ??
        log?.role ??
        log?.user_role ??
        log?.remarked_by?.role ??
        log?.remarked_by?.user_role ??
        log?.submitted_role;
      return roleVal != null && String(roleVal).trim() !== "" ? String(roleVal) : "—";
    };
    const getTimestamp = (log) => {
      const raw = log?.remarked_on ?? log?.submitted_on ?? log?.created_at ?? log?.date;
      if (!raw) return "—";
      const m = moment(raw);
      return m.isValid() ? m.format("DD-MM-YYYY HH:mm:ss") : String(raw);
    };
    setRemarksData(
      list.map((log, i) => ({
        key: i,
        remark: (log.remarks ?? log.activity) ?? "—",
        remarkedBy: hasStructure
          ? getUserDisplay(log.remarked_by)
          : (log?.submitted_by ?? log?.user ?? "—"),
        role: getRoleDisplay(log),
        timestamp: getTimestamp(log),
      }))
    );
  };

  const buildDocumentsTab = (detailOrFlat, savedFromLeft) => {
    const hasStructure = detailOrFlat && (detailOrFlat.overview != null || detailOrFlat.details != null);
    const list = hasStructure
      ? (detailOrFlat.details?.contract_file ?? detailOrFlat.files ?? [])
      : (detailOrFlat?.files ?? savedFromLeft?.files ?? []);
    setDocsData(
      list.map((f, i) => ({
        key: i,
        title: f.original_file_name ?? f.file_name ?? "—",
        type: (f.original_file_name ?? f.file_name ?? "").split(".").pop() || "—",
        updatedon: f.uploaded_on ?? "—",
        download: (
          <Link to="#!" onClick={() => handleDownload(f)}>
            <DownloadOutlined style={{ fontSize: 18 }} />
          </Link>
        ),
        ...(isOwner && draftVal ? {
          delete: (
            <Link to="#!" onClick={() => handleDeleteFile(f.id)} style={{ color: "red" }}>
              <DeleteOutlined style={{ fontSize: 18 }} />
            </Link>
          ),
        } : {}),
      }))
    );
  };

  const normalizeStatusFromApi = (apiStatus) => {
    if (apiStatus == null || apiStatus === "") return "";
    const lower = String(apiStatus).toLowerCase().trim();
    if (lower === "complied" || lower === "complied before due date" || lower === "complied after due date") return "Completed";
    if (lower === "not complied") return "Inactive";
    if (lower === "not applicable") return "Archived";
    if (lower === "delayed complied" || lower === "delaye complied") return "Draft";
    if (lower === "overdue" || lower === "over due") return "Over Due";
    if (lower === "not yet due") return "Not Yet Due";
    if (lower === "in progress" || lower === "due" || lower === "draft" || lower === "completed" || lower === "inactive" || lower === "archived") return apiStatus;
    return apiStatus;
  };

  const populateSavedFields = (s, effectiveRoleArg, instanceAllowsWorkflowActions = true) => {
    const rawStatus = s?.status ?? s?.user_status ?? s?.admin_status ?? "";
    setStatusRadio(normalizeStatusFromApi(rawStatus) || rawStatus);
    setPenalty(s?.penalty != null ? String(s.penalty) : "");
    setInterest(s?.interest != null ? String(s.interest) : "");
    if (s?.status_meta && typeof s.status_meta === "object" && Object.keys(s.status_meta).length > 0) {
      setStatusMeta(s.status_meta);
    }
    if (s?.obligation_date) {
      const m = moment(s.obligation_date, ["DD-MM-YYYY", "YYYY-MM-DD"], true);
      setCompliedDate(m.isValid() ? m : null);
    }
    const apiApproval = normalizeApprovalState(s?.approval ?? s?.approval_status);
    /* Show only what the API sends for approval / approval_status — do not infer from workflow logs. */
    setApprovalState(
      apiApproval === true ? true : apiApproval === false ? false : null
    );
    setAuditStatus(s?.audit_status ?? null);
    setTagState([s?.work_flow || "", s?.color || ""]);
    if (s?.files && Array.isArray(s.files)) {
      setFilesTable(
        s.files.map((f, i) => ({
          key: i,
          title: f.original_file_name ?? f.file_name ?? "—",
          type: (f.original_file_name ?? "").split(".").pop(),
          updatedon: f.uploaded_on ?? "—",
          download: (
            <Link to="#!" onClick={() => handleDownload(f)}>
              <DownloadOutlined style={{ fontSize: 18 }} />
            </Link>
          ),
          ...(isOwner && draftVal
            ? {
                delete: (
                  <Link to="#!" onClick={() => handleDeleteFile(f.id)} style={{ color: "red" }}>
                    <DeleteOutlined style={{ fontSize: 18 }} />
                  </Link>
                ),
              }
            : {}),
        }))
      );
    }
    // KCRA-aligned: draftVal by role (owner: sm[2] draft/rejected; escalator1: sm[1] draft; auditor: sm[1] not null)
    const sm = s?.status_management ?? {};
    const roleLower = (effectiveRoleArg != null ? String(effectiveRoleArg) : "").toLowerCase().trim();
    const esc1Approved = apiApproval === true;
    let canEdit = false;
    if (!roleLower) {
      // API returned no role and no roleContext — never open owner/esc/auditor edit paths from status_management alone.
      canEdit = false;
    } else if (roleLower === "escalator1") {
      const auditDone = isAuditDecisionRecorded(s?.audit_status);
      if (
        !esc1Approved &&
        !auditDone &&
        sm["1"] != null &&
        String(sm["1"]).toLowerCase() === "draft"
      ) {
        canEdit = true;
      }
    } else if (roleLower === "auditor" || roleLower === "contract admin") {
      // Freeze auditor UI after Approve/Reject is recorded (no radios, no Save/Submit).
      const rawAudit = s?.audit_status;
      const auditorDecided = isAuditDecisionRecorded(rawAudit);
      const baseAuditorEditable =
        sm["1"] != null && sm["1"] !== undefined && !auditorDecided;
      // Contract admin (session or instance role) may audit only after Escalator 1 has approved (approval === true).
      if (isContractAdminAuditorContext(effectiveRoleArg)) {
        if (baseAuditorEditable && esc1Approved) canEdit = true;
      } else if (baseAuditorEditable) {
        canEdit = true;
      }
    } else {
      if (sm["2"] !== null && sm["2"] !== undefined) {
        const v = String(sm["2"]).toLowerCase();
        if (v === "draft" || v === "rejected") canEdit = true;
      }
    }
    if (!instanceAllowsWorkflowActions) {
      canEdit = false;
    }
    setDraftVal(canEdit);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // File handlers
  // ─────────────────────────────────────────────────────────────────────────
  const handleDownload = async (fileObj) => {
    const res = await getDownloadUrlFunc({
      category: "OBLIGATION_FILES",
      file_id: fileObj.id,
      fileName: fileObj.original_file_name ?? fileObj.file_name,
    });
    if (res?.data?.statuscode === 200) {
      const url = res.data.data ?? res.data.url;
      const fullUrl = url && !/^https?:\/\//i.test(url) ? `${BACKEND_URL_2.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}` : url;
      if (!fullUrl) {
        message.error("Failed to get download link.");
        return;
      }
      const token = localStorage.getItem("token");
      const req = new XMLHttpRequest();
      req.open("GET", fullUrl, true);
      if (token) req.setRequestHeader("Authorization", token);
      req.responseType = "blob";
      req.onload = () => {
        const blob = req.response;
        const link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.download = fileObj.original_file_name ?? fileObj.file_name ?? "download";
        link.click();
        window.URL.revokeObjectURL(link.href);
      };
      req.onerror = () => {
        message.error("Failed to download file.");
      };
      req.send();
    } else {
      message.error("Failed to get download link.");
    }
  };

  const handleDeleteFile = async (fileId) => {
    Modal.confirm({
      title: "Delete File",
      content: "Are you sure you want to delete this file?",
      okText: "Delete",
      okType: "danger",
      onOk: async () => {
        const res = await deleteInstanceFileFunc({ file_id: fileId });
        if (res?.data?.statuscode === 200) {
          message.success("File deleted.");
          fetchData();
        } else {
          message.error("Failed to delete file.");
        }
      },
    });
  };

  const fileUploadProps = {
    beforeUpload: (file) => { setFileData((prev) => [...prev, file]); return false; },
    onRemove: (file) => setFileData((prev) => prev.filter((f) => f.uid !== file.uid)),
    onPreview: async (file) => {
      if (!file.url && !file.preview) {
        setDocType(file.originFileObj.type);
        const url = await getBase64(file.originFileObj);
        setDocUrl(url);
        setDocView(true);
      }
    },
    fileList: fileData,
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Save (KCRA: branch by role – owner full, esc1 approval+remarks, esc2/3 remarks only, auditor audit_status+remarks)
  // ─────────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const sid = savedData?.id ?? taskId;
    const rn = savedData?.report_number ?? reportNumber;

    if (isEsc2) {
      await handleSaveRemark();
      return;
    }

    if (isOwner) {
      const values = {
        company: companyId,
        team: teamId,
        types,
        task_id: sid,
        report_number: rn,
        status: statusRadio,
        status_meta: statusRadio === "Inactive" ? statusMeta : undefined,
        obligation_date: compliedDate ? new Date(compliedDate.format("YYYY-MM-DD")) : null,
        penalty: penalty === "" ? null : penalty,
        interest: interest === "" ? null : interest,
        remarks: remarkState,
        team_obligation_id: instanceRow?.team_obligation_id ?? null,
        approval: approvalState,
        audit_status: auditStatus,
      };
      setSaveLoading(true);
      const res = await saveInstanceFunc(values);
      setSaveLoading(false);
      if (!isMounted.current) return;
      if (res?.data?.statuscode === 200) {
        message.success("Saved successfully.");
        if (fileData.length > 0) await uploadFiles(sid, rn);
        await fetchData();
        if (isMounted.current) setRemarkState("");
      } else {
        message.error(res?.data?.message ?? "Failed to save.");
      }
      return;
    }

    if (isEsc1) {
      if (approvalState === false && !String(remarkState ?? "").trim()) {
        message.error("Please provide a remark when rejecting.");
        return;
      }
      const values = {
        company: companyId,
        team: teamId,
        types,
        task_id: sid,
        report_number: rn,
        remarks: remarkState,
        approval: approvalState,
        team_obligation_id: instanceRow?.team_obligation_id ?? null,
      };
      setSaveLoading(true);
      const res = await saveInstanceFunc(values);
      setSaveLoading(false);
      if (!isMounted.current) return;
      if (res?.data?.statuscode === 200) {
        message.success("Saved successfully.");
        await fetchData();
        if (isMounted.current) setRemarkState("");
      } else {
        message.error(res?.data?.message ?? "Failed to save.");
      }
      return;
    }

    if (isAuditor) {
      if (isContractAdminAuditorContext(currentUser) && approvalState !== true) {
        message.warning("Escalator 1 must approve this instance before you can save.");
        return;
      }
      if (auditStatus === false && !String(remarkState ?? "").trim()) {
        message.error("Please provide a remark when rejecting.");
        return;
      }
      const values = {
        company: companyId,
        team: teamId,
        types,
        task_id: sid,
        report_number: rn,
        remarks: remarkState,
        audit_status: auditStatus,
        team_obligation_id: instanceRow?.team_obligation_id ?? null,
      };
      setSaveLoading(true);
      const res = await saveInstanceFunc(values);
      setSaveLoading(false);
      if (!isMounted.current) return;
      if (res?.data?.statuscode === 200) {
        message.success("Saved successfully.");
        await fetchData();
        if (isMounted.current) setRemarkState("");
      } else {
        message.error(res?.data?.message ?? "Failed to save.");
      }
      return;
    }

    message.warning("No role identified to save.");
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Submit
  // ─────────────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (isContractAdminAuditorContext(currentUser) && isAuditor && approvalState !== true) {
      message.warning("Escalator 1 must approve this instance before you can submit.");
      return;
    }
    if (isEsc1 && draftVal && (approvalState === null || approvalState === undefined)) {
      message.error("Please select Approve or Reject before submitting.");
      return;
    }
    if (isEsc1 && draftVal && approvalState === false && !String(remarkState ?? "").trim()) {
      message.error("Please provide a remark when rejecting.");
      return;
    }
    if (isAuditor && draftVal && canAudit && auditStatus === false && !String(remarkState ?? "").trim()) {
      message.error("Please provide a remark when rejecting.");
      return;
    }
    if (isOwner) {
      // Date and remarks mandatory only for Completed and Archived; optional for rest
      if ((statusRadio === "Completed" || statusRadio === "Archived") && !compliedDate) {
        message.error("Please specify the Obligation date.");
        return;
      }
      if ((statusRadio === "Completed" || statusRadio === "Archived") && !remarkState) {
        message.error("Please provide a remark before submitting.");
        return;
      }
    }
    const sid = savedData?.id ?? taskId;
    const rn = savedData?.report_number ?? reportNumber;
    const values = {
      company: companyId,
      team: teamId,
      types,
      task_id: sid,
      report_number: rn,
      status: statusRadio,
      status_meta: statusRadio === "Inactive" ? statusMeta : undefined,
      obligation_date: compliedDate ? new Date(compliedDate.format("YYYY-MM-DD")) : null,
      penalty: penalty === "" ? null : penalty,
      interest: interest === "" ? null : interest,
      remarks: remarkState,
      team_obligation_id: instanceRow?.team_obligation_id ?? null,
      approval: approvalState,
      audit_status: auditStatus,
    };
    setSubmitLoading(true);
    // KCRA pattern: save instance first, then submit
    const saveRes = await saveInstanceFunc(values);
    if (!isMounted.current) {
      setSubmitLoading(false);
      return;
    }
    if (saveRes?.data?.statuscode !== 200) {
      setSubmitLoading(false);
      message.error(saveRes?.data?.message ?? "Failed to save.");
      return;
    }
    if (fileData.length > 0) await uploadFiles(sid, rn);
    const res = await submitInstanceFunc(values);
    setSubmitLoading(false);
    if (!isMounted.current) return;
    if (res?.data?.statuscode === 200) {
      message.success("Submitted successfully.");
      await fetchData();
      if (isMounted.current) {
        setRemarkState("");
      }
    } else {
      message.error(res?.data?.message ?? "Failed to submit.");
    }
  };

  const uploadFiles = async (sid, rn) => {
    setFileUploadLoading(true);
    const formData = new FormData();
    formData.append("company", companyId);
    formData.append("team", teamId);
    formData.append("category", "OBLIGATION_FILES");
    formData.append("task_id", sid);
    formData.append("report_number", rn);
    formData.append("types", types);
    fileData.forEach((f) => formData.append("data", f));
    await uploadInstanceFilesFunc(formData);
    setFileData([]);
    setFileUploadLoading(false);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Send Remarks: Esc2/Esc3 use add-remark API (KCRA); others use save-remarks
  // ─────────────────────────────────────────────────────────────────────────
  const handleSaveRemark = async () => {
    const basePayload = {
      company: companyId,
      team: teamId,
      types,
      task_id: savedData?.id ?? taskId,
      report_number: savedData?.report_number ?? reportNumber,
      remarks: remarkState,
      team_obligation_id: instanceRow?.team_obligation_id ?? null,
    };
    const roleForApi = (currentUser != null && String(currentUser).trim() !== "")
      ? String(currentUser).trim()
      : (instanceRow?.esc2_id === parseInt(localStorage.getItem("user_id"), 10) ? "escalator2" : "escalator3");
    const res = isEsc2
      ? await addRemarkFunc({ ...basePayload, role: roleForApi })
      : await saveRemarksFunc(basePayload);
    if (res?.data?.statuscode === 200) {
      message.success("Remark saved.");
      await fetchData();
      if (isMounted.current) setRemarkState("");
    } else {
      message.error(res?.data?.message ?? "Failed to save remark.");
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Determine if user can edit
  // ─────────────────────────────────────────────────────────────────────────
  const canEdit = draftVal && (isOwner || isEsc1 || isEsc2 || (isAuditor && canAudit));

  // ─────────────────────────────────────────────────────────────────────────
  // Column defs
  // ─────────────────────────────────────────────────────────────────────────
  const remarksColumns = [
    { title: "Remark", dataIndex: "remark", key: "remark" },
    { title: "Remarked By", dataIndex: "remarkedBy", key: "remarkedBy", width: 180 },
    { title: "Role", dataIndex: "role", key: "role", width: 140 },
    { title: "Timestamp", dataIndex: "timestamp", key: "timestamp", width: 190 },
  ];

  const docsColumns = [
    { title: "File Title", dataIndex: "title", key: "title" },
    { title: "File Type", dataIndex: "type", key: "type" },
    { title: "Uploaded On", dataIndex: "updatedon", key: "updatedon" },
    { title: "Download", dataIndex: "download", key: "download" },
    ...(isOwner && draftVal ? [{ title: "Delete", dataIndex: "delete", key: "delete" }] : []),
  ];

  const uploadedFilesColumns = [
    { title: "File Title", dataIndex: "title", key: "title" },
    { title: "File Type", dataIndex: "type", key: "type" },
    { title: "Uploaded On", dataIndex: "updatedon", key: "updatedon" },
    { title: "View", dataIndex: "download", key: "download" },
    ...(isOwner && draftVal ? [{ title: "Delete", dataIndex: "delete", key: "delete" }] : []),
  ];

  // ─────────────────────────────────────────────────────────────────────────
  // JSX
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div style={{ marginTop: 16 }}>
      {/* Go Back */}
      <span className="float-right">
        <Link
          className="btn btn-primary"
          style={{ fontSize: "100%", position: "absolute", top: 30, right: 30 }}
          to="#!"
          onClick={(e) => { e.preventDefault(); setshow(false); }}
        >
          <ArrowLeftOutlined /> Go Back
        </Link>
      </span>

      <Spin spinning={detailLoading}>
        <Row>
          {/* ── Left panel ── */}
          <Col sm={10} md={10} lg={10} className="mb-3 p-0" style={{ border: "thin solid rgba(0,0,0,0.2)" }}>

              {/* Left-panel table — status tag is row "5" (KCRA pattern) */}
            <Table
              showHeader={false}
              columns={leftColumns}
              loading={detailLoading}
              dataSource={[
                // Row 5: status tag banner (mirrors KCRA key "5")
                {
                  key: "5",
                  id: (
                    <div>
                      {tagState.length > 0 && tagState[0] && (
                        <Tag color={getStatusTagColor(tagState[0], tagState[1])}>{tagState[0]}</Tag>
                      )}
                    </div>
                  ),
                  desc: <span></span>,
                },
                // Status row
                {
                  key: "status",
                  id: "Status",
                  desc: canEdit && isOwner ? (
                    <>
                      <Radio.Group onChange={(e) => setStatusRadio(e.target.value)} value={statusRadio}>
                        <Radio value="Completed">Completed</Radio><br />
                        <Radio value="Inactive">Inactive</Radio><br />
                        <Radio value="In Progress">In Progress</Radio><br />
                        <Radio value="Archived">Archived</Radio><br />
                        <Radio value="Draft">Draft</Radio>
                      </Radio.Group>
                    </>
                  ) : (
                    <>
                      {statusRadio !== "" && statusRadio !== null && (
                        <Tag color={getStatusTagColor(statusRadio)}>{statusRadio}</Tag>
                      )}
                    </>
                  ),
                },
                // Due date (displayed as "Due Date")
                {
                  key: "dueDate",
                  id: "Due Date",
                  desc: (() => {
                    const raw = savedData?.due_date;
                    if (!raw) return "—";
                    const m = moment(raw, ["DD-MM-YYYY", "YYYY-MM-DD"], true);
                    return m.isValid() ? m.format("DD-MM-YYYY") : (typeof raw === "string" ? raw : "—");
                  })(),
                },
                // Obligation date (complied date) — always show; display "-" when not present
                {
                  key: "complied",
                  id: "Obligation Date",
                  desc: canEdit && isOwner ? (
                    <>
                      <DatePicker
                        format="DD-MM-YYYY"
                        value={compliedDate}
                        disabledDate={(c) => c && c > moment()}
                        onChange={(e) => setCompliedDate(e)}
                        style={{ width: "100%" }}
                      />
                      {(statusRadio === "Completed" || statusRadio === "Archived") && (
                        <p className="text-danger mb-0">* Required</p>
                      )}
                    </>
                  ) : (() => {
                    const raw = savedData?.obligation_date;
                    if (raw == null || raw === "") return "—";
                    const m = moment(raw, ["DD-MM-YYYY", "YYYY-MM-DD"], true);
                    return m.isValid() ? m.format("DD MMMM YYYY") : "—";
                  })(),
                },
                // Penalty
                {
                  key: "penalty",
                  id: "Penalty",
                  desc: canEdit && isOwner ? (
                    <>
                      <small>*Numbers only</small>
                      <Input
                        value={penalty}
                        placeholder="Penalty"
                        onChange={(e) => setPenalty(e.target.value)}
                      />
                    </>
                  ) : penalty || "",
                },
                // Interest
                {
                  key: "interest",
                  id: "Interest",
                  desc: canEdit && isOwner ? (
                    <>
                      <small>*Numbers only</small>
                      <Input
                        value={interest}
                        placeholder="Interest"
                        onChange={(e) => setInterest(e.target.value)}
                      />
                    </>
                  ) : interest || "",
                },
                // Workflow / Remarks
                {
                  key: "workflow",
                  id: "Workflow",
                  desc: (() => {
                    const workflowRemarkLocked =
                      (isEsc1 && approvalState === true) ||
                      (isAuditor && canAudit && isAuditDecisionRecorded(auditStatus));
                    if (
                      (isOwner || isEsc1 || isEsc2 || isAuditor) &&
                      draftVal &&
                      !workflowRemarkLocked
                    ) {
                      return (
                        <>
                          <TextArea
                            value={remarkState}
                            onChange={(e) => {
                              const restricted = /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console\.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                              if (restricted.test(e.target.value)) {
                                message.error("Restricted character/word(s) detected.");
                                setRemarkState("");
                              } else {
                                setRemarkState(e.target.value);
                              }
                            }}
                          />
                          {isEsc1 &&
                            draftVal &&
                            approvalState === false &&
                            !String(remarkState ?? "").trim() && (
                              <span className="text-danger">* Remark required when rejecting</span>
                            )}
                          {isAuditor &&
                            canAudit &&
                            draftVal &&
                            auditStatus === false &&
                            !String(remarkState ?? "").trim() && (
                              <span className="text-danger">* Remark required when rejecting</span>
                            )}
                          {isOwner &&
                            !isAuditor &&
                            (statusRadio === "Completed" || statusRadio === "Archived") &&
                            remarkState === "" && (
                              <span className="text-danger">*Required</span>
                            )}
                        </>
                      );
                    }
                    return (
                      <Link to="#!" onClick={(e) => { e.preventDefault(); setActiveKey("workflow"); }}>
                        View
                      </Link>
                    );
                  })(),
                },
                // Approval Status — Esc1 only: radios while draftVal true (sm[1] draft, no Esc1 approval yet, auditor not finished).
                {
                  key: "approval",
                  id: "Approval Status",
                  desc: isEsc1 && draftVal && !isAuditDecisionRecorded(auditStatus) ? (
                    <Radio.Group
                      onChange={(e) => {
                        const v = e.target.value;
                        setApprovalState(v === "approve" ? true : null);
                      }}
                      value={approvalState === true ? "approve" : undefined}
                      disabled={isOwner || isEsc2}
                    >
                      <Radio value="approve">Approve</Radio>
                    </Radio.Group>
                  ) : approvalState === null
                    ? ""
                    : approvalState
                    ? "Approved"
                    : "Rejected",
                },
                // Auditor Status (contract admin: only after Escalator 1 approval === true)
                {
                  key: "auditStatus",
                  id: "Auditor Status",
                  desc: (() => {
                    const contractAdminAuditor =
                      isAuditor && canAudit && isContractAdminAuditorContext(currentUser);
                    const esc1Approved = approvalState === true;
                    if (isAuditor && draftVal && canAudit && !(contractAdminAuditor && !esc1Approved)) {
                      return (
                        <Radio.Group
                          onChange={(e) => setAuditStatus(e.target.value)}
                          value={auditStatus}
                          disabled={isOwner || isEsc2 || isEsc1}
                        >
                          <Radio value={true}>Approve</Radio>
                          <Radio value={false}>Reject</Radio>
                        </Radio.Group>
                      );
                    }
                    if (contractAdminAuditor && !esc1Approved) return "";
                    if (auditStatus === null) return "";
                    return auditStatus ? "Approved" : "Rejected";
                  })(),
                },
              ]}
              onRow={(record) => ({
                style: {
                  display: record.hasOwnProperty("visible")
                    ? record.visible === "Completed"
                      ? "table-row"
                      : "none"
                    : "table-row",
                },
              })}
              style={{ fontSize: "12px" }}
              className="m-0 p-0"
              pagination={false}
            />

            {/* File section: upload only for owner (always visible for owner); table shown when files exist or owner can edit */}
            <div
              className="mt-2 p-2"
              style={{ display: filesTable.length > 0 || (canEdit && isOwner) ? "" : "none" }}
            >
              <div
                className="uploadWrapper"
                style={{ display: canEdit && isOwner ? "" : "none" }}
              >
                <h5 className="bg-gray-lighter px-3 py-2">
                  File Upload
                </h5>
                <Upload {...fileUploadProps} name="uploadsz">
                  <Button>
                    <UploadOutlined /> Upload
                  </Button>
                </Upload>
              </div>
              <Table
                columns={uploadedFilesColumns}
                dataSource={filesTable ?? []}
                loading={detailLoading}
                style={{ fontSize: "12px" }}
                className="border m-0 p-0 mt-2"
                pagination={false}
              />
            </div>

            {/* Action buttons (KCRA: Save for all roles, Submit only for owner / esc1 / auditor, not esc2/esc3) */}
            <Col sm={24} className="text-left overflow-auto mb-3 ml-2 mt-2">
              {canEdit && (
                <Button
                  type="primary"
                  className="mr-3"
                  icon={<SaveOutlined />}
                  loading={saveLoading || fileUploadLoading}
                  disabled={detailLoading || (isAuditor && !draftVal)}
                  onClick={handleSave}
                >
                  {saveLoading || fileUploadLoading ? <SyncOutlined spin /> : "Save"}
                </Button>
              )}
              {canEdit && !isEsc2 && (
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  loading={submitLoading}
                  onClick={handleSubmit}
                >
                  {submitLoading ? <SyncOutlined spin /> : "Submit"}
                </Button>
              )}
              {false && (
                <Button
                  type="primary"
                  className="float-right mr-2"
                  onClick={() => setEmailVisible(true)}
                >
                  Send Email
                </Button>
              )}
            </Col>
          </Col>

          {/* ── Right panel ── */}
          <Col sm={14} md={14} lg={14} className="mb-3 p-0 pl-2">
            <div className="w-100" style={{ border: "thin solid rgba(0,0,0,0.2)" }}>
              <Tabs defaultActiveKey="obligation" activeKey={activeKey} onChange={setActiveKey}>

                {/* Obligation tab */}
                <TabPane tab="Obligation" key="obligation" className="pl-2 pb-2 pr-2">
                  <Table
                    showHeader={false}
                    columns={detailColumns}
                    dataSource={overviewData ?? []}
                    loading={detailLoading}
                    style={{ fontSize: 12 }}
                    className="border m-0 p-0"
                    pagination={false}
                  />
                </TabPane>

                {/* Contract tab */}
                <TabPane tab="Contract" key="contract" className="pl-2 pb-2 pr-2">
                  <Table
                    showHeader={false}
                    columns={detailColumns}
                    dataSource={taskDetailsData ?? []}
                    loading={detailLoading}
                    style={{ fontSize: 12 }}
                    className="border m-0 p-0"
                    pagination={false}
                  />
                </TabPane>

                {/* Documents tab */}
                <TabPane tab="Documents" key="documents" className="pl-2 pb-2 pr-2">
                  <Table
                    columns={docsColumns}
                    dataSource={docsData ?? []}
                    loading={detailLoading}
                    style={{ fontSize: 12 }}
                    className="border m-0 p-0"
                    pagination={false}
                    locale={{ emptyText: "No documents uploaded" }}
                  />
                </TabPane>

                {/* Workflow tab */}
                <TabPane tab="Workflow" key="workflow" className="pl-2 pb-2 pr-2">
                  <Table
                    columns={remarksColumns}
                    dataSource={remarksData ?? []}
                    loading={detailLoading}
                    style={{ fontSize: 12 }}
                    className="border m-0 p-0"
                    pagination={false}
                    scroll={(remarksData ?? []).length > 3 ? { y: 360 } : {}}
                    locale={{ emptyText: "No workflow activity" }}
                  />
                </TabPane>

              </Tabs>
            </div>
          </Col>
        </Row>
      </Spin>

      {/* Doc preview modal */}
      <DocView
        visible={docView}
        cancel={setDocView}
        docUrl={docUrl}
        setdocUrl={setDocUrl}
        docType={docType}
        setdocType={setDocType}
      />

      {/* Send Email modal */}
      <Modal
        title="Send Email"
        visible={emailVisible}
        onCancel={() => setEmailVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setEmailVisible(false)}>Cancel</Button>,
          <Button
            key="send"
            type="primary"
            loading={emailLoading}
            onClick={async () => {
              if (!emailTo) { message.warning("Please enter recipient email."); return; }
              setEmailLoading(true);
              const res = await saveRemarksFunc({
                company: companyId,
                team: teamId,
                types,
                task_id: savedData?.id ?? taskId,
                report_number: savedData?.report_number ?? reportNumber,
                compose_email: true,
                remarks: { sent_to: emailTo.split(",").map((e) => e.trim()), subject: emailSubject, body: emailBody },
                team_obligation_id: instanceRow?.team_obligation_id ?? null,
              });
              setEmailLoading(false);
              if (res?.data?.statuscode === 200) {
                message.success("Email sent.");
                setEmailVisible(false);
                setEmailTo("");
                setEmailSubject("");
                setEmailBody("");
                fetchData();
              } else {
                message.error(res?.data?.message ?? "Failed to send email.");
              }
            }}
          >
            Send
          </Button>,
        ]}
      >
        <div className="mb-3">
          <label>To (comma-separated)</label>
          <Input value={emailTo} onChange={(e) => setEmailTo(e.target.value)} placeholder="email@example.com" />
        </div>
        <div className="mb-3">
          <label>Subject</label>
          <Input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder="Subject" />
        </div>
        <div>
          <label>Message</label>
          <TextArea rows={5} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} placeholder="Message..." />
        </div>
      </Modal>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
});

export default connect(mapStateToProps)(ObligationDetails);
