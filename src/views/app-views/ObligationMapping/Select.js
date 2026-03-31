import React, { useEffect, useRef, useState } from "react";
import { Table, Card, Row, Col, Button, Input, message, Tooltip, Popover } from "antd";
import { ArrowLeftOutlined, CheckSquareOutlined, SearchOutlined } from "@ant-design/icons";
import { useHistory, useLocation } from "react-router-dom";
import { connect } from "react-redux";
import { listAvailableObligationFunc, assignTeamObligationFunc } from "../../../apis/dashboard/obligation";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";

const DEFAULT_PAGE_SIZE = 20;

const ObligationMappingSelect = ({
  isAuthenticated,
  authLoading,
  companyRole,
}) => {
  const history = useHistory();
  const location = useLocation();
  const state = location.state || {};
  const { companyId, teamId, contractId } = state;

  const [loading, setLoading] = useState(false);
  const [obligationList, setObligationList] = useState([]);
  const [searchData, setSearchData] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [excludedIds, setExcludedIds] = useState(new Set());
  const [mapping, setMapping] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalRecords, setTotalRecords] = useState(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!companyId || !teamId) {
      setObligationList([]);
      setTotalRecords(0);
      return;
    }
    const from_id = (currentPage - 1) * pageSize;
    const to_id = currentPage * pageSize;
    setLoading(true);
    listAvailableObligationFunc({
      company: companyId,
      team: teamId,
      ...(contractId != null && contractId !== "" && { contract_id: parseInt(contractId, 10) }),
      from_id,
      to_id,
      ...(searchTerm.trim() && { search: searchTerm.trim() }),
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        setLoading(false);
        if (res?.data?.statuscode === 200 && Array.isArray(res.data.data)) {
          setObligationList(res.data.data);
          const total = res.data.total != null ? Number(res.data.total) : (res.data.records != null ? Number(res.data.records) : 0);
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
  }, [companyId, teamId, contractId, currentPage, pageSize, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [companyId, teamId, contractId]);

  useEffect(() => {
    setIsAllSelected(false);
    setExcludedIds(new Set());
    setSelectedRowKeys([]);
  }, [companyId, teamId, contractId]);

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
        <Button type="button" onClick={(e) => { e.stopPropagation(); setSearchPanelVisible(false); }}>Cancel</Button>
      </div>
    </div>
  );

  const handleBack = () => {
    history.push(`${APP_PREFIX_PATH}/obligation-mapping`, {
      preserveCompanyTeam: true,
      companyId,
      teamId,
    });
  };

  const currentPageIds = searchData.map((r) => r.id);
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

  const handleMapSelected = () => {
    const hasSelection = isAllSelected || selectedRowKeys.length > 0;
    if (!hasSelection) {
      message.warning("Please select at least one obligation.");
      return;
    }
    if (!companyId || !teamId) return;
    setMapping(true);
    assignTeamObligationFunc({
      company: parseInt(companyId, 10),
      team: teamId,
      is_all: isAllSelected,
      ids: isAllSelected ? Array.from(excludedIds) : selectedRowKeys,
      ...(contractId != null && contractId !== "" && { contract_id: parseInt(contractId, 10) }),
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        setMapping(false);
        if (res?.data?.statuscode === 200) {
          message.success(res?.data?.message || "Obligation(s) assigned to team.");
          history.push(`${APP_PREFIX_PATH}/obligation-mapping`, {
            preserveCompanyTeam: true,
            companyId,
            teamId,
            contractId,
          });
        } else {
          message.error(res?.data?.message || "Failed to assign obligation(s) to team.");
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setMapping(false);
        message.error("Failed to assign obligation(s) to team.");
      });
  };

  if (!isAuthenticated && !authLoading) {
    return null;
  }

  if (
    isAuthenticated &&
    !authLoading &&
    (companyRole === "PROJECT-ADMIN" ||
      companyRole === "CUSTOM-USER" ||
      companyRole === "USER")
  ) {
    window.location.href = "/app";
    return null;
  }

  if (!companyId || teamId == null) {
    history.replace(`${APP_PREFIX_PATH}/obligation-mapping`);
    return null;
  }

  const emptyFallback = (val) => (val != null && String(val).trim() !== "" ? val : "—");
  const columns = [
    {
      title: "Title",
      dataIndex: "o_title",
      key: "o_title",
      ellipsis: true,
      render: (val, row) => emptyFallback(val) !== "—" ? val : (row.obligation_id != null ? `Obligation #${row.obligation_id}` : row.id != null ? `#${row.id}` : "—"),
    },
    { title: "Code", dataIndex: "o_code", key: "o_code", width: 100, render: (val) => emptyFallback(val) },
    { title: "Type", dataIndex: "types", key: "types", width: 110, render: (val) => emptyFallback(val) },
    { title: "Status", dataIndex: "status", key: "status", width: 100, ellipsis: true, render: (val) => emptyFallback(val) },
    { title: "Category", dataIndex: "o_category", key: "o_category", width: 120, ellipsis: true, render: (val) => emptyFallback(val) },
    { title: "Priority", dataIndex: "priority", key: "priority", width: 90, render: (val) => emptyFallback(val) },
    { title: "Responsibility", dataIndex: "responsibility", key: "responsibility", width: 140, ellipsis: true, render: (val) => emptyFallback(val) },
    { title: "Frequency", dataIndex: "frequency", key: "frequency", width: 100, render: (val) => emptyFallback(val) },
  ];

  const rowSelection = {
    selectedRowKeys: displaySelectedKeys,
    onChange: handleSelectionChange,
  };

  return (
    <div>
      <Card>
        <Row className="border-bottom pb-2" gutter={[8, 8]}>
          <Col flex="auto" />
          <Col style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Popover
              content={searchPanelContent}
              title={null}
              trigger="click"
              visible={searchPanelVisible}
              onVisibleChange={setSearchPanelVisible}
              placement="bottomRight"
            >
              <Button type="primary" icon={<SearchOutlined />}>
                Search
              </Button>
            </Popover>
            <Tooltip title="Map Selected">
              <Button
                type="primary"
                icon={<CheckSquareOutlined />}
                loading={mapping}
                disabled={!isAllSelected && selectedRowKeys.length === 0}
                onClick={handleMapSelected}
              />
            </Tooltip>
            <Tooltip title="Back">
              <Button
                type="text"
                icon={<ArrowLeftOutlined />}
                onClick={handleBack}
              />
            </Tooltip>
          </Col>
        </Row>
        <Row className="mt-3">
          <Col span={24}>
            <Table
              className="border"
              rowSelection={rowSelection}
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
              locale={{ emptyText: "No available obligations" }}
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
  companyRole: state.auth.companyRole,
});

export default connect(mapStateToProps)(ObligationMappingSelect);
