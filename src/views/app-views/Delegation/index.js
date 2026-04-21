import React, { useEffect, useRef, useState } from "react";
import { Card, Table, message, Input, Button, Popover, Modal, Form, Select, DatePicker } from "antd";
import { SearchOutlined, ExclamationCircleOutlined } from "@ant-design/icons";
import { connect } from "react-redux";
import { checkUserByEmail } from "../../../apis/login/user";
import { RESET_ERROR_USER } from "../../../actions/types";
import { useParams } from "react-router-dom";
import { listContractByUserFunc, delegateTeamUserFunc } from "../../../apis/dashboard/operations";
import { normalizeRoleString } from "../../../utils/roleUtils";


const DEFAULT_PAGE_SIZE = 20;

const DELEGATION_MODES = [
  { slug: "time-based", label: "Time Based", types: "TimeBased" },
  { slug: "event-based", label: "Event Based", types: "EventBased" },
];

const USER_TYPE_OPERATIONS = {
  owner: { update: "UPDATE_OWNER", delegate: "OWNER_DELEGATE" },
  escalator: { update: "UPDATE_ESCALATOR1", delegate: "ESCALATOR1_DELEGATE" },
};

const Delegation = ({
  isAuthenticated,
  authLoading,
  checkUserByEmail: checkUserByEmailDispatch,
  resetUserError,
  isUserError,
  emailUserId,
  userData,
}) => {
  const { type } = useParams();
  const normalizedType = type ? String(type).toLowerCase() : "";
  const mode = DELEGATION_MODES.find((m) => m.slug === normalizedType);
  const isValidType = !!mode && mode.types;
  const apiTypes = mode?.types;

  const isMountedRef = useRef(true);
  const [loading, setLoading] = useState(false);
  const [dataList, setDataList] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalRecords, setTotalRecords] = useState(0);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [excludedIds, setExcludedIds] = useState(new Set());
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("update");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [updateForm] = Form.useForm();

  const companyId = localStorage.getItem("company_selected");
  const teamId = localStorage.getItem("team_selected_id");
  const normalizedRole = normalizeRoleString(localStorage.getItem("role") || "");
  const isDelegationReadOnlyRole = normalizedRole === "CUSTOM USER";

  const userExists = !isUserError && emailUserId != null;
  const showUserNameFields = !!isUserError;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (updateModalVisible) {
      updateForm.resetFields();
      resetUserError();
    }
  }, [updateModalVisible, updateForm, resetUserError]);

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

  const getRowKey = (r) => r.team_obligation_id ?? r.tm_obligation_id ?? r.report_number ?? r.id ?? JSON.stringify(r);

  useEffect(() => {
    if (!isDelegationReadOnlyRole) return;
    setIsAllSelected(false);
    setExcludedIds(new Set());
    setSelectedRowKeys([]);
  }, [isDelegationReadOnlyRole]);

  useEffect(() => {
    setSelectedRowKeys((prev) =>
      prev.filter((key) => dataList.some((r) => getRowKey(r) === key))
    );
    if (dataList.length === 0) {
      setIsAllSelected(false);
      setExcludedIds(new Set());
    } else {
      setIsAllSelected(false);
      setExcludedIds(new Set());
    }
  }, [dataList]);
  const currentPageIds = dataList.map(getRowKey);
  const displaySelectedKeys = isAllSelected
    ? currentPageIds.filter((id) => !excludedIds.has(id))
    : selectedRowKeys;

  const handleSelectionChange = (keys, selectedRows) => {
    if (isAllSelected) {
      const uncheckedOnPage = currentPageIds.filter((id) => !keys.includes(id));
      const recheckedOnPage = keys.filter((id) => excludedIds.has(id));
      if (keys.length === 0) {
        setIsAllSelected(false);
        setSelectedRowKeys([]);
        setExcludedIds(new Set());
      } else {
        setExcludedIds((prev) => {
          const next = new Set(prev);
          uncheckedOnPage.forEach((id) => next.add(id));
          recheckedOnPage.forEach((id) => next.delete(id));
          return next;
        });
      }
    } else {
      if (keys.length === currentPageIds.length && currentPageIds.length > 0) {
        setIsAllSelected(true);
        setExcludedIds(new Set());
      } else {
        setSelectedRowKeys(keys);
      }
    }
  };

  const hasSelection = isAllSelected || selectedRowKeys.length > 0;

  const getSelectedTeamObligationIds = () => {
    if (isAllSelected) {
      return dataList
        .filter((r) => !excludedIds.has(getRowKey(r)))
        .map((r) => r.team_obligation_id ?? r.tm_obligation_id ?? r.id)
        .filter((id) => id != null);
    }
    return selectedRowKeys
      .map((key) => {
        const row = dataList.find((r) => getRowKey(r) === key);
        return row?.team_obligation_id ?? row?.tm_obligation_id ?? row?.id;
      })
      .filter((id) => id != null);
  };

  if (!isAuthenticated && !authLoading) {
    return null;
  }

  const emptyFallback = (val) =>
    val != null && String(val).trim() !== "" ? val : "—";

  const searchPanelContent = (
    <div style={{ width: 360 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 600, color: "rgba(0,0,0,.85)" }}>Search</span>
        <Button type="link" onClick={() => { setSearchInput(""); setSearchTerm(""); setSearchPanelVisible(false); }} style={{ fontSize: 14, padding: 0, height: "auto" }}>Reset</Button>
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
        <Button type="button" onClick={(e) => { e.stopPropagation(); setSearchPanelVisible(false); }}>Cancel</Button>
      </div>
    </div>
  );

  const getContractName = (row) =>
    emptyFallback(row?.contract_name ?? row?.contract_title ?? row?.c_title ?? row?.contract_id);
  const getObligationName = (row) =>
    emptyFallback(row?.obligation_title ?? row?.o_title ?? row?.obligation_name ?? row?.obligation);
  const columns = [
    { title: "Obligation", key: "obligation", render: (_, row) => getObligationName(row) },
    { title: "Contract", key: "contract", render: (_, row) => getContractName(row) },
    { title: "Clause name", dataIndex: "clause_name", key: "clause_name", render: (v) => emptyFallback(v) },
    { title: "Contract Type", dataIndex: "contract_type", key: "contract_type", render: (v) => emptyFallback(v) },
    { title: "Counterparty Name", dataIndex: "counterparty_name", key: "counterparty_name", render: (v) => emptyFallback(v) },
    { title: "Performance Type", dataIndex: "performance_type", key: "performance_type", render: (v) => emptyFallback(v) },
    { title: "Category", dataIndex: "o_category", key: "o_category", render: (v) => emptyFallback(v) },
    { title: "Priority", dataIndex: "priority", key: "priority", render: (v) => emptyFallback(v) },
    { title: "Status", dataIndex: "status", key: "status", render: (v) => emptyFallback(v) },
    { title: "Responsibility", dataIndex: "responsibility", key: "responsibility", render: (v) => emptyFallback(v) },
    { title: "Owner", key: "owner", render: (_, row) => emptyFallback(row?.users?.owner?.email) },
    { title: "Escalator 1", key: "escalator1", render: (_, row) => emptyFallback(row?.users?.esc1?.email) },
    { title: "Escalator 2", key: "escalator2", render: (_, row) => emptyFallback(row?.users?.esc2?.email) },
    { title: "Escalator 3", key: "escalator3", render: (_, row) => emptyFallback(row?.users?.esc3?.email) },
  ];

  return (
    <div style={{ padding: "24px", backgroundColor: "#fff" }}>
      {isValidType ? (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <Popover
              content={searchPanelContent}
              title={null}
              trigger="click"
              visible={searchPanelVisible}
              onVisibleChange={setSearchPanelVisible}
              placement="bottomLeft"
            >
              <Button type="primary" icon={<SearchOutlined />}>
                Search
              </Button>
            </Popover>
            <div style={{ display: "flex", gap: 8 }}>
              <Button
                type="primary"
                disabled={!hasSelection}
                onClick={() => { setModalMode("update"); setUpdateModalVisible(true); }}
              >
                Update
              </Button>
              <Button
                type="primary"
                disabled={!hasSelection}
                onClick={() => { setModalMode("delegate"); setUpdateModalVisible(true); }}
              >
                Delegate
              </Button>
            </div>
          </div>
          <Card bordered={false} bodyStyle={{ padding: 0 }}>
            <div style={{ marginTop: 8 }}>
              <Table
                className="border"
                scroll={{ x: "max-content" }}
                columns={columns}
                dataSource={dataList ?? []}
                rowKey={getRowKey}
                rowSelection={
                  isDelegationReadOnlyRole
                    ? undefined
                    : {
                        selectedRowKeys: displaySelectedKeys,
                        onChange: handleSelectionChange,
                      }
                }
                loading={loading}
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
                locale={{
                  emptyText: !companyId
                    ? "Select company from header"
                    : !teamId
                    ? "Select team from header"
                    : "No data",
                }}
              />
            </div>
          </Card>
          <Modal
            title="Update User"
            visible={updateModalVisible}
            width={600}
            onCancel={() => {
              setUpdateModalVisible(false);
              updateForm.resetFields();
              resetUserError();
            }}
            footer={[
              <Button key="submit" type="primary" loading={submitLoading} onClick={() => updateForm.submit()}>
                Submit
              </Button>,
            ]}
          >
            <Form
              form={updateForm}
              layout="vertical"
              onFinish={async (values) => {
                const ids = getSelectedTeamObligationIds();
                if (!ids.length) {
                  message.warning("No obligations selected.");
                  return;
                }
                if (showUserNameFields && (!values.first_name?.trim() || !values.last_name?.trim())) {
                  message.warning("Please enter first name and last name when user is not found.");
                  return;
                }
                if (!userExists && !showUserNameFields) {
                  message.warning("Please enter email and wait for validation (user must exist or fill name).");
                  return;
                }
                const userType = values.user_type;
                const ops = USER_TYPE_OPERATIONS[userType];
                if (!ops) {
                  message.warning("Please select user type.");
                  return;
                }
                const operation = modalMode === "update" ? ops.update : ops.delegate;
                const startDate = values.start_date ? values.start_date.format("DD-MM-YYYY") : "";
                const endDate = values.end_date ? values.end_date.format("DD-MM-YYYY") : "";
                const firstName = userExists && userData ? (userData.first_name ?? "") : (values.first_name?.trim() || "");
                const lastName = userExists && userData ? (userData.last_name ?? "") : (values.last_name?.trim() || "");
                setSubmitLoading(true);
                const res = await delegateTeamUserFunc({
                  company: parseInt(companyId, 10),
                  team: parseInt(teamId, 10),
                  team_obligation: ids.map((id) => ({ id })),
                  is_all: isAllSelected,
                  ...(isAllSelected && excludedIds.size > 0 && { ids: Array.from(excludedIds) }),
                  user: userExists ? emailUserId : null,
                  first_name: firstName,
                  last_name: lastName,
                  email: values.email?.trim() || "",
                  start_date: startDate,
                  end_date: endDate,
                  operation,
                });
                setSubmitLoading(false);
                if (res && res.data && res.data.statuscode === 200) {
                  message.success(res.data.message || "Success.");
                  setUpdateModalVisible(false);
                  updateForm.resetFields();
                  resetUserError();
                  setIsAllSelected(false);
                  setExcludedIds(new Set());
                  setSelectedRowKeys([]);
                  setRefreshKey((k) => k + 1);
                } else {
                  message.error(res?.data?.message ?? "Failed.");
                }
              }}
            >
              <Form.Item name="user_type" label="Select User Type" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select User Type" allowClear>
                  <Select.Option value="owner">Owner</Select.Option>
                  <Select.Option value="escalator">Escalator 1</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item
                name="email"
                label="Email"
                rules={[
                  { required: true, message: "Required" },
                  { type: "email", message: "Please enter a valid email" },
                ]}
              >
                <Input
                  placeholder="Email Id"
                  onChange={(e) => {
                    const v = (e.target.value || "").trim();
                    if (v && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) checkUserByEmailDispatch(v);
                  }}
                  onBlur={(e) => {
                    const v = (e.target.value || "").trim();
                    if (v && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) checkUserByEmailDispatch(v);
                  }}
                />
              </Form.Item>
              {showUserNameFields && (
                <div style={{ display: "flex", gap: 16 }}>
                  <Form.Item
                    name="first_name"
                    label="First Name"
                    rules={[{ required: true, message: "Required" }]}
                    style={{ flex: 1 }}
                  >
                    <Input placeholder="First Name" />
                  </Form.Item>
                  <Form.Item
                    name="last_name"
                    label="Last Name"
                    rules={[{ required: true, message: "Required" }]}
                    style={{ flex: 1 }}
                  >
                    <Input placeholder="Last Name" />
                  </Form.Item>
                </div>
              )}
              {userExists && userData && (
                <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: "block", marginBottom: 4, fontSize: 14, color: "rgba(0,0,0,0.65)" }}>First Name</label>
                    <div style={{ padding: "8px 11px", background: "#f5f5f5", borderRadius: 4 }}>{userData.first_name ?? "—"}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: "block", marginBottom: 4, fontSize: 14, color: "rgba(0,0,0,0.65)" }}>Last Name</label>
                    <div style={{ padding: "8px 11px", background: "#f5f5f5", borderRadius: 4 }}>{userData.last_name ?? "—"}</div>
                  </div>
                </div>
              )}
              <Form.Item name="start_date" label="Start Date" rules={[{ required: true, message: "Required" }]}>
                <DatePicker placeholder="Select date" style={{ width: "100%" }} format="DD-MM-YYYY" />
              </Form.Item>
              {modalMode === "delegate" && (
                <Form.Item name="end_date" label="To Date">
                  <DatePicker placeholder="Select date" style={{ width: "100%" }} format="DD-MM-YYYY" />
                </Form.Item>
              )}
              <div
                style={{
                  background: "#fffbe6",
                  border: "1px solid #ffe58f",
                  borderRadius: 6,
                  padding: "12px 16px",
                  marginBottom: 0,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                }}
              >
                <ExclamationCircleOutlined style={{ color: "#faad14", fontSize: 16, marginTop: 2 }} />
                <span style={{ color: "rgba(0,0,0,0.85)" }}>This will override existing delegation scheme.</span>
              </div>
            </Form>
          </Modal>
        </>
      ) : (
        <p>Select an option from the sidebar (Time Based or Event Based).</p>
      )}
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
  isUserError: state.user.isError,
  emailUserId: state.user.emailUserId,
  userData: state.user.data,
});

const mapDispatchToProps = (dispatch) => ({
  checkUserByEmail: (email) => dispatch(checkUserByEmail(email)),
  resetUserError: () => dispatch({ type: RESET_ERROR_USER }),
});

export default connect(mapStateToProps, mapDispatchToProps)(Delegation);
