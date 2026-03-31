import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Table,
  Card,
  Button,
  Row,
  Col,
  Select,
  Input,
  message,
  Popconfirm,
  Tooltip,
  Popover,
} from "antd";
import { PlusCircleOutlined, EditOutlined, DeleteOutlined, RollbackOutlined, InboxOutlined, AppstoreOutlined, SearchOutlined } from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import { connect } from "react-redux";
import { setPageHeaderOverride } from "../../../redux/actions/Theme";
import { listObligationFunc, listArchiveObligationFunc, deleteObligationFunc } from "../../../apis/dashboard/obligation";
import { listContractFunc } from "../../../apis/dashboard/contract";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import {
  resolveContractSelection,
  writeStoredContractForCompany,
} from "../../../utils/settingsPersistence";
import {
  applySettingsCompanySelection,
  getSettingsCompanySelectOptions,
} from "../../../utils/roleUtils";

const { Option } = Select;

const ObligationManagement = ({
  companyList,
  companyLoading,
  isAuthenticated,
  authLoading,
  companyRole,
  dispatch,
}) => {
  const history = useHistory();
  const DEFAULT_PAGE_SIZE = 20;
  const [loading, setLoading] = useState(false);
  const [obligationList, setObligationList] = useState([]);
  const [searchData, setSearchData] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);
  const [contractList, setContractList] = useState([]);
  const [listCompany, setListCompany] = useState({});
  const [listCompanyData, setListCompanyData] = useState([]);
  const [selectedContract, setSelectedContract] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalRecords, setTotalRecords] = useState(0);
  const isMountedRef = useRef(true);

  const companyId = listCompany.key ?? listCompany.value ?? localStorage.getItem("company_selected");
  const companyIdNormalized = companyId != null && companyId !== "" ? parseInt(companyId, 10) : null;
  const contractIdNormalized =
    selectedContract?.key != null
      ? parseInt(selectedContract.key, 10)
      : selectedContract?.value != null
      ? parseInt(selectedContract.value, 10)
      : null;

  const loadContracts = useCallback(() => {
    if (!isAuthenticated) return;
    const company = companyIdNormalized ?? (localStorage.getItem("company_selected") ? parseInt(localStorage.getItem("company_selected"), 10) : null);
    if (!company || isNaN(company)) {
      if (isMountedRef.current) setContractList([]);
      return;
    }
    if (isMountedRef.current) setContractList([]);
    listContractFunc({ company })
      .then((res) => {
        if (!isMountedRef.current) return;
        if (res && res.data && res.data.statuscode === 200 && Array.isArray(res.data.data)) {
          setContractList(res.data.data.filter((c) => c.isActive !== false));
        } else {
          setContractList([]);
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setContractList([]);
      });
  }, [isAuthenticated, companyIdNormalized]);

  const loadObligations = useCallback(() => {
    if (!isAuthenticated) return;
    const company = companyIdNormalized ?? (localStorage.getItem("company_selected") ? parseInt(localStorage.getItem("company_selected"), 10) : null);
    if (!company || isNaN(company) || !contractIdNormalized) {
      if (isMountedRef.current) {
        setObligationList([]);
        setTotalRecords(0);
      }
      return;
    }
    const from_id = (currentPage - 1) * pageSize;
    const to_id = currentPage * pageSize;
    setLoading(true);
    const fetchFunc = showArchived ? listArchiveObligationFunc : listObligationFunc;
    const payload = showArchived
      ? { company, contract_id: contractIdNormalized, from_id, to_id, ...(searchTerm.trim() && { search: searchTerm.trim() }) }
      : { company, contract_id: contractIdNormalized, is_active: true, from_id, to_id, ...(searchTerm.trim() && { search: searchTerm.trim() }) };
    fetchFunc(payload)
      .then((res) => {
        if (!isMountedRef.current) return;
        setLoading(false);
        if (res && res.data && res.data.statuscode === 200 && Array.isArray(res.data.data)) {
          setObligationList(res.data.data);
          const total = res.data.records != null ? Number(res.data.records) : 0;
          setTotalRecords(total);
        } else {
          setObligationList([]);
          setTotalRecords(0);
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setLoading(false);
        setObligationList([]);
        setTotalRecords(0);
      });
  }, [isAuthenticated, companyIdNormalized, contractIdNormalized, showArchived, currentPage, pageSize, searchTerm]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    dispatch(setPageHeaderOverride(showArchived ? "page-header.archived-obligations" : null));
    return () => dispatch(setPageHeaderOverride(null));
  }, [dispatch, showArchived]);

  useEffect(() => {
    if (isAuthenticated) loadContracts();
  }, [loadContracts, isAuthenticated]);

  useEffect(() => {
    if (contractList.length === 0) {
      setSelectedContract(null);
      return;
    }
    setSelectedContract((prev) => {
      const next = resolveContractSelection(
        contractList,
        companyIdNormalized,
        prev
      );
      const prevId = prev?.key ?? prev?.value;
      const nextId = next?.key ?? next?.value;
      if (prevId === nextId && prev != null) return prev;
      return next;
    });
  }, [contractList, companyIdNormalized]);

  useEffect(() => {
    if (
      companyIdNormalized == null ||
      Number.isNaN(companyIdNormalized) ||
      !selectedContract
    ) {
      return;
    }
    writeStoredContractForCompany(companyIdNormalized, selectedContract);
  }, [companyIdNormalized, selectedContract]);

  useEffect(() => {
    if (isAuthenticated) loadObligations();
  }, [loadObligations, isAuthenticated]);

  useEffect(() => {
    setCurrentPage(1);
  }, [companyIdNormalized, contractIdNormalized, showArchived, searchTerm]);

  useEffect(() => {
    if (companyLoading) return;
    const sessionRole = localStorage.getItem("role");
    const result = getSettingsCompanySelectOptions(companyList || [], sessionRole);
    setListCompanyData(result);
    applySettingsCompanySelection(result, setListCompany);
  }, [companyList, companyLoading]);

  useEffect(() => {
    setSearchData(obligationList);
  }, [obligationList]);

  const searchPanelContent = (
    <div style={{ width: 320 }}>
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
        <Button size="small" onClick={() => setSearchPanelVisible(false)}>Cancel</Button>
      </div>
    </div>
  );

  const handleDelete = (record) => {
    const company = companyIdNormalized ?? (localStorage.getItem("company_selected") ? parseInt(localStorage.getItem("company_selected"), 10) : null);
    if (!company) return;
    deleteObligationFunc({
      id: record.id,
      contract_id: record.contract_id,
      company,
      status: false,
    }).then((res) => {
      if (!isMountedRef.current) return;
      if (res && res.data && res.data.statuscode === 200) {
        message.success(res.data.message || "Obligation deleted.");
        loadObligations();
      } else {
        message.error(res?.data?.message || "Failed to delete.");
      }
    });
  };

  const handleRestore = (record) => {
    const company = companyIdNormalized ?? (localStorage.getItem("company_selected") ? parseInt(localStorage.getItem("company_selected"), 10) : null);
    if (!company) return;
    const cid = record.contract_id ?? contractIdNormalized;
    if (cid == null) return;
    deleteObligationFunc({
      id: record.id,
      contract_id: cid,
      company,
      status: true,
    }).then((res) => {
      if (!isMountedRef.current) return;
      if (res && res.data && res.data.statuscode === 200) {
        message.success(res.data.message || "Obligation restored.");
        loadObligations();
      } else {
        message.error(res?.data?.message || "Failed to restore.");
      }
    });
  };

  const contractId = selectedContract?.key ?? selectedContract?.value;

  const statusFromIsActive = (record) => {
    if (record?.isActive === true) return "Active";
    if (record?.isActive === false) return "InActive";
    return "-";
  };

  const columns = [
    { title: "Title", dataIndex: "o_title", key: "o_title", ellipsis: true },
    { title: "Code", dataIndex: "o_code", key: "o_code", width: 100 },
    { title: "Type", dataIndex: "types", key: "types", width: 110 },
    {
      title: "Status",
      key: "obligation_status",
      width: 130,
      ellipsis: true,
      render: (_, r) =>
        showArchived
          ? statusFromIsActive(r)
          : (r.status ?? r.o_status ?? r.obligation_status ?? "-"),
    },
    { title: "Category", dataIndex: "o_category", key: "o_category", width: 120, ellipsis: true },
    { title: "Priority", dataIndex: "priority", key: "priority", width: 90 },
    { title: "Responsibility", dataIndex: "responsibility", key: "responsibility", width: 140, ellipsis: true },
    { title: "Frequency", dataIndex: "frequency", key: "frequency", width: 100 },
    {
      title: "Action",
      key: "action",
      width: 100,
      render: (_, record) => (
        <span className="d-flex align-items-center" style={{ gap: 12 }}>
          <Tooltip title="Edit">
            <EditOutlined
              className="text-success"
              style={{ cursor: "pointer" }}
              onClick={() => history.push(`${APP_PREFIX_PATH}/obligation-management/edit/${record.id}`)}
            />
          </Tooltip>
          {showArchived ? (
            <Popconfirm
              title="Restore this obligation?"
              onConfirm={() => handleRestore(record)}
              okText="Yes"
              cancelText="No"
            >
              <Tooltip title="Restore">
                <RollbackOutlined className="text-primary" style={{ cursor: "pointer" }} />
              </Tooltip>
            </Popconfirm>
          ) : (
            <Popconfirm
              title="Delete this obligation?"
              onConfirm={() => handleDelete(record)}
              okText="Yes"
              cancelText="No"
            >
              <Tooltip title="Delete">
                <DeleteOutlined className="text-danger" style={{ cursor: "pointer" }} />
              </Tooltip>
            </Popconfirm>
          )}
        </span>
      ),
    },
  ];

  if (isAuthenticated && !authLoading) {
    if (companyRole === null) {
      if (
        localStorage.getItem("role") === "CUSTOM-USER" ||
        localStorage.getItem("role") === "USER"
      ) {
        window.location.href = "/app";
      }
    } else if (
      companyRole === "PROJECT-ADMIN" ||
      companyRole === "CUSTOM-USER" ||
      companyRole === "USER"
    ) {
      window.location.href = "/app";
    }
  }

  return (
    <div>
      <Card>
        <Row className="border-bottom pb-2">
          <Col sm={8} md={8} lg={5}>
            <Select
              showSearch
              labelInValue
              loading={companyLoading}
              disabled={companyLoading || listCompanyData.length === 0}
              className="mt-0"
              style={{ width: "100%" }}
              placeholder={
                companyLoading
                  ? "Loading companies…"
                  : listCompanyData.length
                    ? "Select Company"
                    : "No companies available"
              }
              optionFilterProp="children"
              value={listCompany.hasOwnProperty("value") ? listCompany : null}
              onChange={(value) => {
                setListCompany({
                  key: value.key,
                  label: value.label,
                  value: value.value,
                });
                localStorage.setItem("company_selected", value.key);
                localStorage.setItem("company_selected_name", value.label);
                setSelectedContract(null);
              }}
              filterOption={(input, option) =>
                option.props.children?.toLowerCase().indexOf(input.toLowerCase()) >= 0
              }
            >
              {listCompanyData.map((item) => (
                <Option key={item.key} value={item.value}>
                  {item.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col sm={8} md={8} lg={5} className="pl-2">
            <Select
              showSearch
              labelInValue
              disabled={!companyId || listCompanyData.length === 0 || contractList.length === 0}
              className="mt-0"
              style={{ width: "100%" }}
              placeholder={
                !companyId || listCompanyData.length === 0
                  ? "Select company first"
                  : contractList.length === 0
                    ? "No contracts"
                    : "Select Contract"
              }
              optionFilterProp="children"
              value={selectedContract && selectedContract.hasOwnProperty("value") ? selectedContract : null}
              onChange={(value) =>
                setSelectedContract({
                  key: value.key,
                  label: value.label,
                  value: value.value,
                })
              }
              filterOption={(input, option) =>
                option.props.children?.toLowerCase().indexOf(input.toLowerCase()) >= 0
              }
            >
              {contractList.map((c) => (
                <Option key={c.id} value={c.id}>
                  {c.contract_name}
                </Option>
              ))}
            </Select>
          </Col>
          <Col className="ml-auto" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
            <Popover
              content={searchPanelContent}
              title={null}
              trigger="click"
              visible={searchPanelVisible}
              onVisibleChange={setSearchPanelVisible}
              placement="bottomRight"
            >
              <Button type="primary" icon={<SearchOutlined />} className="mt-0">
                Search
              </Button>
            </Popover>
            <Tooltip title={showArchived ? "View Active" : "View Archive"}>
              <Button
                className="mt-0"
                icon={showArchived ? <AppstoreOutlined /> : <InboxOutlined />}
                onClick={() => setShowArchived((prev) => !prev)}
                disabled={!companyId || !contractId}
              />
            </Tooltip>
            <Tooltip title="Add Obligation">
              <Button
                type="primary"
                className="mt-0"
                icon={<PlusCircleOutlined />}
                onClick={() =>
                  history.push(
                    `${APP_PREFIX_PATH}/obligation-management/add${contractId ? `?contract_id=${contractId}` : ""}`
                  )
                }
                disabled={!companyId || !contractId}
              />
            </Tooltip>
          </Col>
        </Row>
        <Row className="mt-3">
          <Col span={24}>
            <Table
              className="border"
              columns={columns}
              dataSource={searchData ?? []}
              rowKey="id"
              loading={loading}
              pagination={{
                current: currentPage,
                pageSize,
                total: totalRecords,
                showSizeChanger: true,
                pageSizeOptions: ["20", "50", "100"],
                showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} items`,
                onChange: (page, size) => {
                  setCurrentPage(page);
                  setPageSize(size || DEFAULT_PAGE_SIZE);
                },
              }}
              locale={{ emptyText: !contractId ? "Select a contract" : "No obligations" }}
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  companyLoading: state.company.loading,
  authLoading: state.auth.loading,
  companyList: state.company.data,
  companyRole: state.auth.companyRole,
});

export default connect(mapStateToProps)(ObligationManagement);
