import React, { useState, useCallback, useEffect } from "react";
import { connect } from "react-redux";
import { Tabs, Button, Popover, Input } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { useParams } from "react-router-dom";
import DueDateManager from "./index";
import InstanceView from "./InstanceView";

const { TabPane } = Tabs;
const INITIAL_TABS = [{ key: "list", label: "My Obligations", closable: false, isInstance: false }];

const DueDateManagerWithTabs = (props) => {
  const { type: routeType } = useParams();
  const [tabs, setTabs] = useState(INITIAL_TABS);
  const [activeKey, setActiveKey] = useState("list");
  const [instanceCounter, setInstanceCounter] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchPanelVisible, setSearchPanelVisible] = useState(false);
  const [taskSearchInput, setTaskSearchInput] = useState("");
  const [taskSearchTerm, setTaskSearchTerm] = useState("");
  const [taskSearchPanelVisible, setTaskSearchPanelVisible] = useState(false);
  const [listRefreshKey, setListRefreshKey] = useState(0);

  useEffect(() => {
    // Switching Time Based <-> Event Based should reset to list tab.
    setTabs(INITIAL_TABS);
    setActiveKey("list");
    setTaskSearchInput("");
    setTaskSearchTerm("");
    setTaskSearchPanelVisible(false);
  }, [routeType]);

  const handleSearch = useCallback(() => {
    setSearchTerm(searchInput.trim());
    setSearchPanelVisible(false);
  }, [searchInput]);

  const handleReset = useCallback(() => {
    setSearchInput("");
    setSearchTerm("");
    setSearchPanelVisible(false);
  }, []);

  const handleCancel = useCallback(() => {
    setSearchPanelVisible(false);
  }, []);

  const handleTaskSearch = useCallback(() => {
    setTaskSearchTerm(taskSearchInput.trim());
    setTaskSearchPanelVisible(false);
  }, [taskSearchInput]);

  const handleTaskReset = useCallback(() => {
    setTaskSearchInput("");
    setTaskSearchTerm("");
    setTaskSearchPanelVisible(false);
  }, []);

  const handleTaskCancel = useCallback(() => {
    setTaskSearchPanelVisible(false);
  }, []);

  const searchPanelContent = (
    <div style={{ width: 360 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 600, color: "rgba(0,0,0,.85)" }}>Search</span>
        <Button type="link" onClick={handleReset} style={{ fontSize: 14, padding: 0, height: "auto" }}>Reset</Button>
      </div>
      <Input.Search
        placeholder="Search"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        onSearch={handleSearch}
        enterButton
        allowClear
        style={{ marginBottom: 12 }}
      />
      <div style={{ textAlign: "right" }}>
        <Button type="button" onClick={(e) => { e.stopPropagation(); handleCancel(); }}>Cancel</Button>
      </div>
    </div>
  );

  const taskSearchPanelContent = (
    <div style={{ width: 360 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 600, color: "rgba(0,0,0,.85)" }}>Search</span>
        <Button type="link" onClick={handleTaskReset} style={{ fontSize: 14, padding: 0, height: "auto" }}>Reset</Button>
      </div>
      <Input.Search
        placeholder="Search"
        value={taskSearchInput}
        onChange={(e) => setTaskSearchInput(e.target.value)}
        onSearch={handleTaskSearch}
        enterButton
        allowClear
        style={{ marginBottom: 12 }}
      />
      <div style={{ textAlign: "right" }}>
        <Button type="button" onClick={(e) => { e.stopPropagation(); handleTaskCancel(); }}>Cancel</Button>
      </div>
    </div>
  );

  const handleOpenInstance = useCallback((instanceType, teamObligationId, contractId, obligationTitle) => {
    const tabLabel = obligationTitle && String(obligationTitle).trim() ? String(obligationTitle).trim() : "My Task";
    setTabs((prev) => {
      const existingInstanceTab = prev.find((t) => t.isInstance);
      if (existingInstanceTab) {
        const updated = prev.map((t) =>
          t.isInstance ? { ...t, instanceType, teamObligationId, contractId, label: tabLabel } : t
        );
        setActiveKey(existingInstanceTab.key);
        return updated;
      }
      const key = `inst-${teamObligationId}-${instanceCounter}`;
      setInstanceCounter((c) => c + 1);
      setActiveKey(key);
      return [
        ...prev,
        {
          key,
          label: tabLabel,
          closable: true,
          isInstance: true,
          instanceType,
          teamObligationId,
          contractId,
        },
      ];
    });
  }, [instanceCounter]);

  const handleEdit = (targetKey, action) => {
    if (action === "add") return;
    if (action === "remove") {
      const newTabs = tabs.filter((t) => t.key !== targetKey);
      setTabs(newTabs);
      if (activeKey === targetKey && newTabs.length > 0) {
        setActiveKey(newTabs[newTabs.length - 1].key);
      }
      // Closing details tab and coming back should refresh list API.
      setListRefreshKey((k) => k + 1);
    }
  };

  return (
    <div className="due-date-manager-tabs">
      <style>{`.due-date-manager-tabs .ant-tabs-nav-add { display: none; }`}</style>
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
              </span>
            ) : (
              <span style={{ marginTop: -4, display: "inline-block" }}>
                <Popover
                  content={taskSearchPanelContent}
                  title={null}
                  trigger="click"
                  visible={taskSearchPanelVisible}
                  onVisibleChange={setTaskSearchPanelVisible}
                  placement="bottomRight"
                >
                  <Button type="primary" icon={<SearchOutlined />} size="small">
                    Search
                  </Button>
                </Popover>
              </span>
            )
          }
        >
          {tabs.map((tab) => (
            <TabPane key={tab.key} tab={tab.label} closable={tab.closable}>
              {tab.isInstance ? (
                <InstanceView
                  {...props}
                  type={tab.instanceType}
                  teamObligationId={String(tab.teamObligationId)}
                  contractId={tab.contractId}
                  fromTab
                  searchTerm={taskSearchTerm}
                />
              ) : (
                <DueDateManager key={`list-${listRefreshKey}`} {...props} onOpenInstance={handleOpenInstance} searchTerm={searchTerm} />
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

export default connect(mapStateToProps)(DueDateManagerWithTabs);
