import {
  FolderAddOutlined,
  FileDoneOutlined,
  FileExcelOutlined,
  AuditOutlined,
  ExceptionOutlined,
  FileSyncOutlined,
  FileSearchOutlined,
  FileProtectOutlined,
  FileUnknownOutlined,
} from "@ant-design/icons";
import { Tooltip } from "antd";

let icons = {
  Complied: {
    icon: (
      <FileDoneOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "rgb(0, 154, 68)",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Complied"}>
        <FileDoneOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "rgb(0, 154, 68)",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FileDoneOutlined className="mr-1" />,
    icon_color: (
      <FileDoneOutlined
        style={{ color: "rgb(0, 154, 68)", fontSize: "12px" }}
      />
    ),
    color: "rgb(0, 154, 68)",
    task_icon: (
      <FileDoneOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "rgb(0, 154, 68)",
        }}
      />
    ),
  },
  "Complied on due date": {
    icon: (
      <FileProtectOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "rgb(0, 154, 68)",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Complied before due date"}>
        <FileProtectOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "rgb(0, 154, 68)",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FileProtectOutlined className="mr-1" />,
    icon_color: (
      <FileProtectOutlined
        style={{ color: "rgb(0, 154, 68)", fontSize: "12px" }}
      />
    ),
    color: "rgb(0, 154, 68)",
    task_icon: (
      <FileProtectOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "rgb(0, 154, 68)",
        }}
      />
    ),
  },
  "Complied after due date": {
    icon: (
      <FileProtectOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "#EF0107",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Complied after due date"}>
        <FileProtectOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "#EF0107",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FileProtectOutlined className="mr-1" />,
    icon_color: (
      <FileProtectOutlined style={{ color: "#EF0107", fontSize: "12px" }} />
    ),
    color: "#EF0107",
    task_icon: (
      <FileProtectOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "#EF0107",
        }}
      />
    ),
  },
  "Not Complied": {
    icon: (
      <FileExcelOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "#DC143C",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Not Complied"}>
        <FileExcelOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "#DC143C",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FileExcelOutlined className="mr-1" />,
    icon_color: (
      <FileExcelOutlined style={{ color: "#DC143C", fontSize: "12px" }} />
    ),
    color: "#DC143C",
    task_icon: (
      <FileExcelOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "#DC143C",
        }}
      />
    ),
  },
  Overdue: {
    icon: (
      <AuditOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "#EF0107",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Overdue"}>
        <AuditOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "#EF0107",
          }}
        />
      </Tooltip>
    ),
    icon_white: <AuditOutlined className="mr-1" />,
    icon_color: (
      <AuditOutlined style={{ color: "#EF0107", fontSize: "12px" }} />
    ),
    color: "#EF0107",
    task_icon: (
      <AuditOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "#EF0107",
        }}
      />
    ),
  },
  Due: {
    icon: (
      <ExceptionOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "rgb(246, 141, 46)",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Due"}>
        <ExceptionOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "rgb(246, 141, 46)",
          }}
        />
      </Tooltip>
    ),
    icon_white: <ExceptionOutlined className="mr-1" />,
    icon_color: (
      <ExceptionOutlined
        style={{ color: "rgb(246, 141, 46)", fontSize: "12px" }}
      />
    ),
    color: "rgb(246, 141, 46)",
    task_icon: (
      <ExceptionOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "rgb(246, 141, 46)",
        }}
      />
    ),
  },
  "In Progress": {
    icon: (
      <FileSyncOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "rgb(62, 121, 247)",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"In Progress"}>
        <FileSyncOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "rgb(62, 121, 247)",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FileSyncOutlined className="mr-1" />,
    icon_color: (
      <FileSyncOutlined
        style={{ color: "rgb(62, 121, 247)", fontSize: "12px" }}
      />
    ),
    color: "rgb(62, 121, 247)",
    task_icon: (
      <FileSyncOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "rgb(62, 121, 247)",
        }}
      />
    ),
  },
  "Not yet due": {
    icon: (
      <FileSearchOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "#7B68EE",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Not yet due"}>
        <FileSearchOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "#7B68EE",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FileSearchOutlined className="mr-1" />,
    icon_color: (
      <FileSearchOutlined style={{ color: "#7B68EE", fontSize: "12px" }} />
    ),
    color: "#7B68EE",
    task_icon: (
      <FileSearchOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "#7B68EE",
        }}
      />
    ),
  },
  "Not Applicable": {
    icon: (
      <FileUnknownOutlined
        className="mr-1"
        style={{
          fontSize: "17px",
          fontWeight: "500",
          color: "#006241",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Not Applicable"}>
        <FileUnknownOutlined
          className="mr-1"
          style={{
            fontSize: "14px",
            fontWeight: "500",
            color: "#006241",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FileUnknownOutlined className="mr-1" />,
    icon_color: (
      <FileUnknownOutlined style={{ color: "#006241", fontSize: "12px" }} />
    ),
    color: "#006241",
    task_icon: (
      <FileUnknownOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "#006241",
        }}
      />
    ),
  },
  Total: {
    icon: (
      <FolderAddOutlined
        className="mr-1 ml-1"
        style={{
          fontSize: "18px",
          fontWeight: "bold",
          color: "rgb(0, 51, 141)",
        }}
      />
    ),
    icon_report: (
      <Tooltip title={"Total"}>
        <FolderAddOutlined
          className="mr-1 ml-1"
          style={{
            fontSize: "14px",
            fontWeight: "bold",
            color: "rgb(0, 51, 141)",
          }}
        />
      </Tooltip>
    ),
    icon_white: <FolderAddOutlined className="mr-1 ml-1" />,
    icon_color: (
      <FolderAddOutlined
        style={{ color: "rgb(0, 51, 141)", fontSize: "12px" }}
      />
    ),
    color: "rgb(0, 51, 141)",
    task_icon: (
      <FolderAddOutlined
        className=""
        style={{
          marginRight: "2px",
          fontSize: "14px",
          fontWeight: "bold",
          color: "rgb(0, 51, 141)",
        }}
      />
    ),
  },
};

export default icons;
