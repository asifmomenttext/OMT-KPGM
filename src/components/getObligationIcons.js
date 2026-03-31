import {
  FileDoneOutlined,
  FileExcelOutlined,
  AuditOutlined,
  ExceptionOutlined,
  FileSyncOutlined,
  FileSearchOutlined,
  FileProtectOutlined,
  FileUnknownOutlined,
} from "@ant-design/icons";

const completedIcon = (
  <FileProtectOutlined
    className=""
    style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "rgb(0, 154, 68)" }}
  />
);
const inactiveIcon = (
  <FileExcelOutlined
    className=""
    style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "#DC143C" }}
  />
);
const overDueIcon = (
  <AuditOutlined
    className=""
    style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "#EF0107" }}
  />
);
const archivedIcon = (
  <FileUnknownOutlined
    className=""
    style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "#006241" }}
  />
);

const icons = {
  Complied: { task_icon: completedIcon },
  "Complied on due date": { task_icon: completedIcon },
  "Complied after due date": { task_icon: completedIcon },
  "Not Complied": { task_icon: inactiveIcon },
  Overdue: { task_icon: overDueIcon },
  "Over Due": { task_icon: overDueIcon },
  Due: {
    task_icon: (
      <ExceptionOutlined
        className=""
        style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "rgb(246, 141, 46)" }}
      />
    ),
  },
  "In Progress": {
    task_icon: (
      <FileSyncOutlined
        className=""
        style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "rgb(62, 121, 247)" }}
      />
    ),
  },
  "Not yet due": {
    task_icon: (
      <FileSearchOutlined
        className=""
        style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "#7B68EE" }}
      />
    ),
  },
  "Not Yet Due": {
    task_icon: (
      <FileSearchOutlined
        className=""
        style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "#7B68EE" }}
      />
    ),
  },
  "Not Applicable": { task_icon: archivedIcon },
  Completed: { task_icon: completedIcon },
  Inactive: { task_icon: inactiveIcon },
  Archived: { task_icon: archivedIcon },
  Draft: {
    task_icon: (
      <FileDoneOutlined
        className=""
        style={{ marginRight: "2px", fontSize: "14px", fontWeight: "bold", color: "#8c8c8c" }}
      />
    ),
  },
};

export default icons;
