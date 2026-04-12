import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Calendar,
  Card,
  Row,
  Col,
  Tabs,
  Tooltip,
  Popover,
  Collapse,
  Spin,
  message,
} from "antd";
import {
  CalendarOutlined,
  FileDoneOutlined,
  BellFilled,
} from "@ant-design/icons";
import moment from "moment";
import { connect } from "react-redux";
import { listInstanceObligationFunc } from "../../../apis/dashboard/operations";
import icons from "../../../components/getObligationIcons";
import ObligationDetails from "../MyObligation/ObligationDetails";

const { TabPane } = Tabs;


const parseDueDate = (val) => {
  if (!val) return null;
  const str = typeof val === "object" ? (val?.name ?? val?.title ?? String(val)) : String(val);
  if (!str) return null;
  if (str.includes("-")) {
    const parts = str.split("-");
    if (parts.length >= 3) {
      const [d, m, y] = parts.map(Number);
      if (d && m !== undefined && y) return moment({ year: y, month: m - 1, date: d });
      const [y2, m2, d2] = parts.map(Number);
      if (y2 && m2 !== undefined && d2) return moment({ year: y2, month: m2 - 1, date: d2 });
      if (parts[0].length === 4) {
        return moment(str.substring(0, 10), "YYYY-MM-DD", true);
      }
    }
  }
  const m = moment(str, ["DD-MM-YYYY", "YYYY-MM-DD", "DD/MM/YYYY"], true);
  return m.isValid() ? m : null;
};

const getObligationName = (item) =>
  item?.o_title ??
  item?.obligation_title ??
  item?.obligation_name ??
  item?.compliance_name ??
  item?.clause_name ??
  item?.report_number ??
  (item ? String(item) : "—");

function getEffectiveStatus(item) {
  const raw = (item?.status ?? item?.user_status ?? item?.admin_status ?? "").toString().trim();
  if (!raw) return "";
  const lower = raw.toLowerCase();
  if (lower === "not yet due") return "Not Yet Due";
  if (lower === "complied" || lower === "complied before due date" || lower === "complied after due date") return "Completed";
  if (lower === "not complied") return "Inactive";
  if (lower === "overdue" || lower === "over due") return "Over Due";
  if (lower === "due") return "Due";
  if (lower === "in progress") return "In Progress";
  if (lower === "not applicable") return "Archived";
  if (lower === "delayed complied" || lower === "delaye complied" || lower === "draft") return "Draft";
  return raw;
}

function getDisplayStatus(item) {
  const fromStatus = getEffectiveStatus(item);
  if (fromStatus) return fromStatus;
  if ((item?.over_due ?? 0) > 0) return "Over Due";
  if ((item?.due ?? 0) > 0) return "Due";
  if ((item?.not_yet_due ?? 0) > 0) return "Not Yet Due";
  if ((item?.in_progress ?? 0) > 0) return "In Progress";
  if ((item?.completed ?? 0) > 0 || item?.complied_before_due_date || item?.complied_after_due_date) return "Completed";
  if ((item?.inactive ?? 0) > 0 || item?.not_complied) return "Inactive";
  if ((item?.archived ?? 0) > 0 || item?.not_applicable) return "Archived";
  if ((item?.draft ?? 0) > 0 || item?.delayed_complied) return "Draft";
  return "";
}

const MAX_LOAD_RETRIES = 20;
const LOAD_RETRY_MS = 400;

const InstanceObligationTask = ({ isAuthenticated, authLoading }) => {
  const isMountedRef = useRef(true);
  const [loading, setLoading] = useState(false);
  const [rawData, setRawData] = useState([]);
  const [calendarValue, setCalendarValue] = useState(moment());
  const [retryTick, setRetryTick] = useState(0);
  const showFull = false;

  const companyId = localStorage.getItem("company_selected");
  const teamId = localStorage.getItem("team_selected_id");

  const loadedMonthRef = useRef(null);
  /** Prevents duplicate list-instance-obligation calls when useEffect and Calendar onSelect both fire for the same month. */
  const inFlightMonthKeyRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || (companyId && teamId)) return;
    if (retryTick >= MAX_LOAD_RETRIES) return;
    const timer = setTimeout(() => setRetryTick((prev) => prev + 1), LOAD_RETRY_MS);
    return () => clearTimeout(timer);
  }, [isAuthenticated, companyId, teamId, retryTick]);

  const loadData = useCallback((targetDate) => {
    if (!isAuthenticated || !companyId || !teamId) return;
    const target = targetDate && typeof targetDate.clone === "function" ? targetDate.clone() : moment();
    const monthStart = target.clone().startOf("month");
    const monthKey = monthStart.format("YYYY-MM");
    if (inFlightMonthKeyRef.current === monthKey) {
      return;
    }
    inFlightMonthKeyRef.current = monthKey;

    const startDate = monthStart.format("DD-MM-YYYY");
    const endDate = target.clone().endOf("month").format("DD-MM-YYYY");
    setLoading(true);
    listInstanceObligationFunc({
      company: parseInt(companyId, 10),
      team: parseInt(teamId, 10),
      start_date: startDate,
      end_date: endDate,
    })
      .then((res) => {
        if (!isMountedRef.current) return;
        const payload = res?.data;
        if (payload?.statuscode === 200) {
          const arr = Array.isArray(payload?.data) ? payload.data : [];
          setRawData(arr);
          loadedMonthRef.current = monthStart;
        } else {
          setRawData([]);
        }
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setRawData([]);
        message.error("Failed to load data.");
      })
      .finally(() => {
        if (inFlightMonthKeyRef.current === monthKey) {
          inFlightMonthKeyRef.current = null;
        }
        if (isMountedRef.current) {
          setLoading(false);
        }
      });
  }, [isAuthenticated, companyId, teamId]);

  useEffect(() => {
    if (!isAuthenticated || !companyId || !teamId) {
      setRawData([]);
      return;
    }
    loadData();
  }, [isAuthenticated, companyId, teamId, loadData, retryTick]);

  const calendarList = React.useMemo(() => {
    const resultSet = [];
    if (rawData.length === 0) return resultSet;
    rawData.forEach((ele) => {
      const dueStr = ele.due_date ?? ele.dueDate;
      const m = parseDueDate(dueStr);
      if (!m || !m.isValid()) return;
      const dateKey = m.format("DD MMMM YYYY");
      const dateStr = typeof dueStr === "string" ? dueStr.substring(0, 10) : m.format("YYYY-MM-DD");
      const existing = resultSet.find((item) => item.dateStr === dateStr || item.date === dateKey);
      if (existing) {
        existing.event.push(ele);
      } else {
        resultSet.push({ date: dateKey, dateStr, event: [ele] });
      }
    });
    return resultSet;
  }, [rawData]);

  const itemsForSelectedDay = React.useMemo(() => {
    return rawData.filter((item) => {
      const dueStr = item.due_date ?? item.dueDate;
      const m = parseDueDate(dueStr);
      return m && m.isValid() && m.isSame(calendarValue, "day");
    });
  }, [rawData, calendarValue]);

  const getListData = useCallback(
    (valueStr) => {
      const listData = {
        completed: 0,
        inactive: 0,
        over_due: 0,
        due: 0,
        in_progress: 0,
        not_yet_due: 0,
        archived: 0,
        draft: 0,
      };
      const cellMoment = moment(valueStr, "DD MMMM YYYY", true);
      if (!cellMoment.isValid()) return listData;
      calendarList.forEach((elm) => {
        if (!elm.event?.length) return;
        elm.event.forEach((item) => {
          const m = parseDueDate(item.due_date ?? item.dueDate);
          if (!m || !m.isValid() || !m.isSame(cellMoment, "day")) return;
          /* One obligation → one sidebar bucket (getDisplayStatus). Cell icons used to
           * increment every flag (e.g. over_due AND due), so one row could show two icons
           * but only one left-panel group — now counts match the panel. */
          const display = getDisplayStatus(item);
          if (display === "Completed") listData.completed += 1;
          else if (display === "Inactive") listData.inactive += 1;
          else if (display === "Over Due") listData.over_due += 1;
          else if (display === "Due") listData.due += 1;
          else if (display === "In Progress") listData.in_progress += 1;
          else if (display === "Not Yet Due") listData.not_yet_due += 1;
          else if (display === "Archived") listData.archived += 1;
          else if (display === "Draft") listData.draft += 1;
        });
      });
      return listData;
    },
    [calendarList]
  );

  const buildAgendaStatus = useCallback(() => {
    const all = [];
    const completed = [];
    const inactive = [];
    const over_due = [];
    const due = [];
    const in_progress = [];
    const not_yet_due = [];
    const archived = [];
    const draft = [];
    const pushItem = (arr, item, index, statusLabel) => {
      const name = getObligationName(item);
      const status = statusLabel ?? getEffectiveStatus(item);
      arr.push({
        key: `${item?.id ?? index}-${name}-${index}`,
        name: name && name.length > 60 ? name.substr(0, 60) + "..." : name,
        status: status || "—",
        rawItem: item,
      });
    };
    itemsForSelectedDay.forEach((item, index) => {
      const status = getDisplayStatus(item);
      pushItem(all, item, index, status);
      if (status === "Completed") pushItem(completed, item, index, status);
      if (status === "Inactive") pushItem(inactive, item, index, status);
      if (status === "Over Due") pushItem(over_due, item, index, status);
      if (status === "Due") pushItem(due, item, index, status);
      if (status === "In Progress") pushItem(in_progress, item, index, status);
      if (status === "Not Yet Due") pushItem(not_yet_due, item, index, status);
      if (status === "Archived") pushItem(archived, item, index, status);
      if (status === "Draft") pushItem(draft, item, index, status);
    });
    return {
      all,
      completed,
      inactive,
      over_due,
      due,
      in_progress,
      not_yet_due,
      archived,
      draft,
    };
  }, [itemsForSelectedDay]);

  const agendaStatus = buildAgendaStatus();

  const dateCellRender = useCallback(
    (value) => {
      const valueStr = value.format("DD MMMM YYYY");
      const listData = getListData(valueStr);
      return (
        <div
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setCalendarValue(value.clone());
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setCalendarValue(value.clone());
            }
          }}
          style={{ cursor: "pointer", minHeight: "100%", outline: "none" }}
        >
          <ul className="calendar-event">
          {listData.over_due > 0 || listData.due > 0 ? (
            <BellFilled
              className="text-danger mr-1"
              style={{
                fontSize: "14px",
                fontWeight: "bold",
                position: "absolute",
                bottom: "6px",
                right: "2px",
              }}
            />
          ) : (
            ""
          )}
          <span style={{ fontSize: "13px" }} className="mr-1">
            {listData.completed > 0 && (
              <Tooltip title={"Completed: " + listData.completed}>
                {icons.Completed.task_icon}
              </Tooltip>
            )}
            {listData.inactive > 0 && (
              <Tooltip title={"Inactive: " + listData.inactive}>
                {icons.Inactive.task_icon}
              </Tooltip>
            )}
            {listData.over_due > 0 && (
              <Tooltip title={"Over Due: " + listData.over_due}>{icons["Over Due"].task_icon}</Tooltip>
            )}
            {listData.due > 0 && (
              <Tooltip title={"Due: " + listData.due}>{icons.Due.task_icon}</Tooltip>
            )}
            {listData.in_progress > 0 && (
              <Tooltip title={"In Progress: " + listData.in_progress}>
                {icons["In Progress"].task_icon}
              </Tooltip>
            )}
            {listData.not_yet_due > 0 && (
              <Tooltip title={"Not Yet Due: " + listData.not_yet_due}>
                {icons["Not Yet Due"].task_icon}
              </Tooltip>
            )}
            {listData.archived > 0 && (
              <Tooltip title={"Archived: " + listData.archived}>
                {icons.Archived.task_icon}
              </Tooltip>
            )}
            {listData.draft > 0 && (
              <Tooltip title={"Draft: " + listData.draft}>
                {icons.Draft.task_icon}
              </Tooltip>
            )}
          </span>
        </ul>
        </div>
      );
    },
    [getListData]
  );

  const monthCellRender = useCallback(
    (value) => {
      const valueStr = value.format("DD MMMM YYYY");
      const listData = getListData(valueStr);
      return listData.over_due > 0 || listData.due > 0 ? (
        <ul className="calendar-event">
          <BellFilled
            className="text-danger mr-1"
            style={{
              fontSize: "18px",
              fontWeight: "bold",
              position: "absolute",
              bottom: "6px",
              right: "2px",
            }}
          />
        </ul>
      ) : null;
    },
    [getListData]
  );

  const onSelect = useCallback(
    (value) => {
      if (!loadedMonthRef.current || !value.isSame(loadedMonthRef.current, "month")) {
        loadData(value);
      }
      setCalendarValue(value);
    },
    [loadData]
  );

  const [tabs, setTabs] = useState([{ key: "calendar", label: "Tasks", closable: false, isCalendar: true }]);
  const [activeKey, setActiveKey] = useState("calendar");

  const handleOpenDetail = useCallback((rawItem) => {
    const taskId = rawItem?.id ?? rawItem?.task_id ?? rawItem?.instance_id;
    const reportNumber = rawItem?.report_number ?? "";
    if (!taskId || !reportNumber) return;
    const tabLabel = getObligationName(rawItem) || "Task";
    setTabs((prev) => {
      const existingDetail = prev.find((t) => !t.isCalendar);
      if (existingDetail) {
        const updated = prev.map((t) =>
          t.key === existingDetail.key ? { ...t, label: tabLabel, record: rawItem } : t
        );
        setActiveKey(existingDetail.key);
        return updated;
      }
      const detailKey = "detail";
      const newTabs = [...prev, { key: detailKey, label: tabLabel, closable: true, isCalendar: false, record: rawItem }];
      setActiveKey(detailKey);
      return newTabs;
    });
  }, []);

  const handleCloseDetail = useCallback((targetKey) => {
    setTabs((prev) => prev.filter((t) => t.key !== targetKey));
    setActiveKey("calendar");
  }, []);

  const handleEdit = (targetKey, action) => {
    if (action === "add") return;
    if (action === "remove") handleCloseDetail(targetKey);
  };

  const CollapsePanel = ({ header, icon, dataSource, onOpenDetail }) =>
    dataSource.length > 0 ? (
      <div className="pr-2 mt-2">
        <Collapse className="bg-light p-0" style={{ color: "black" }}>
          <Collapse.Panel
            header={
              <div style={{ fontSize: "14px", fontWeight: "bold", color: "black" }}>
                {icon}
                <span>{header}</span>
              </div>
            }
            key={header}
            className="text-black p-0"
            bodyStyle={{ padding: "0px" }}
          >
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {dataSource.map((entry) => (
                <li key={entry.key} style={{ marginBottom: 6 }}>
                  <a
                    href="#!"
                    onClick={(e) => {
                      e.preventDefault();
                      if (onOpenDetail && entry.rawItem) onOpenDetail(entry.rawItem);
                    }}
                    style={{ color: "#1890ff", fontSize: 13 }}
                  >
                    <Tooltip title={entry.name}>
                      <span>{entry.name}</span>
                    </Tooltip>
                  </a>
                </li>
              ))}
            </ul>
          </Collapse.Panel>
        </Collapse>
      </div>
    ) : null;

  if (!isAuthenticated && !authLoading) return null;

  const statusLegendContent = (
    <span style={{ marginTop: -4, display: "inline-flex", alignItems: "center", gap: 8 }}>
      <Popover
        placement="bottom"
        content={
          <div>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons.Completed.task_icon} Completed
            </p>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons.Inactive.task_icon} Inactive
            </p>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons["Over Due"].task_icon} Over Due
            </p>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons.Due.task_icon} Due
            </p>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons["In Progress"].task_icon} In Progress
            </p>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons["Not Yet Due"].task_icon} Not Yet Due
            </p>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons.Archived.task_icon} Archived
            </p>
            <p className="mr-2 mb-1 d-flex align-items-center" style={{ fontSize: "13px" }}>
              {icons.Draft.task_icon} Draft
            </p>
          </div>
        }
      >
        <span className="mr-2" style={{ fontSize: "13px", cursor: "pointer" }}>
          <FileDoneOutlined className="text-success" style={{ fontSize: "15px", fontWeight: "bold" }} /> Obligation Status
        </span>
      </Popover>
    </span>
  );

  const calendarContent = (
    <div style={{ marginTop: 16 }}>
      <Card className="calendar mb-0">
        <div
          style={{
            display: loading ? "" : "none",
            background: "white",
            height: "100%",
            width: "100%",
            opacity: 0.5,
            zIndex: 9,
            position: "absolute",
            top: 0,
            left: 0,
          }}
        >
          <Spin style={{ paddingTop: "25%", paddingLeft: "46%" }} />
        </div>
        <Row className="position-relative">
        {!showFull && (
          <Col xs={24} sm={24} md={9} lg={7}>
            <div className="mb-3 ml-1" style={{ paddingBottom: "23px" }}>
              <CalendarOutlined style={{ marginRight: 8 }} />
              {calendarValue.format("DD/MM/YYYY")}
            </div>
            <div>
              <CollapsePanel
                header="Completed"
                icon={icons.Completed.task_icon}
                dataSource={agendaStatus.completed}
                onOpenDetail={handleOpenDetail}
              />
              <CollapsePanel
                header="Inactive"
                icon={icons.Inactive.task_icon}
                dataSource={agendaStatus.inactive}
                onOpenDetail={handleOpenDetail}
              />
              <CollapsePanel
                header="Over Due"
                icon={icons["Over Due"].task_icon}
                dataSource={agendaStatus.over_due}
                onOpenDetail={handleOpenDetail}
              />
              <CollapsePanel
                header="Due"
                icon={icons.Due.task_icon}
                dataSource={agendaStatus.due}
                onOpenDetail={handleOpenDetail}
              />
              <CollapsePanel
                header="In Progress"
                icon={icons["In Progress"].task_icon}
                dataSource={agendaStatus.in_progress}
                onOpenDetail={handleOpenDetail}
              />
              <CollapsePanel
                header="Not Yet Due"
                icon={icons["Not Yet Due"].task_icon}
                dataSource={agendaStatus.not_yet_due}
                onOpenDetail={handleOpenDetail}
              />
              <CollapsePanel
                header="Archived"
                icon={icons.Archived.task_icon}
                dataSource={agendaStatus.archived}
                onOpenDetail={handleOpenDetail}
              />
              <CollapsePanel
                header="Draft"
                icon={icons.Draft.task_icon}
                dataSource={agendaStatus.draft}
                onOpenDetail={handleOpenDetail}
              />
            </div>
          </Col>
        )}
        <Col xs={24} sm={24} md={showFull ? 24 : 15} lg={showFull ? 24 : 17} className="text-right">
          <Calendar
            value={calendarValue}
            onSelect={onSelect}
            onPanelChange={(value, _mode) => {
              setCalendarValue(value);
              loadData(value);
            }}
            dateCellRender={dateCellRender}
            monthCellRender={monthCellRender}
            mode="month"
          />
        </Col>
      </Row>
      </Card>
    </div>
  );

  return (
    <div>
      <style>{`.tasks-calendar-tabs .ant-tabs-nav-add { display: none; }`}</style>
      <div className="tasks-calendar-tabs" style={{ padding: "24px", backgroundColor: "#fff" }}>
        <Tabs
          type="editable-card"
          activeKey={activeKey}
          onChange={setActiveKey}
          onEdit={handleEdit}
          style={{ marginBottom: 0 }}
          tabBarStyle={{ marginBottom: 0 }}
          tabBarExtraContent={activeKey === "calendar" ? statusLegendContent : null}
        >
          {tabs.map((tab) => (
            <TabPane key={tab.key} tab={tab.label} closable={tab.closable}>
              {tab.isCalendar ? (
                calendarContent
              ) : (
                <ObligationDetails
                  taskId={tab.record?.id ?? tab.record?.task_id ?? tab.record?.instance_id}
                  reportNumber={tab.record?.report_number}
                  types={tab.record?.types ?? tab.record?.compliance_type ?? "Time Based"}
                  instanceRow={tab.record}
                  setshow={(val) => {
                    if (!val) handleCloseDetail(tab.key);
                  }}
                />
              )}
            </TabPane>
          ))}
        </Tabs>
      </div>
      <style>{`
        .calendar-event .anticon { margin-right: 2px; }
        .calendar .ant-picker-calendar-date { min-height: 90px; }
      `}</style>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
});

export default connect(mapStateToProps)(InstanceObligationTask);
