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
import { PlusCircleOutlined, EditOutlined, DeleteOutlined, RollbackOutlined, TeamOutlined, InboxOutlined, AppstoreOutlined, DownloadOutlined, FileOutlined, SearchOutlined } from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import { connect } from "react-redux";
import { setPageHeaderOverride } from "../../../redux/actions/Theme";
import {
  listContractFunc,
  listArchiveContractFunc,
  deleteContractFunc,
  getContractFileDownloadUrlFunc,
} from "../../../apis/dashboard/contract";
import ContractAdminsModal from "./ContractAdminsModal";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import { BACKEND_URL_2 } from "../../../actions/types";
import {
  applySettingsCompanySelection,
  getSettingsCompanySelectOptions,
} from "../../../utils/roleUtils";

const { Option } = Select;

const FilesPopoverContent = ({ files }) => {
  const handleDownload = async (file) => {
    const res = await getContractFileDownloadUrlFunc({
      category: "CONTRACT_META",
      file_id: file.id,
      fileName: file.original_file_name ?? file.file_name,
    });
    if (res?.data?.statuscode === 200) {
      const response = res.data;
      const downloadUrl =
        response?.data?.url ??
        response?.url ??
        (typeof response?.data === "string" ? response.data : null);
      if (!downloadUrl) {
        message.error("Failed to get download link.");
        return;
      }
      const values = {
        fileName: file.original_file_name ?? file.file_name ?? "download",
      };
      const req = new XMLHttpRequest();
      req.open("GET", BACKEND_URL_2 + downloadUrl, true);
      req.setRequestHeader("Authorization", localStorage.getItem("token"));
      req.responseType = "blob";
      req.onload = function () {
        const blob = req.response;
        const link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.target = "_blank";
        link.download = values.fileName;
        link.click();
        window.URL.revokeObjectURL(link.href);
      };
      req.send();
    } else {
      message.error("Failed to get download link.");
    }
  };

  if (!Array.isArray(files) || files.length === 0) {
    return (
      <span style={{ color: "rgba(0,0,0,0.45)", fontSize: 13 }}>
        No files uploaded
      </span>
    );
  }

  return (
    <div style={{ minWidth: 260, maxHeight: 300, overflowY: "auto" }}>
      {files.map((f, i) => (
        <div
          key={f.id ?? i}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "5px 0",
            borderBottom: i < files.length - 1 ? "1px solid #f0f0f0" : "none",
          }}
        >
          <span
            style={{
              fontSize: 12,
              maxWidth: 210,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            <FileOutlined style={{ marginRight: 6, color: "#1890ff" }} />
            {f.original_file_name ?? f.file_name ?? "Unknown"}
          </span>
          <Tooltip title="Download">
            <DownloadOutlined
              style={{ color: "#1890ff", cursor: "pointer", marginLeft: 10, fontSize: 15 }}
              onClick={() => handleDownload(f)}
            />
          </Tooltip>
        </div>
      ))}
    </div>
  );
};

const ContractManagement = ({
  companyList,
  companyLoading,
  isAuthenticated,
  authLoading,
  companyRole,
  dispatch,
}) => {
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [contractList, setContractList] = useState([]);
  const [searchData, setSearchData] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);
  const [listCompany, setListCompany] = useState({});
  const [listCompanyData, setListCompanyData] = useState([]);
  const [adminsModalVisible, setAdminsModalVisible] = useState(false);
  const [adminsContract, setAdminsContract] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const DEFAULT_PAGE_SIZE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalRecords, setTotalRecords] = useState(0);
  const isMountedRef = useRef(true);

  const companyId = listCompany.key ?? listCompany.value ?? localStorage.getItem("company_selected");
  const companyIdNormalized = companyId != null && companyId !== "" ? parseInt(companyId, 10) : null;

  const loadContracts = useCallback(() => {
    if (!isAuthenticated) return;
    const company = companyIdNormalized ?? (localStorage.getItem("company_selected") ? parseInt(localStorage.getItem("company_selected"), 10) : null);
    if (!company || isNaN(company)) {
      if (isMountedRef.current) setContractList([]);
      return;
    }
    const from_id = (currentPage - 1) * pageSize;
    const to_id = currentPage * pageSize;
    if (isMountedRef.current) setLoading(true);
    const fetchFunc = showArchived ? listArchiveContractFunc : listContractFunc;
    const payload = showArchived
      ? { company, from_id, to_id, ...(searchTerm.trim() && { search: searchTerm.trim() }) }
      : { company, is_active: true, from_id, to_id, ...(searchTerm.trim() && { search: searchTerm.trim() }) };
    fetchFunc(payload)
      .then((res) => {
        if (!isMountedRef.current) return;
        setLoading(false);
        if (res && res.data && res.data.statuscode === 200 && Array.isArray(res.data.data)) {
          setContractList(res.data.data);
          const total = res.data.records != null ? Number(res.data.records) : (res.data.total != null ? Number(res.data.total) : res.data.data.length);
          setTotalRecords(total);
        } else {
          setContractList([]);
          setTotalRecords(0);
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setLoading(false);
        setContractList([]);
        setTotalRecords(0);
      });
  }, [isAuthenticated, companyIdNormalized, showArchived, searchTerm, currentPage, pageSize]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    dispatch(setPageHeaderOverride(showArchived ? "page-header.archived-contracts" : null));
    return () => dispatch(setPageHeaderOverride(null));
  }, [dispatch, showArchived]);

  useEffect(() => {
    if (isAuthenticated) loadContracts();
  }, [loadContracts, isAuthenticated]);

  useEffect(() => {
    if (companyLoading) return;
    const sessionRole = localStorage.getItem("role");
    const result = getSettingsCompanySelectOptions(companyList || [], sessionRole);
    setListCompanyData(result);
    applySettingsCompanySelection(result, setListCompany);
  }, [companyList, companyLoading]);

  useEffect(() => {
    setSearchData(contractList);
  }, [contractList]);

  useEffect(() => {
    setCurrentPage(1);
  }, [companyIdNormalized, showArchived, searchTerm]);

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
    const company = companyId || localStorage.getItem("company_selected");
    if (!company) return;
    deleteContractFunc({
      contract_id: record.id,
      status: false,
      company: parseInt(company, 10),
    }).then((res) => {
      if (!isMountedRef.current) return;
      if (res && res.data && res.data.statuscode === 200) {
        message.success(res.data.message || "Contract deleted.");
        loadContracts();
      } else {
        message.error(res?.data?.message || "Failed to delete.");
      }
    });
  };

  const handleRestore = (record) => {
    const company = companyId || localStorage.getItem("company_selected");
    if (!company) return;
    deleteContractFunc({
      contract_id: record.id,
      status: true,
      company: parseInt(company, 10),
    }).then((res) => {
      if (!isMountedRef.current) return;
      if (res && res.data && res.data.statuscode === 200) {
        message.success(res.data.message || "Contract restored.");
        loadContracts();
      } else {
        message.error(res?.data?.message || "Failed to restore.");
      }
    });
  };

  const statusFromIsActive = (record) => {
    if (record?.isActive === true) return "Active";
    if (record?.isActive === false) return "InActive";
    return "-";
  };

  const obligationStatusColumnArchived = {
    title: "Status",
    key: "obligation_status",
    width: 130,
    ellipsis: true,
    render: (_, r) => statusFromIsActive(r),
  };

  const columns = [
    {
      title: "Title",
      key: "title",
      ellipsis: true,
      render: (_, r) => r.contract_name || r.c_title || "-",
    },
    { title: "Code", dataIndex: "c_code", key: "c_code", width: 100, ellipsis: true },
    { title: "Type", dataIndex: "c_type", key: "c_type", width: 100, ellipsis: true },
    ...(showArchived ? [obligationStatusColumnArchived] : []),
    {
      title: "Effective",
      dataIndex: "effective_date",
      key: "effective_date",
      width: 110,
      render: (val) => (val ? String(val).slice(0, 10) : "-"),
    },
    {
      title: "Expiry",
      dataIndex: "expiry_date",
      key: "expiry_date",
      width: 110,
      render: (val) => (val ? String(val).slice(0, 10) : "-"),
    },
    {
      title: "Created",
      dataIndex: "created_at",
      key: "created_at",
      width: 160,
      render: (val) => (val ? String(val) : "-"),
    },
    {
      title: "Updated",
      dataIndex: "updated_at",
      key: "updated_at",
      width: 160,
      render: (val) => (val ? String(val) : "-"),
    },
    {
      title: "Admins",
      key: "admins",
      width: 120,
      render: (_, record) => {
        const count = Array.isArray(record.admins) ? record.admins.length : 0;
        return (
          <Button
            type="link"
            size="small"
            icon={<TeamOutlined />}
            className="p-0"
            onClick={() => {
              setAdminsContract(record);
              setAdminsModalVisible(true);
            }}
          >
            {count} admin{count !== 1 ? "s" : ""}
          </Button>
        );
      },
    },
    {
      title: "Files",
      key: "files",
      width: 80,
      render: (_, record) => {
        const files = Array.isArray(record.files) ? record.files : [];
        return (
          <Popover
            title={`Files (${files.length})`}
            content={<FilesPopoverContent files={files} />}
            trigger="click"
            placement="left"
          >
            <a
              href="#!"
              onClick={(e) => e.preventDefault()}
              style={{ fontSize: 13 }}
            >
              View{files.length > 0 ? ` (${files.length})` : ""}
            </a>
          </Popover>
        );
      },
    },
    {
      title: "Action",
      key: "action",
      width: 100,
      render: (_, record) => (
        <span
          className="d-flex align-items-center"
          style={{ gap: 12 }}
        >
          <Tooltip title="Edit">
            <EditOutlined
              className="text-success"
              style={{ cursor: "pointer" }}
              onClick={() => history.push(`${APP_PREFIX_PATH}/contract-management/edit/${record.id}`)}
            />
          </Tooltip>
          {showArchived ? (
            <Popconfirm
              title="Restore this contract?"
              onConfirm={() => handleRestore(record)}
              okText="Yes"
              cancelText="No"
            >
              <Tooltip title="Restore">
                <span style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
                  <RollbackOutlined className="text-primary" />
                </span>
              </Tooltip>
            </Popconfirm>
          ) : (
            <Popconfirm
              title="Delete this contract?"
              onConfirm={() => handleDelete(record)}
              okText="Yes"
              cancelText="No"
            >
              <Tooltip title="Delete">
                <span style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
                  <DeleteOutlined className="text-danger" />
                </span>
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
              onChange={(value, key) => {
                setListCompany({
                  key: value.key,
                  label: value.label,
                  value: value.value,
                });
                localStorage.setItem("company_selected", value.key);
                localStorage.setItem("company_selected_name", value.label);
              }}
              filterOption={(input, option) =>
                option.props.children
                  .toLowerCase()
                  .indexOf(input.toLowerCase()) >= 0
              }
            >
              {listCompanyData.map((item) => (
                <Option key={item.key} value={item.value}>
                  {item.label}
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
                disabled={!companyId}
              />
            </Tooltip>
            <Tooltip title="Add Contract">
              <Button
                type="primary"
                className="mt-0"
                icon={<PlusCircleOutlined />}
                onClick={() => history.push(`${APP_PREFIX_PATH}/contract-management/add`)}
                disabled={!companyId}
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
            />
          </Col>
        </Row>
      </Card>
      <ContractAdminsModal
        visible={adminsModalVisible}
        onClose={() => {
          setAdminsModalVisible(false);
          setAdminsContract(null);
        }}
        contract={adminsContract}
        companyId={companyId}
        onSuccess={loadContracts}
      />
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

export default connect(mapStateToProps)(ContractManagement);
