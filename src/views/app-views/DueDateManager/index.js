import React, { useEffect, useRef, useState } from "react";
import { Card, Table, message, Modal, Button, DatePicker, Input } from "antd";
import { EyeOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { connect } from "react-redux";
import { useParams } from "react-router-dom";
import moment from "moment";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import { listContractByUserFunc, triggerEventInstanceFunc } from "../../../apis/dashboard/operations";

const DEFAULT_PAGE_SIZE = 20;
const { TextArea } = Input;

const DUE_DATE_MODES = [
  { slug: "time-based", label: "Time Based", types: "TimeBased" },
  { slug: "event-based", label: "Event Based", types: "EventBased" },
];

const DueDateManager = ({ isAuthenticated, authLoading, onOpenInstance, searchTerm: searchTermProp }) => {
  const { type } = useParams();
  const normalizedType = type ? String(type).toLowerCase() : "";
  const mode = DUE_DATE_MODES.find((m) => m.slug === normalizedType);
  const isValidType = !!mode && mode.types;
  const apiTypes = mode?.types;

  const isMountedRef = useRef(true);
  const [loading, setLoading] = useState(false);
  const [dataList, setDataList] = useState([]);
  const searchTerm = searchTermProp ?? "";
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalRecords, setTotalRecords] = useState(0);
  const [triggerModalVisible, setTriggerModalVisible] = useState(false);
  const [triggerRecord, setTriggerRecord] = useState(null);
  const [triggerEventDate, setTriggerEventDate] = useState(null);
  const [triggerRemarks, setTriggerRemarks] = useState("");
  const [triggerLoading, setTriggerLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const companyId = localStorage.getItem("company_selected");
  const teamId = localStorage.getItem("team_selected_id");

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !apiTypes || !companyId || !teamId) {
      setDataList([]);
      setTotalRecords(0);
      return;
    }
    const from_id = (currentPage - 1) * pageSize;
    const to_id = currentPage * pageSize;
    setLoading(true);
    listContractByUserFunc({
      company: parseInt(companyId, 10),
      team: parseInt(teamId, 10),
      from_id,
      to_id,
      types: apiTypes,
      ...(searchTerm.trim() && { search: searchTerm.trim() }),
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        setLoading(false);
        const payload = res?.data;
        if (payload?.statuscode === 200) {
          const raw = Array.isArray(payload?.data) ? payload.data : [];
          const seen = new Set();
          const list = raw.filter((row) => {
            const key = row.report_number ?? row.team_obligation_id ?? row.tm_obligation_id ?? row.id ?? JSON.stringify(row);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          setDataList(list);
          const total = payload.total ?? payload.records ?? list.length;
          setTotalRecords(Number(total));
        } else {
          setDataList([]);
          setTotalRecords(0);
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setLoading(false);
        setDataList([]);
        setTotalRecords(0);
        message.error("Failed to load data.");
      });
  }, [isAuthenticated, companyId, teamId, apiTypes, searchTerm, currentPage, pageSize, refreshKey]);

  useEffect(() => {
    setCurrentPage(1);
  }, [companyId, teamId, apiTypes, searchTerm]);

  if (!isAuthenticated && !authLoading) {
    return null;
  }

  const emptyFallback = (val) =>
    val != null && String(val).trim() !== "" ? val : "—";
  const getObligationTitle = (row) => {
    if (!row) return "";
    const t = row.o_title ?? "";
    return typeof t === "string" ? t.trim() : "";
  };
  const getStatusDisplayLabel = (v) => {
    if (v == null || v === "") return v;
    const lower = String(v).toLowerCase().trim();
    if (lower === "complied" || lower === "complied before due date" || lower === "complied after due date") return "Completed";
    if (lower === "not complied") return "Inactive";
    if (lower === "not applicable") return "Archived";
    if (lower === "delayed complied" || lower === "delaye complied") return "Draft";
    if (lower === "overdue" || lower === "over due") return "Over Due";
    if (lower === "not yet due") return "Not Yet Due";
    return v;
  };
  const getContractName = (row) =>
    emptyFallback(row?.contract_name ?? row?.contract_title ?? row?.c_title ?? row?.contract_id);
  const getObligationName = (row) =>
    emptyFallback(row?.obligation_title ?? row?.o_title ?? row?.obligation_name ?? row?.obligation);
  const isOwnerRole = (row) =>
    String(row?.role ?? "").toLowerCase().trim() === "owner";
  const columns = [
    {
      title: "Obligation",
      key: "obligation",
      render: (_, row) => getObligationName(row),
    },
    {
      title: "Contract",
      key: "contract",
      render: (_, row) => getContractName(row),
    },
    {
      title: "Clause name",
      dataIndex: "clause_name",
      key: "clause_name",
      render: (v) => emptyFallback(v),
    },
    {
      title: "Contract Type",
      dataIndex: "contract_type",
      key: "contract_type",
      render: (v) => emptyFallback(v),
    },
    {
      title: "Counterparty Name",
      dataIndex: "counterparty_name",
      key: "counterparty_name",
      render: (v) => emptyFallback(v),
    },
    {
      title: "Performance Type",
      dataIndex: "performance_type",
      key: "performance_type",
      render: (v) => emptyFallback(v),
    },
    {
      title: "Category",
      dataIndex: "o_category",
      key: "o_category",
      render: (v) => emptyFallback(v),
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priority",
      render: (v) => emptyFallback(v),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (v) => emptyFallback(getStatusDisplayLabel(v)),
    },
    {
      title: "Responsibility",
      dataIndex: "responsibility",
      key: "responsibility",
      render: (v) => emptyFallback(v),
    },
    {
      title: "Owner",
      key: "owner",
      render: (_, row) => emptyFallback(row?.users?.owner?.email),
    },
    {
      title: "Escalator 1",
      key: "escalator1",
      render: (_, row) => emptyFallback(row?.users?.esc1?.email),
    },
    {
      title: "Escalator 2",
      key: "escalator2",
      render: (_, row) => emptyFallback(row?.users?.esc2?.email),
    },
    {
      title: "Escalator 3",
      key: "escalator3",
      render: (_, row) => emptyFallback(row?.users?.esc3?.email),
    },
    {
      title: "View",
      key: "view",
      width: 80,
      fixed: "right",
      render: (_, row) => {
        const teamObligationId =
          row.team_obligation_id ?? row.tm_obligation_id ?? row.id;
        const contractId = row.contract_id ?? row.contract ?? (typeof row.contract === "object" && row.contract != null ? row.contract.id : null);
        if (teamObligationId == null) return "—";
        if (onOpenInstance) {
          const obligationTitle = getObligationTitle(row);
          return (
            <button
              type="button"
              onClick={() => onOpenInstance(normalizedType, teamObligationId, contractId, obligationTitle)}
              aria-label="View instances"
              style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
            >
              <EyeOutlined style={{ color: "#1890ff", fontSize: 14 }} />
            </button>
          );
        }
        const url = `${window.location.origin}${APP_PREFIX_PATH}/due-date-manager/instances/${normalizedType}/${teamObligationId}`;
        return (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View instances"
          >
            <EyeOutlined style={{ color: "#1890ff", fontSize: 14 }} />
          </a>
        );
      },
    },
  ];
  if (normalizedType === "event-based") {
    columns.push({
      title: "Trigger",
      key: "trigger",
      width: 90,
      fixed: "right",
      render: (_, row) => {
        const isAllowed = isOwnerRole(row);
        return (
          <button
            type="button"
            onClick={(e) => {
              if (!isAllowed) return;
              e.preventDefault();
              e.stopPropagation();
              setTriggerRecord(row);
              setTriggerEventDate(row?.submitted_on ? moment(row.submitted_on) : null);
              setTriggerRemarks(row?.trigger_remarks ?? row?.remarks ?? "");
              setTriggerModalVisible(true);
            }}
            disabled={!isAllowed}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              cursor: isAllowed ? "pointer" : "not-allowed",
              opacity: isAllowed ? 1 : 0.45,
            }}
            aria-label="Trigger event"
          >
            <PlayCircleOutlined style={{ color: "#52c41a", fontSize: 16 }} />
          </button>
        );
      },
    });
  }

  return (
    <div style={{ background: "#fff", padding: 0 }}>
      <Card bordered={false} bodyStyle={{ padding: 0 }}>
        {isValidType ? (
          <>
            <div style={{ marginTop: 16 }}>
            <Table
              className="border"
              scroll={{ x: "max-content" }}
              columns={columns}
              dataSource={dataList ?? []}
              rowKey={(r) =>
                r.report_number ?? r.team_obligation_id ?? r.tm_obligation_id ?? r.id ?? JSON.stringify(r)
              }
              onRow={(row) => ({
                onClick: () => {
                  const teamObligationId = row.team_obligation_id ?? row.tm_obligation_id ?? row.id;
                  const contractId = row.contract_id ?? row.contract ?? (typeof row.contract === "object" && row.contract != null ? row.contract.id : null);
                  if (teamObligationId != null && onOpenInstance) {
                    const obligationTitle = getObligationTitle(row);
                    onOpenInstance(normalizedType, teamObligationId, contractId, obligationTitle);
                  }
                },
                style: { cursor: onOpenInstance ? "pointer" : "default" },
              })}
              loading={loading}
              pagination={{
                current: currentPage,
                pageSize,
                total: totalRecords,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
                showTotal: (total, range) =>
                  `Showing: ${range[0]}-${range[1]}/${total}`,
                onChange: (page, size) => {
                  setCurrentPage(page);
                  setPageSize(size || DEFAULT_PAGE_SIZE);
                },
              }}
              locale={{
                emptyText: !companyId
                  ? "Select company from header"
                  : !teamId
                  ? "Select team from header"
                  : "No data",
              }}
            />
            {normalizedType === "event-based" && (
              <Modal
                title="Trigger Event"
                visible={triggerModalVisible}
                onCancel={() => {
                  setTriggerModalVisible(false);
                  setTriggerRecord(null);
                  setTriggerEventDate(null);
                  setTriggerRemarks("");
                }}
                footer={[
                  <Button
                    key="submit-trigger"
                    type="primary"
                    loading={triggerLoading}
                    onClick={async () => {
                      if (!triggerRecord) return;
                      if (!isOwnerRole(triggerRecord)) {
                        message.error("Only owner can trigger this event.");
                        return;
                      }
                      if (!triggerRemarks || !triggerEventDate) {
                        message.error("Please provide Trigger Date and Remark.");
                        return;
                      }
                      const sid = triggerRecord.id ?? triggerRecord.task_id;
                      const rn = triggerRecord.report_number;
                      if (!sid || !rn) {
                        message.error("Missing task id or report number.");
                        return;
                      }
                      const dateStr = triggerEventDate
                        ? triggerEventDate.clone().startOf("day").format("DD-MM-YYYY HH:mm:ss")
                        : null;
                      const data = {
                        id: sid,
                        report_number: rn,
                        trigger_date: dateStr,
                        remarks: triggerRemarks,
                      };
                      setTriggerLoading(true);
                      const res = await triggerEventInstanceFunc({
                        company: parseInt(companyId, 10),
                        team: parseInt(teamId, 10),
                        data: [data],
                        team_obligation_id:
                          triggerRecord?.team_obligation_id ??
                          triggerRecord?.tm_obligation_id ??
                          null,
                      });
                      setTriggerLoading(false);
                      if (res?.data?.statuscode === 200) {
                        message.success(res?.data?.message ?? "Trigger submitted successfully.");
                        setTriggerModalVisible(false);
                        setTriggerRecord(null);
                        setTriggerEventDate(null);
                        setTriggerRemarks("");
                        setRefreshKey((k) => k + 1);
                      } else {
                        message.error(res?.data?.message ?? "Failed to trigger event.");
                      }
                    }}
                  >
                    Submit
                  </Button>,
                ]}
              >
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", marginBottom: 6 }}>
                    Trigger Date <span style={{ color: "#ff4d4f" }}>*</span>
                  </label>
                  <DatePicker
                    format="DD-MM-YYYY"
                    value={triggerEventDate}
                    onChange={(val) => setTriggerEventDate(val)}
                    style={{ width: "100%" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 6 }}>
                    Remark <span style={{ color: "#ff4d4f" }}>*</span>
                  </label>
                  <TextArea
                    rows={4}
                    value={triggerRemarks}
                    onChange={(e) => setTriggerRemarks(e.target.value)}
                    placeholder="Enter remark"
                  />
                </div>
              </Modal>
            )}
            </div>
          </>
        ) : (
          <p>
            Select an option from the sidebar (Time Based or Event Based).
          </p>
        )}
      </Card>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
});

export default connect(mapStateToProps)(DueDateManager);
