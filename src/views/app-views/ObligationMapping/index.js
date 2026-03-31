import React, { useEffect, useRef, useState } from "react";
import { Table, Card, Row, Col, Select, Button, Input, TreeSelect, message, Tooltip, Popover } from "antd";
import { UnorderedListOutlined, MinusCircleOutlined, SearchOutlined } from "@ant-design/icons";
import { connect } from "react-redux";
import { useHistory } from "react-router-dom";
import { getUserHierarchyFunc } from "../../../apis/dashboard/hierarchy";
import { listTeamObligationFunc, removeTeamObligationFunc } from "../../../apis/dashboard/obligation";
import { listContractFunc } from "../../../apis/dashboard/contract";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import {
  resolveContractSelection,
  writeStoredContractForCompany,
  persistTeamSelectionFromHierarchy,
} from "../../../utils/settingsPersistence";
import {
  applySettingsCompanySelection,
  getSettingsCompanySelectOptions,
} from "../../../utils/roleUtils";

const { Option } = Select;

function transformListToTree(data) {
  const nodeMap = new Map();
  const rootNodes = [];
  data.forEach((item) => {
    nodeMap.set(item.id, {
      value: item.uuid,
      title: item.title,
      id: item.id,
      disabled: item.disabled,
      division: item.header || null,
      children: [],
    });
  });
  data.forEach((item) => {
    if (item.parent) {
      const parentNode = nodeMap.get(item.parent);
      if (parentNode) parentNode.children.push(nodeMap.get(item.id));
    } else {
      rootNodes.push(nodeMap.get(item.id));
    }
  });
  return rootNodes.length === 1 ? rootNodes[0].children : rootNodes;
}

function getOrderedUnifiedHierarchy(data, targetUuids) {
  const nodeMap = data.reduce((map, node) => {
    map[node.id] = node;
    return map;
  }, {});
  const includedNodes = new Set();
  const markHierarchyForUuid = (uuid) => {
    const targetNode = data.find((node) => node.uuid === uuid);
    if (!targetNode) return;
    let currentNode = targetNode;
    while (currentNode) {
      includedNodes.add(currentNode.id);
      currentNode = currentNode.parent ? nodeMap[currentNode.parent] : null;
    }
  };
  targetUuids.forEach(markHierarchyForUuid);
  return data.filter((node) => includedNodes.has(node.id));
}

const DEFAULT_PAGE_SIZE = 20;
const ObligationMapping = ({
  companyList,
  companyLoading,
  isAuthenticated,
  authLoading,
  companyRole,
}) => {
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [obligationList, setObligationList] = useState([]);
  const [listCompany, setListCompany] = useState({});
  const [listCompanyData, setListCompanyData] = useState([]);
  const [contractList, setContractList] = useState([]);
  const [selectedContract, setSelectedContract] = useState(null);
  const [hierarchyData, setHierarchyData] = useState([]);
  const [treeData, setTreeData] = useState([]);
  const [value, setValue] = useState({ value: "", label: "" });
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);
  const [searchData, setSearchData] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [excludedIds, setExcludedIds] = useState(new Set());
  const [removing, setRemoving] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalRecords, setTotalRecords] = useState(0);
  const isMountedRef = useRef(true);

  const companyId = listCompany.key || listCompany.value || localStorage.getItem("company_selected");
  const selectedTeamUuid = value?.value;
  const selectedTeam = hierarchyData.find((el) => el.uuid === selectedTeamUuid);
  const teamId = selectedTeam?.division ?? null;
  const contractId = selectedContract?.key ?? selectedContract?.value;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (companyList?.length > 0 && listCompany?.key) {
      getUserHierarchyFunc({
        company: parseInt(listCompany.key, 10),
        is_shorter: true,
      }).then((res) => {
        if (!isMountedRef.current) return;
        if (res?.data?.statuscode === 200 && res?.data?.entity_meta) {
          const meta = res.data.entity_meta.map((ele) => ({
            ...ele,
            disabled: !ele.isActive,
            division: ele?.div_data?.id ?? null,
            value: ele.uuid,
            label: ele.title,
          }));
          setHierarchyData(meta);
        } else {
          setHierarchyData([]);
        }
      });
    } else {
      setHierarchyData([]);
    }
  }, [isAuthenticated, listCompany?.key, companyList?.length]);

  useEffect(() => {
    if (hierarchyData.length > 0) {
      const activeUuids = hierarchyData.filter((el) => !el.disabled).map((el) => el.uuid);
      if (activeUuids.length > 0) {
        const ordered = getOrderedUnifiedHierarchy(hierarchyData, activeUuids);
        const storedTeamId = localStorage.getItem("team_selected_id");
        const storedMatch =
          storedTeamId &&
          ordered.find((el) => el.division != null && parseInt(String(el.division), 10) === parseInt(storedTeamId, 10) && !el.disabled);
        const target = storedMatch || ordered.filter((el) => !el.disabled)[0];
        if (target) {
          const isDefault = !storedMatch;
          if (isDefault && target.division != null) {
            localStorage.setItem("team_selected_id", String(target.division));
            localStorage.setItem("team_selected_name", target.title || "");
          }
          const label = storedMatch ? (localStorage.getItem("team_selected_name") || target.title) : target.title;
          setValue({ value: target.uuid, label });
        }
        const tree = transformListToTree(ordered);
        setTreeData(tree ?? []);
      } else {
        setTreeData([]);
      }
    } else {
      setTreeData([]);
      setValue({ value: "", label: "" });
    }
  }, [hierarchyData]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!companyId) {
      setContractList([]);
      setSelectedContract(null);
      return;
    }
    setContractList([]);
    listContractFunc({ company: parseInt(companyId, 10) })
      .then((res) => {
        if (!isMountedRef.current) return;
        if (res?.data?.statuscode === 200 && Array.isArray(res.data.data)) {
          setContractList(res.data.data);
        } else {
          setContractList([]);
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setContractList([]);
      });
  }, [isAuthenticated, companyId]);

  useEffect(() => {
    if (contractList.length === 0) {
      setSelectedContract(null);
      return;
    }
    const cid = companyId ? parseInt(String(companyId), 10) : NaN;
    setSelectedContract((prev) => {
      const next = resolveContractSelection(contractList, cid, prev);
      const prevId = prev?.key ?? prev?.value;
      const nextId = next?.key ?? next?.value;
      if (prevId === nextId && prev != null) return prev;
      return next;
    });
  }, [contractList, companyId]);

  useEffect(() => {
    const cid = companyId ? parseInt(String(companyId), 10) : NaN;
    if (Number.isNaN(cid) || !selectedContract) return;
    writeStoredContractForCompany(cid, selectedContract);
  }, [companyId, selectedContract]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!companyId || !selectedTeamUuid || teamId == null || !contractId) {
      setObligationList([]);
      setTotalRecords(0);
      return;
    }
    const from_id = (currentPage - 1) * pageSize;
    const to_id = currentPage * pageSize;
    setLoading(true);
    listTeamObligationFunc({
      company: parseInt(companyId, 10),
      team: teamId,
      contract_id: parseInt(contractId, 10),
      from_id,
      to_id,
      ...(searchTerm.trim() && { search: searchTerm.trim() }),
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        setLoading(false);
        if (res && res.data && res.data.statuscode === 200 && Array.isArray(res.data.data)) {
          const normalized = res.data.data.map((item) => {
            const ob = item.obligation && typeof item.obligation === "object" ? item.obligation : {};
            return {
              ...item,
              o_title: ob.o_title ?? item.o_title,
              o_code: ob.o_code ?? item.o_code,
              types: ob.types ?? item.types,
              o_category: ob.o_category ?? item.o_category,
              priority: ob.priority ?? item.priority,
              responsibility: ob.responsibility ?? item.responsibility,
              frequency: ob.frequency ?? item.frequency,
            };
          });
          setObligationList(normalized);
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
  }, [isAuthenticated, companyId, selectedTeamUuid, teamId, contractId, currentPage, pageSize, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [companyId, contractId, selectedTeamUuid]);

  useEffect(() => {
    setIsAllSelected(false);
    setExcludedIds(new Set());
    setSelectedRowKeys([]);
  }, [companyId, contractId, selectedTeamUuid]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (companyLoading) return;
    const sessionRole = localStorage.getItem("role");
    const result = getSettingsCompanySelectOptions(companyList ?? [], sessionRole);
    setListCompanyData(result);
    applySettingsCompanySelection(result, setListCompany);
  }, [isAuthenticated, companyList, companyLoading]);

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

  const loadTeamObligations = () => {
    if (!isAuthenticated) return;
    if (!companyId || !selectedTeamUuid || teamId == null || !contractId) return;
    const from_id = (currentPage - 1) * pageSize;
    const to_id = currentPage * pageSize;
    setLoading(true);
    listTeamObligationFunc({
      company: parseInt(companyId, 10),
      team: teamId,
      contract_id: parseInt(contractId, 10),
      from_id,
      to_id,
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        setLoading(false);
        if (res?.data?.statuscode === 200 && Array.isArray(res?.data?.data)) {
          const normalized = res.data.data.map((item) => {
            const ob = item.obligation && typeof item.obligation === "object" ? item.obligation : {};
            return {
              ...item,
              o_title: ob.o_title ?? item.o_title,
              o_code: ob.o_code ?? item.o_code,
              types: ob.types ?? item.types,
              o_category: ob.o_category ?? item.o_category,
              priority: ob.priority ?? item.priority,
              responsibility: ob.responsibility ?? item.responsibility,
              frequency: ob.frequency ?? item.frequency,
            };
          });
          setObligationList(normalized);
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

  const handleRemoveFromTeam = () => {
    if (!isAuthenticated) return;
    const hasSelection = isAllSelected || selectedRowKeys.length > 0;
    if (!hasSelection) {
      message.warning("Please select at least one obligation to remove from team.");
      return;
    }
    if (!companyId || !teamId || !contractId) return;
    setRemoving(true);
    removeTeamObligationFunc({
      company: parseInt(companyId, 10),
      team: teamId,
      is_all: isAllSelected,
      ids: isAllSelected ? Array.from(excludedIds) : selectedRowKeys,
      status: false,
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        setRemoving(false);
        if (res?.data?.statuscode === 200) {
          message.success(res?.data?.message || "Obligation(s) removed from team.");
          setIsAllSelected(false);
          setExcludedIds(new Set());
          setSelectedRowKeys([]);
          loadTeamObligations();
        } else {
          message.error(res?.data?.message || "Failed to remove from team.");
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setRemoving(false);
        message.error("Failed to remove from team.");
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

  const emptyFallback = (val) => (val != null && String(val).trim() !== "" ? val : "—");
  const columns = [
    {
      title: "Title",
      dataIndex: "o_title",
      key: "o_title",
      render: (val, row) => emptyFallback(val) !== "—" ? val : (row.obligation_id != null ? `Obligation #${row.obligation_id}` : "—"),
    },
    { title: "Code", dataIndex: "o_code", key: "o_code", render: (val) => emptyFallback(val) },
    { title: "Type", dataIndex: "types", key: "types", render: (val) => emptyFallback(val) },
    { title: "Category", dataIndex: "o_category", key: "o_category", render: (val) => emptyFallback(val) },
    { title: "Priority", dataIndex: "priority", key: "priority", render: (val) => emptyFallback(val) },
    { title: "Responsibility", dataIndex: "responsibility", key: "responsibility", render: (val) => emptyFallback(val) },
    { title: "Frequency", dataIndex: "frequency", key: "frequency", render: (val) => emptyFallback(val) },
  ];

  return (
    <div>
      <Card>
        <Row className="border-bottom pb-2" gutter={[8, 8]}>
          <Col xs={24} sm={12} md={4} lg={4}>
            <Select
              showSearch
              labelInValue
              loading={companyLoading}
              disabled={companyLoading || listCompanyData.length === 0}
              className="mt-2"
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
              onChange={(val) => {
                setListCompany({
                  key: val.key,
                  label: val.label,
                  value: val.value,
                });
                localStorage.setItem("company_selected", val.key);
                localStorage.setItem("company_selected_name", val.label);
                setValue({ value: "", label: "" });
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
          <Col xs={24} sm={12} md={4} lg={4}>
            <Select
              key={`contract-${companyId || "none"}`}
              showSearch
              labelInValue
              disabled={!companyId || listCompanyData.length === 0}
              className="mt-2"
              style={{ width: "100%" }}
              placeholder={
                !companyId || listCompanyData.length === 0
                  ? "Select company first"
                  : contractList.length === 0
                    ? "No contracts"
                    : "Select Contract"
              }
              optionFilterProp="children"
              value={contractList.length === 0 ? undefined : (selectedContract?.value != null ? selectedContract : undefined)}
              onChange={(val) => {
                setSelectedContract(val ? { key: val.key, label: val.label, value: val.value } : null);
              }}
              filterOption={(input, option) =>
                option.props.children?.toLowerCase().indexOf(input.toLowerCase()) >= 0
              }
              notFoundContent={contractList.length === 0 ? "No contracts" : null}
            >
              {contractList.map((c) => (
                <Option key={c.id} value={c.id}>
                  {c.contract_name}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={4} lg={4}>
            <TreeSelect
              treeData={treeData}
              value={value?.value || undefined}
              onChange={(newValue, labelList) => {
                setValue({
                  value: newValue,
                  label: (labelList && labelList[0]) || "",
                });
                if (newValue) persistTeamSelectionFromHierarchy(hierarchyData, newValue);
              }}
              treeDefaultExpandAll
              placeholder="Please select"
              className="mt-2"
              style={{ width: "100%" }}
            />
          </Col>
          <Col xs={24} sm={24} md={12} lg={12} style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end", flexWrap: "wrap", gap: 8 }}>
            <Popover
              content={searchPanelContent}
              title={null}
              trigger="click"
              visible={searchPanelVisible}
              onVisibleChange={setSearchPanelVisible}
              placement="bottomRight"
            >
              <Button type="primary" icon={<SearchOutlined />} className="mt-2">
                Search
              </Button>
            </Popover>
            <Tooltip title="Map Obligations">
              <Button
                className="mt-2"
                icon={<UnorderedListOutlined />}
                disabled={!companyId || !selectedTeamUuid || !contractId}
                onClick={() =>
                  history.push(`${APP_PREFIX_PATH}/obligation-mapping/select`, {
                    companyId: companyId ? parseInt(companyId, 10) : null,
                    teamId,
                    contractId: contractId ? parseInt(contractId, 10) : null,
                    companyLabel: listCompany?.label,
                    teamLabel: value?.label,
                  })
                }
              />
            </Tooltip>
            <Tooltip title="Remove from Team">
              <Button
                type="primary"
                danger
                className="mt-2"
                icon={<MinusCircleOutlined />}
                disabled={!companyId || !selectedTeamUuid || !contractId || (!isAllSelected && selectedRowKeys.length === 0)}
                loading={removing}
                onClick={handleRemoveFromTeam}
              />
            </Tooltip>
          </Col>
        </Row>
        <Row className="mt-3">
          <Col span={24}>
            <Table
              className="border"
              scroll={{ x: "max-content" }}
              rowSelection={{
                selectedRowKeys: displaySelectedKeys,
                onChange: handleSelectionChange,
              }}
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
              locale={{
                emptyText: !contractId
                  ? "Select a contract"
                  : !selectedTeamUuid
                  ? "Select a team"
                  : "No obligations",
              }}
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
  companyList: state.company?.data ?? [],
  companyLoading: state.company?.loading,
  companyRole: state.auth.companyRole,
});

export default connect(mapStateToProps)(ObligationMapping);
