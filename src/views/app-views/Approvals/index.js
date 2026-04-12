import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Table,
  Button,
  Input,
  Select,
  Tag,
  message,
  Spin,
  Popover,
  Tooltip,
  Tabs,
  Card,
} from "antd";
import {
  CheckCircleOutlined,
  DownloadOutlined,
  FileOutlined,
  SearchOutlined,
  CaretRightOutlined,
} from "@ant-design/icons";
import { connect } from "react-redux";
import {
  listApprovalTaskFunc,
  approvalMultiInstanceFunc,
  getDownloadUrlFunc,
} from "../../../apis/dashboard/operations";
import { BACKEND_URL_2 } from "../../../actions/types";
import ObligationDetails from "../MyObligation/ObligationDetails";

const { TabPane } = Tabs;
const { Option } = Select;

const getStatusDisplayLabel = (v) => {
  if (v == null || v === "") return v;
  const statusText =
    typeof v === "object" && !Array.isArray(v)
      ? (v?.name ?? v?.title ?? String(v))
      : String(v);
  const lower = statusText.toLowerCase().trim();
  if (lower === "complied" || lower === "complied before due date" || lower === "complied after due date") return "Completed";
  if (lower === "not complied") return "Inactive";
  if (lower === "not applicable") return "Archived";
  if (lower === "delayed complied" || lower === "delaye complied") return "Draft";
  if (lower === "overdue" || lower === "over due") return "Over Due";
  if (lower === "not yet due") return "Not Yet Due";
  return statusText;
};

const FilesPopover = ({ files }) => {
  const handleDownload = async (f) => {
    const res = await getDownloadUrlFunc({
      category: "OBLIGATION_FILES",
      file_id: f.id,
      fileName: f.original_file_name ?? f.file_name,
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
        link.download = f.original_file_name ?? f.file_name ?? "download";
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

  if (!Array.isArray(files) || files.length === 0) {
    return <span style={{ color: "rgba(0,0,0,0.45)", fontSize: 13 }}>No files</span>;
  }
  return (
    <div style={{ minWidth: 240, maxHeight: 280, overflowY: "auto" }}>
      {files.map((f, i) => (
        <div
          key={f.id ?? i}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "4px 0",
            borderBottom: i < files.length - 1 ? "1px solid #f0f0f0" : "none",
          }}
        >
          <span style={{ fontSize: 12, maxWidth: 190, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            <FileOutlined style={{ marginRight: 5, color: "#1890ff" }} />
            {f.original_file_name ?? f.file_name ?? "Unknown"}
          </span>
          <Tooltip title="Download">
            <DownloadOutlined
              style={{ color: "#1890ff", cursor: "pointer", marginLeft: 8, fontSize: 14 }}
              onClick={() => handleDownload(f)}
            />
          </Tooltip>
        </div>
      ))}
    </div>
  );
};

const emptyStr = (v) => (v != null && String(v).trim() !== "" ? v : "—");

/**
 * list-instance-for-approval often sends type as `o_type` / `o_types` instead of `types`.
 * Use the same value for detail/save payloads so Event Based rows are not forced to Time Based.
 */
const getListRowTypes = (r) => {
  if (r == null || typeof r !== "object") return "Time Based";
  const candidates = [r.types, r.compliance_type, r.o_type, r.o_types, r.type];
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (c != null && String(c).trim() !== "") return String(c).trim();
  }
  return "Time Based";
};

/** Instance role from API (e.g. escalator1, ESCALATOR-1) */
const normalizeInstanceRole = (r) =>
  String(r?.role ?? "")
    .toUpperCase()
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Row is in Escalator 1 approval scope (Approvals tab queue). */
const isEscalator1ApprovalRow = (r) => {
  const roleNorm = normalizeInstanceRole(r);
  if (!roleNorm) return false;
  return roleNorm === "ESCALATOR1" || roleNorm === "ESCALATOR 1";
};

const canEsc1ApproveRowStatus = (r) => {
  const sm = r?.status_management ?? {};
  const v2 = sm["2"] != null ? String(sm["2"]).toLowerCase() : null;
  return v2 === "draft" || v2 === null || v2 === undefined || v2 === "submitted";
};

/** Esc1 assignee may select / approve this row (checkbox + actions) */
const canEsc1SelectOrApproveRow = (r) =>
  isEscalator1ApprovalRow(r) && canEsc1ApproveRowStatus(r);

/** Escalator 1 column: prefer nested approver email from API. */
const getEscalator1DisplayValue = (r) => {
  const appr = r?.approver;
  if (appr != null && typeof appr === "object" && !Array.isArray(appr)) {
    const e = appr.email != null ? String(appr.email).trim() : "";
    if (e) return e;
  }
  if (typeof appr === "string" && appr.trim()) return appr.trim();
  return r?.escalator1;
};

const toDisplayText = (v) => {
  if (v == null) return "—";
  if (typeof v === "string") return v.trim() || "—";
  if (typeof v === "object" && !Array.isArray(v)) {
    const o = v;
    const namePart = o.email ?? o.name ?? [o.first_name, o.last_name].filter(Boolean).join(" ");
    return namePart || "—";
  }
  return String(v);
};

const CellWithEllipsis = ({ children }) => {
  const content = toDisplayText(children);
  return (
    <Tooltip title={content}>
      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {content}
      </div>
    </Tooltip>
  );
};

const ApprovalsTable = ({
  loading,
  displayList,
  selectedRowKeys,
  setSelectedRowKeys,
  onOpenDetail,
  handleApproval,
  showEsc1ApprovalControls,
  canEsc1SelectOrApproveRow,
}) => {
  const columns = [
    {
      title: "Obligation",
      key: "description",
      width: 180,
      ellipsis: true,
      sorter: (a, b) => {
        const sa = emptyStr(a.o_title ?? a.obligation_title ?? a.description ?? "").toString();
        const sb = emptyStr(b.o_title ?? b.obligation_title ?? b.description ?? "").toString();
        return sa.localeCompare(sb);
      },
      sortDirections: ["ascend", "descend"],
      render: (_, r) => {
        const text = r.o_title ?? r.obligation_title ?? r.description ?? r.requirements_title;
        const str = toDisplayText(text);
        return (
          <Tooltip title={str}>
            <a
              href="#!"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onOpenDetail(r); }}
              style={{ color: "#1890ff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}
            >
              {str}
            </a>
          </Tooltip>
        );
      },
    },
    {
      title: "Report No",
      dataIndex: "report_number",
      key: "report_number",
      width: 160,
      ellipsis: true,
      sorter: (a, b) => (emptyStr(a.report_number) || "").localeCompare(emptyStr(b.report_number) || ""),
      sortDirections: ["ascend", "descend"],
      render: (v) => <CellWithEllipsis>{toDisplayText(v)}</CellWithEllipsis>,
    },
    {
      title: "Due date",
      dataIndex: "due_date",
      key: "due_date",
      width: 110,
      ellipsis: true,
      sorter: (a, b) => (emptyStr(a.due_date) || "").localeCompare(emptyStr(b.due_date) || ""),
      sortDirections: ["ascend", "descend"],
      render: (v) => (v ? String(v).slice(0, 10) : "—"),
    },
    {
      title: "Submitted on",
      dataIndex: "submitted_on",
      key: "submitted_on",
      width: 140,
      ellipsis: true,
      sorter: (a, b) => (emptyStr(a.submitted_on) || "").localeCompare(emptyStr(b.submitted_on) || ""),
      sortDirections: ["ascend", "descend"],
      render: (v) => <CellWithEllipsis>{v != null ? String(v).slice(0, 16) : "—"}</CellWithEllipsis>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      ellipsis: true,
      sorter: (a, b) => (emptyStr(a.status) || "").localeCompare(emptyStr(b.status) || ""),
      sortDirections: ["ascend", "descend"],
      render: (v) => {
        if (v == null || v === "") return "—";
        const label = getStatusDisplayLabel(v);
        return label != null && String(label).trim() !== "" ? String(label) : "—";
      },
    },
    {
      title: "Type",
      key: "type",
      width: 110,
      ellipsis: true,
      sorter: (a, b) => getListRowTypes(a).localeCompare(getListRowTypes(b)),
      sortDirections: ["ascend", "descend"],
      render: (_, r) => <CellWithEllipsis>{toDisplayText(getListRowTypes(r))}</CellWithEllipsis>,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priority",
      width: 90,
      ellipsis: true,
      sorter: (a, b) => (emptyStr(a.priority) || "").localeCompare(emptyStr(b.priority) || ""),
      sortDirections: ["ascend", "descend"],
      render: (v) => <CellWithEllipsis>{toDisplayText(v)}</CellWithEllipsis>,
    },
    {
      title: "Owner",
      dataIndex: "owner",
      key: "owner",
      width: 140,
      ellipsis: true,
      sorter: (a, b) => toDisplayText(a.owner).localeCompare(toDisplayText(b.owner)),
      sortDirections: ["ascend", "descend"],
      render: (v) => <CellWithEllipsis>{toDisplayText(v)}</CellWithEllipsis>,
    },
    {
      title: "Escalator 1",
      key: "escalator1",
      width: 140,
      ellipsis: true,
      sorter: (a, b) =>
        toDisplayText(getEscalator1DisplayValue(a)).localeCompare(toDisplayText(getEscalator1DisplayValue(b))),
      sortDirections: ["ascend", "descend"],
      render: (_, r) => <CellWithEllipsis>{getEscalator1DisplayValue(r)}</CellWithEllipsis>,
    },
    {
      title: "Files",
      key: "files",
      width: 70,
      render: (_, r) => {
        const files = Array.isArray(r.files) ? r.files : [];
        return (
          <Popover
            title={`Files (${files.length})`}
            content={<FilesPopover files={files} />}
            trigger="click"
            placement="left"
          >
            <a href="#!" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} style={{ fontSize: 12 }}>
              {files.length > 0 ? `View (${files.length})` : "View"}
            </a>
          </Popover>
        );
      },
    },
    {
      title: "Approval Status",
      key: "approval_status",
      width: 160,
      render: (_, r) => {
        const canAct = canEsc1SelectOrApproveRow(r);
        if (canAct) {
          return (
            <div onClick={(e) => e.stopPropagation()}>
              <Select
                size="small"
                placeholder="Action"
                style={{ width: 130 }}
                value={r.approval === true ? true : r.approval === false ? false : undefined}
                onChange={(val) => handleApproval([r], val)}
              >
                <Option value={true}>Approve</Option>
                <Option value={false}>Reject</Option>
              </Select>
            </div>          );
        }
        if (r.approval === true) return <Tag color="green">Approved</Tag>;
        if (r.approval === false) return <Tag color="red">Rejected</Tag>;
        return "—";
      },
    },
    {
      title: "Auditor Status",
      key: "auditor_status",
      width: 130,
      render: (_, r) => {
        if (r.audit_status === true) return <Tag color="green">Approved</Tag>;
        if (r.audit_status === false) return <Tag color="red">Rejected</Tag>;
        return "—";
      },
    },
    {
      title: "",
      key: "arrow",
      width: 48,
      render: (_, r) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Tooltip title="View details">
            <CaretRightOutlined style={{ color: "#1890ff", fontSize: 14 }} />
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <div style={{ background: "#fff", padding: 0 }}>
      <Card bordered={false} bodyStyle={{ padding: 0 }}>
        <div style={{ marginTop: 16 }}>
          <Spin spinning={loading}>
            <Table
              className="border"
              scroll={{ x: "max-content" }}
              tableLayout="fixed"
              columns={columns}
              dataSource={displayList ?? []}
              rowKey={(r) => r._rowKey}
              rowSelection={
                showEsc1ApprovalControls
                  ? {
                      selectedRowKeys,
                      onChange: (keys) => {
                        const allowed = new Set(
                          (displayList ?? []).filter(canEsc1SelectOrApproveRow).map((row) => row._rowKey)
                        );
                        setSelectedRowKeys(keys.filter((k) => allowed.has(k)));
                      },
                      getCheckboxProps: (record) => ({
                        disabled: !canEsc1SelectOrApproveRow(record),
                      }),
                    }
                  : undefined
              }
              onRow={(r) => ({
                style: { cursor: "pointer" },
                onClick: () => onOpenDetail(r),
              })}
              pagination={{
                pageSize: 20,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
                showTotal: (total, range) => `Showing: ${range[0]}-${range[1]}/${total}`,
              }}
              locale={{ emptyText: "No approval tasks found" }}
            />
          </Spin>
        </div>
      </Card>
    </div>
  );
};

const ApprovalsPage = ({ isAuthenticated, authLoading }) => {
  const isMountedRef = useRef(true);
  useEffect(() => { return () => { isMountedRef.current = false; }; }, []);

  const companyId = parseInt(localStorage.getItem("company_selected"), 10);
  const teamId = parseInt(localStorage.getItem("team_selected_id"), 10);

  const detailKeyRef = useRef(0);
  const [tabs, setTabs] = useState([
    { key: "list", label: "Tasks", closable: false, isList: true },
  ]);
  const [activeKey, setActiveKey] = useState("list");

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [rawList, setRawList] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const listInFlightKeyRef = useRef(null);

  const loadData = useCallback(async () => {
    if (!isAuthenticated || !companyId || !teamId) return;
    const flightKey = `${companyId}|${teamId}|${searchTerm.trim()}`;
    if (listInFlightKeyRef.current === flightKey) {
      return;
    }
    listInFlightKeyRef.current = flightKey;
    setLoading(true);
    try {
      const res = await listApprovalTaskFunc({
        company: companyId,
        team: teamId,
        from_id: 0,
        to_id: 20,
        query: [],
        search: searchTerm.trim() || "",
      });
      if (!isMountedRef.current) return;
      if (res?.data?.statuscode === 200) {
        setRawList(Array.isArray(res.data.data) ? res.data.data : []);
      } else {
        setRawList([]);
        if (res) message.error(res?.data?.message || "Failed to load approval tasks.");
      }
    } finally {
      if (listInFlightKeyRef.current === flightKey) {
        listInFlightKeyRef.current = null;
      }
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [isAuthenticated, companyId, teamId, searchTerm]);

  useEffect(() => {
    if (isAuthenticated) loadData();
  }, [isAuthenticated, loadData]);

  const handleApproval = async (rows, approval) => {
    if (approval !== true && approval !== false) {
      return;
    }
    const allowed = rows.filter(canEsc1SelectOrApproveRow);
    if (!allowed.length) {
      message.warning("Only Escalator 1 assignee can approve these obligations.");
      return;
    }
    setActionLoading(true);
    const data = allowed.map((r) => ({
      types: getListRowTypes(r),
      task_id: r.id ?? r.task_id,
      report_number: r.report_number,
      approval,
    }));
    const res = await approvalMultiInstanceFunc({
      company: companyId,
      team: teamId,
      data,
      is_all: false,
      query: [],
      search: "",
    });
    setActionLoading(false);
    if (!isMountedRef.current) return;
    if (res?.data?.statuscode === 200) {
      message.success(approval ? "Approved successfully." : "Rejected successfully.");
      setSelectedRowKeys([]);
      loadData();
    } else {
      message.error(res?.data?.message || "Action failed.");
    }
  };

  const handleOpenDetail = useCallback((record) => {
    detailKeyRef.current += 1;
    const key = `detail-${detailKeyRef.current}`;
    setTabs((prev) => [
      ...prev,
      { key, label: "Task", closable: true, isList: false, record },
    ]);
    setActiveKey(key);
  }, []);

  const handleCloseDetail = useCallback((detailKey) => {
    setTabs((prev) => prev.filter((t) => t.key !== detailKey));
    setActiveKey("list");
    loadData();
  }, [loadData]);

  const handleEdit = (targetKey, action) => {
    if (action === "add") return;
    if (action === "remove") {
      setTabs((prev) => prev.filter((t) => t.key !== targetKey));
      if (activeKey === targetKey) setActiveKey("list");
      loadData();
    }
  };

  const displayList = rawList.map((r, i) => ({ ...r, _rowKey: `${r.id ?? r.report_number ?? i}-${i}` }));
  const selectedRows = displayList.filter((r) => selectedRowKeys.includes(r._rowKey));
  // Show bulk approve action if queue contains any Escalator1-role rows.
  const showEsc1ApprovalControls = displayList.some(isEscalator1ApprovalRow);

  const searchPanelContent = (
    <div style={{ width: 320 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 600, color: "rgba(0,0,0,.85)" }}>Search</span>
        <Button
          type="link"
          onClick={() => { setSearchInput(""); setSearchTerm(""); setSearchPanelVisible(false); }}
          style={{ fontSize: 14, padding: 0, height: "auto" }}
        >
          Reset
        </Button>
      </div>
      <Input.Search
        placeholder="Search"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        onSearch={() => { setSearchTerm(searchInput.trim()); setSearchPanelVisible(false); }}
        enterButton
        allowClear
        style={{ marginBottom: 12 }}
      />
      <div style={{ textAlign: "right" }}>
        <Button size="small" onClick={() => setSearchPanelVisible(false)}>Cancel</Button>
      </div>
    </div>
  );

  if (!isAuthenticated && !authLoading) return null;

  return (
    <div className="approvals-tabs">
      <style>{`.approvals-tabs .ant-tabs-nav-add { display: none; }`}</style>
      <div style={{ padding: "24px", backgroundColor: "#fff" }}>
        <Tabs
          type="editable-card"
          activeKey={activeKey}
          onChange={setActiveKey}
          onEdit={handleEdit}
          style={{ marginBottom: 0 }}
          tabBarStyle={{ marginBottom: 0 }}
          tabBarExtraContent={
            activeKey === "list" ? (
              <span style={{ marginTop: -4, display: "inline-block" }}>
                <Popover
                  content={searchPanelContent}
                  title={null}
                  trigger="click"
                  visible={searchPanelVisible}
                  onVisibleChange={setSearchPanelVisible}
                  placement="bottomRight"
                >
                  <Button type="primary" icon={<SearchOutlined />} size="small">
                    Search
                  </Button>
                </Popover>
                {showEsc1ApprovalControls && (
                  <Tooltip title="Bulk approve only. To reject, use the Action dropdown on each row.">
                    <Button
                      type={selectedRowKeys.length ? "primary" : "default"}
                      icon={<CheckCircleOutlined />}
                      style={{ marginLeft: 8 }}
                      disabled={!selectedRows.some(canEsc1SelectOrApproveRow)}
                      loading={actionLoading}
                      onClick={() => handleApproval(selectedRows, true)}
                      size="small"
                    >
                      Approve
                    </Button>
                  </Tooltip>
                )}
              </span>
            ) : null
          }
        >
          {tabs.map((tab) => (
            <TabPane key={tab.key} tab={tab.label} closable={tab.closable}>
              {tab.isList ? (
                <ApprovalsTable
                  loading={loading}
                  displayList={displayList}
                  selectedRowKeys={selectedRowKeys}
                  setSelectedRowKeys={setSelectedRowKeys}
                  onOpenDetail={handleOpenDetail}
                  handleApproval={handleApproval}
                  showEsc1ApprovalControls={showEsc1ApprovalControls}
                  canEsc1SelectOrApproveRow={canEsc1SelectOrApproveRow}
                />
              ) : (
                <ObligationDetails
                  taskId={tab.record?.id ?? tab.record?.task_id}
                  reportNumber={tab.record?.report_number}
                  types={getListRowTypes(tab.record)}
                  instanceRow={tab.record}
                  roleContext="escalator1"
                  setshow={(val) => {
                    if (!val) handleCloseDetail(tab.key);
                  }}
                />
              )}
            </TabPane>
          ))}
        </Tabs>
      </div>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
});

export default connect(mapStateToProps)(ApprovalsPage);
