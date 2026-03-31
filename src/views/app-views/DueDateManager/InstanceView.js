import React, { useEffect, useRef, useState, useMemo } from "react";
import { Table, message, Modal, Tooltip, DatePicker, Button } from "antd";
import { EditOutlined, BulbOutlined, EyeOutlined } from "@ant-design/icons";
import moment from "moment";
import { connect } from "react-redux";
import { useParams } from "react-router-dom";
import {
  listTimeInstancesFunc,
  listEventInstancesFunc,
  changeDueDateFunc,
} from "../../../apis/dashboard/operations";
import ObligationDetails from "../MyObligation/ObligationDetails";

const DEFAULT_PAGE_SIZE = 20;

const parseDate = (value) => {
  if (value == null || value === "") return null;
  if (moment.isMoment(value) && value.isValid()) return value;
  if (typeof value === "string") {
    const ddmmyyyy = moment(value, "DD-MM-YYYY", true);
    if (ddmmyyyy.isValid()) return ddmmyyyy;
    const iso = moment(value, moment.ISO_8601, true);
    if (iso.isValid()) return iso;
  }
  const any = moment(value);
  return any.isValid() ? any : null;
};

const DueDateInstanceView = ({
  isAuthenticated,
  authLoading,
  type: typeProp,
  teamObligationId: teamObligationIdProp,
  contractId: contractIdProp,
  fromTab,
  searchTerm: searchTermProp,
  readOnly = false,
  onDetailOpen,
  onDetailClose,
}) => {
  const params = useParams();
  const type = fromTab ? typeProp : (params.type || typeProp);
  const teamObligationId = fromTab
    ? String(teamObligationIdProp)
    : (params.teamObligationId || String(teamObligationIdProp || ""));
  const isMountedRef = useRef(true);
  const [loading, setLoading] = useState(false);
  const [fullDataList, setFullDataList] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const searchTerm = searchTermProp ?? "";
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentData, setCurrentData] = useState(null);
  const [newDueDate, setNewDueDate] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const companyId = localStorage.getItem("company_selected");
  const teamId = localStorage.getItem("team_selected_id");
  const isTimeBased = type === "time-based";

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !teamObligationId || !companyId || !teamId) {
      setFullDataList([]);
      setTotalRecords(0);
      return;
    }
    const from_id = (currentPage - 1) * pageSize;
    const to_id = currentPage * pageSize;
    setLoading(true);
    (isTimeBased ? listTimeInstancesFunc : listEventInstancesFunc)({
      company: parseInt(companyId, 10),
      team: parseInt(teamId, 10),
      from_id,
      to_id,
      query: [],
      search: searchTerm.trim() || "",
      team_obligation_id: parseInt(teamObligationId, 10),
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        setLoading(false);
        const payload = res?.data;
        if (payload?.statuscode === 200) {
          const raw = Array.isArray(payload?.data) ? payload.data : [];
          setFullDataList(raw);
          const total = payload.total ?? payload.records ?? payload.count ?? raw.length;
          setTotalRecords(Number(total));
        } else {
          setFullDataList([]);
          setTotalRecords(0);
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setLoading(false);
        setFullDataList([]);
        setTotalRecords(0);
        message.error("Failed to load instances.");
      });
  }, [isAuthenticated, companyId, teamId, teamObligationId, type, isTimeBased, refreshKey, currentPage, pageSize, searchTerm]);

  const tableData = useMemo(() => {
    return fullDataList.map((r, i) => ({
      ...r,
      _rowKey: `${r?.id ?? r?.report_number ?? "row"}-${(currentPage - 1) * pageSize + i}`,
    }));
  }, [fullDataList, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  if (!isAuthenticated && !authLoading) {
    return null;
  }

  const emptyFallback = (val) =>
    val != null && String(val).trim() !== "" ? val : "—";

  const getEmail = (v) => {
    if (v == null) return "—";
    if (typeof v === "string") return v.trim() || "—";
    if (typeof v === "object" && !Array.isArray(v)) {
      const o = v;
      const part = o.email ?? o.name ?? [o.first_name, o.last_name].filter(Boolean).join(" ");
      return part || "—";
    }
    return String(v);
  };

  const getStatusDisplayLabel = (v) => {
    if (v == null || v === "") return v;
    const str = typeof v === "object" && v !== null && !Array.isArray(v) ? (v?.name ?? v?.title ?? String(v)) : String(v);
    const lower = str.toLowerCase().trim();
    if (lower === "complied" || lower === "complied before due date" || lower === "complied after due date") return "Completed";
    if (lower === "not complied") return "Inactive";
    if (lower === "not applicable") return "Archived";
    if (lower === "delayed complied" || lower === "delaye complied") return "Draft";
    if (lower === "overdue" || lower === "over due") return "Over Due";
    if (lower === "not yet due") return "Not Yet Due";
    return str;
  };

  /**
   * List API sends boolean `approval` / `approval_status` when set.
   * `approval: null` means “not set” — do not infer “Rejected” from `amendments` or array `status_management`.
   * (Using `a ?? b` was wrong: null ?? undefined collapses and triggered the legacy amendments heuristic.)
   */
  const getInstanceApprovalLabel = (row) => {
    const a = row?.approval;
    const b = row?.approval_status;
    const raw =
      a !== undefined && a !== null ? a : b !== undefined && b !== null ? b : undefined;

    if (raw === true || raw === false) return raw ? "Approved" : "Rejected";
    if (typeof raw === "number") {
      if (raw === 1) return "Approved";
      if (raw === 0) return "Rejected";
      return "—";
    }
    if (typeof raw === "string") {
      const lower = raw.toLowerCase().trim();
      if (lower === "") return "—";
      if (lower === "true" || lower === "1" || lower === "yes" || lower === "approved") return "Approved";
      if (lower === "false" || lower === "0" || lower === "no" || lower === "rejected") return "Rejected";
      return "—";
    }

    if (a === null || b === null) return "—";

    const statusMgmt = row?.status_management;
    const status1 =
      statusMgmt && typeof statusMgmt === "object" && !Array.isArray(statusMgmt) ? statusMgmt["1"] : undefined;
    const amendments = row?.amendments;
    if (status1 === null || status1 === undefined) return "—";
    if (amendments === null || amendments === undefined) return "—";
    return amendments ? "Approved" : "Rejected";
  };

  const columns = [
    {
      title: "Report No",
      dataIndex: "report_number",
      key: "report_number",
      sorter: true,
      render: (v) =>
        typeof v === "object" && v !== null && !Array.isArray(v)
          ? emptyFallback(v?.name ?? v?.title ?? (v != null ? String(v) : ""))
          : emptyFallback(v),
    },
    {
      title: "Due date",
      dataIndex: "due_date",
      key: "due_date",
      sorter: true,
      render: (v) =>
        typeof v === "object" && v !== null && !Array.isArray(v)
          ? emptyFallback(v?.name ?? v?.title ?? (v != null ? String(v) : ""))
          : emptyFallback(v),
    },
    {
      title: "Submitted on",
      dataIndex: "submitted_on",
      key: "submitted_on",
      sorter: true,
      render: (v) =>
        typeof v === "object" && v !== null && !Array.isArray(v)
          ? emptyFallback(v?.name ?? v?.title ?? (v != null ? String(v) : ""))
          : emptyFallback(v),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      sorter: true,
      render: (v) => {
        const str = typeof v === "object" && v !== null && !Array.isArray(v) ? (v?.name ?? v?.title ?? (v != null ? String(v) : "")) : v;
        return emptyFallback(getStatusDisplayLabel(str) ?? str);
      },
    },
    {
      title: "Approval Status",
      dataIndex: "approval",
      key: "approval_status",
      sorter: true,
      render: (_, row) => {
        const label = getInstanceApprovalLabel(row);
        return label || "—";
      },
    },
    {
      title: "Owner",
      key: "owner",
      dataIndex: "obligation_owner",
      sorter: true,
      render: (v, row) => getEmail(v ?? row?.obligation_owner ?? row?.owner ?? row?.users?.owner),
    },
    {
      title: "Obligation Approver",
      dataIndex: "obligation_approver",
      key: "obligation_approver",
      render: (v, row) => getEmail(v ?? row?.obligation_approver ?? row?.users?.esc1 ?? row?.escalator1),
    },
    readOnly
    ? {
        title: "View",
        key: "view",
        width: 80,
            render: (_, row) => (
          <Tooltip placement="topLeft" title="View">
            <span
              style={{ color: "#1890ff", fontSize: 14, cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedRecord(row);
                if (onDetailOpen) onDetailOpen();
              }}
            >
              <EyeOutlined />
            </span>
          </Tooltip>
        ),
      }
    : {
        title: "Edit",
        key: "edit",
        width: 80,
        render: (_, row) => {
            const statusMgmt = row?.status_management;
            const status1 = statusMgmt && typeof statusMgmt === "object" ? statusMgmt["1"] : undefined;
            const hasEventStatus = row?.hasOwnProperty?.("event_status");
            const eventStatus = row?.event_status;

            const canEdit =
              hasEventStatus
                ? eventStatus === null && (status1 === null || status1 === undefined)
                : status1 === null || status1 === undefined;

            if (!canEdit) return "";

            return (
              <Tooltip placement="topLeft" title="Edit Due Date">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentData(row);
                    setNewDueDate(parseDate(row?.due_date));
                    setModalVisible(true);
                  }}
                  style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
                >
                  <EditOutlined style={{ color: "#52c41a", fontSize: 14 }} />
                </button>
              </Tooltip>
            );
          },
      },
  ];

  // If a record is selected (readOnly mode), show ObligationDetails
  if (selectedRecord) {
    const sid = selectedRecord.id ?? selectedRecord.task_id;
    const rn = selectedRecord.report_number;
    const instanceTypes = isTimeBased ? "Time Based" : "Event Based";
    return (
      <ObligationDetails
        taskId={sid}
        reportNumber={rn}
        types={instanceTypes}
        instanceRow={selectedRecord}
        setshow={(val) => {
          if (!val) {
            setSelectedRecord(null);
            // Returning from details should reload list instances.
            setRefreshKey((k) => k + 1);
            if (onDetailClose) onDetailClose();
          }
        }}
      />
    );
  }

  return (
    <div style={{ background: "#fff", padding: 0 }}>
      {!companyId ? (
        <p>Select company from header</p>
      ) : !teamId ? (
        <p>Select team from header</p>
      ) : (
        <div style={{ marginTop: 16 }}>
          <Table
            className="border"
            scroll={{ x: "max-content" }}
            columns={columns}
            dataSource={tableData ?? []}
            rowKey={(r) => r._rowKey}
            loading={loading}
            onRow={readOnly
              ? (row) => ({
                  style: { cursor: "pointer" },
                  onClick: () => {
                    setSelectedRecord(row);
                    if (onDetailOpen) onDetailOpen();
                  },
                })
              : undefined}
            pagination={{
              current: currentPage,
              pageSize,
              total: totalRecords,
              showSizeChanger: true,
              pageSizeOptions: ["10", "20", "50"],
              showTotal: (total, range) => `Showing: ${range[0]}-${range[1]}/${total}`,
              onChange: (page, size) => {
                setCurrentPage(page);
                setPageSize(size || DEFAULT_PAGE_SIZE);
              },
            }}
            locale={{ emptyText: "No data" }}
          />
          {!readOnly && (
          <Modal
            title={
              <span>
                Change Due Date{" "}
                <Tooltip title="A due date update will apply universally throughout the application" placement="top">
                  <BulbOutlined style={{ color: "#faad14", cursor: "help" }} />
                </Tooltip>
              </span>
            }
            visible={modalVisible}
            onCancel={() => {
              setModalVisible(false);
              setCurrentData(null);
              setNewDueDate(null);
            }}
            footer={[
              <Button
                key="submit"
                type="primary"
                loading={submitLoading}
                onClick={async () => {
                  if (!newDueDate || !currentData) {
                    message.warning("Please select a new due date.");
                    return;
                  }
                  const rn = currentData.report_number;
                  const reportNumberStr =
                    typeof rn === "object" && rn !== null
                      ? rn?.name ?? rn?.id ?? rn?.title ?? rn?.value ?? (rn != null ? String(rn) : "")
                      : rn != null && rn !== ""
                      ? String(rn)
                      : "";
                  const oldDate = parseDate(currentData.due_date);
                  const oldDueDateStr = oldDate ? oldDate.format("DD-MM-YYYY") : (currentData.due_date != null ? String(currentData.due_date) : "");
                  const newDueDateStr = newDueDate.format("DD-MM-YYYY");
                  const taskId = currentData.id ?? currentData.task_id ?? currentData.tm_task_id ?? currentData.instance_id;
                  const contractId = contractIdProp ?? currentData.contract_id ?? currentData.contract ?? (typeof currentData.contract === "object" && currentData.contract != null ? currentData.contract.id : null);
                  const missing = [];
                  if (contractId == null || contractId === "") missing.push("contract_id");
                  if (taskId == null || taskId === "") missing.push("task_id");
                  if (!reportNumberStr) missing.push("report_number");
                  if (missing.length) {
                    message.error(`Missing: ${missing.join(", ")}. Cannot update.`);
                    return;
                  }
                  setSubmitLoading(true);
                  let res;
                  try {
                    res = await changeDueDateFunc({
                      contract_id: parseInt(contractId, 10),
                      company: parseInt(companyId, 10),
                      team: parseInt(teamId, 10),
                      types: isTimeBased ? "Time Based" : "Event Based",
                      task_id: parseInt(taskId, 10),
                      report_number: reportNumberStr,
                      old_due_date: oldDueDateStr,
                      new_due_date: newDueDateStr,
                    });
                  } catch {
                    res = null;
                  }
                  setSubmitLoading(false);
                  if (res && res.data && res.data.statuscode === 200) {
                    message.success("Due date updated successfully.");
                    setModalVisible(false);
                    setCurrentData(null);
                    setNewDueDate(null);
                    setRefreshKey((k) => k + 1);
                  } else {
                    message.error(res?.data?.message ?? "Failed to update due date.");
                  }
                }}
              >
                Submit
              </Button>,
            ]}
          >
            {currentData && (
              <div>
                <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <label style={{ margin: 0 }}>
                    <span style={{ color: "#ff4d4f" }}>*</span> New Due Date
                  </label>
                  <span style={{ fontSize: 13, color: "rgba(0,0,0,0.65)" }}>
                    Current: {parseDate(currentData?.due_date)?.format("DD-MM-YYYY") ?? (currentData?.due_date != null ? String(currentData.due_date) : "—")}
                  </span>
                </div>
                <DatePicker
                  format="DD-MM-YYYY"
                  value={newDueDate}
                  onChange={setNewDueDate}
                  style={{ width: "100%" }}
                />
              </div>
              </div>
            )}
          </Modal>
          )}
        </div>
      )}
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
});

export default connect(mapStateToProps)(DueDateInstanceView);
