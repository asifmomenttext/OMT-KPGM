import React, { useEffect, useRef, useState } from "react";
import {
  Table,
  Card,
  Switch,
  Button,
  Row,
  Col,
  Tooltip,
  Input,
  message,
} from "antd";
import { Link } from "react-router-dom";
import {
  PlusCircleOutlined,
  EditOutlined,
  CaretRightOutlined,
  CaretLeftOutlined,
} from "@ant-design/icons";
import AddCompany from "./addUser";
import EditCompany from "./EditUser";
import PropTypes from "prop-types";
import { isCompanyAdminEquivalent } from "../../../utils/roleUtils";
import {
  statusUserUpdate,
  getUserByMail,
} from "../../../apis/dashboard/userManagement";
import {
  listUserCompanyData,
  listUserProjectData,
} from "../../../apis/dashboard/userManagement";
import { connect } from "react-redux";
import ExcelDownload from "../../../components/shared-components/ExcelDownload";
import Company from "./Company";
import Project from "./Project";

const User = ({
  getUserByMail,
  userLoading,
  userDataList,
  statusUserUpdate,
  listUserCompanyData,
  listUserProjectData,
  isAuthenticated,
  authLoading,
  isError,
  isErrorType,
  cerrMessage,
}) => {
  useEffect(() => {
    if (isError && isErrorType === "STATUS_USER_DATA") {
      message.error(cerrMessage);
    }
  }, [isError, isErrorType, cerrMessage]);

  const columns = [
    {
      title: "Sr no",
      dataIndex: "srno",
      innerWidth: "24px",
      key: "srno",
    },
    {
      title: "User",
      dataIndex: "user",
      key: "user",
      sorter: (a, b) => {
        if (a.act === b.user) {
          return 0;
        } else {
          var arr = [a.user, b.user].sort();
          if (arr[0] === a.user) {
            return 1;
          } else {
            return -1;
          }
        }
      },
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      sorter: (a, b) => {
        if (a.act === b.email) {
          return 0;
        } else {
          var arr = [a.email, b.email].sort();
          if (arr[0] === a.email) {
            return 1;
          } else {
            return -1;
          }
        }
      },
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Company",
      dataIndex: "company",
      key: "company",
      sorter: (a, b) => {
        if (a.act === b.company) {
          return 0;
        } else {
          var arr = [a.company, b.company].sort();
          if (arr[0] === a.company) {
            return 1;
          } else {
            return -1;
          }
        }
      },
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Team Details",
      dataIndex: "project",
      key: "project",
      sorter: (a, b) => {
        if (a.act === b.project) {
          return 0;
        } else {
          var arr = [a.project, b.project].sort();
          if (arr[0] === a.project) {
            return 1;
          } else {
            return -1;
          }
        }
      },
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Created On",
      dataIndex: "created_on",
      key: "created_on",
      sorter: (a, b) => {
        if (a.act === b.created_on) {
          return 0;
        } else {
          var arr = [a.created_on, b.created_on].sort();
          if (arr[0] === a.created_on) {
            return 1;
          } else {
            return -1;
          }
        }
      },
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
    },
    {
      title: "Action",
      dataIndex: "action",
      key: "x",
    },
  ];

  const [userData, setuserData] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalVisibleedit, setModalVisibleedit] = useState(false);
  const [modalVisibleCompany, setModalVisibleCompany] = useState(false);
  const [modalVisibleProject, setModalVisibleProject] = useState(false);
  const [searchData, setsearchData] = useState([]);
  const [search, setsearch] = useState("");

  useEffect(() => {
    if (!userLoading && userDataList.length > 0) {
      var result = [];
      userDataList.forEach((element, index) => {
        result.push({
          key: index + 1,
          srno: index + 1,
          user: element.name === null ? "" : element.name,
          created_on:
            element.created_on.substr(0, 10).split("-").reverse().join("-") +
            " " +
            element.created_on.substr(11, 5),
          email: element.email,
          company: (
            <Link
              to="#!"
              onClick={(e) => {
                listUserCompanyData(element.email);
                setModalVisibleCompany(true);
              }}
            >
              View
            </Link>
          ),
          project: (
            <Link
              to="#!"
              onClick={(e) => {
                listUserProjectData(element.email);
                setModalVisibleProject(true);
              }}
            >
              View
            </Link>
          ),
          status: (
            <Switch
              checked={element.status}
              onClick={(e) => {
                statusUserUpdate(element.id, !element.status);
              }}
            />
          ),
          action: (
            <Tooltip title="Edit">
              <Link to="#!">
                <EditOutlined
                  className="text-success"
                  onClick={(e) => {
                    setModalVisibleedit(true);
                    getUserByMail(element.email);
                  }}
                />
              </Link>
            </Tooltip>
          ),
        });
      });
      setsearch("");
      setuserData(result);
    } else {
      setsearch("");
      setuserData([]);
    }
  }, [
    userDataList,
    userLoading,
    statusUserUpdate,
    getUserByMail,
    modalVisibleCompany,
    listUserCompanyData,
    listUserProjectData,
  ]);

  useEffect(() => {
    var result = userData;
    if (search !== "" && search !== null && userData !== null) {
      result = userData.filter(
        (item) =>
          item.user.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
          item.email.toLowerCase().indexOf(search.toLowerCase()) > -1
      );
    }
    setsearchData(result);
  }, [search, userData]);
  const inputRef = useRef(null);
  const [showScrollL, setshowScrollL] = useState(false);
  const [showScrollR, setshowScrollR] = useState(true);

  if (isAuthenticated && !authLoading) {
    if (
      localStorage.getItem("role") === "PROJECT-ADMIN" ||
      isCompanyAdminEquivalent(localStorage.getItem("role")) ||
      localStorage.getItem("role") === "CUSTOM-USER" ||
      localStorage.getItem("role") === "USER"
    ) {
      window.location.href = "/auth";
    }
  }

  //download code
  const downloadColumns = ["Srno", "Name", "Email", "Created On"];
  const [downloadData, setdownloadData] = useState([]);
  useEffect(() => {
    setdownloadData(
      userDataList
        .filter((ele) => ele.status === true)
        .map((ele, index) => {
          return {
            Srno: index + 1,
            Name: ele.name,
            Email: ele.email,
            "Created On":
              ele.created_on.substr(0, 10).split("-").reverse().join("-") +
              " " +
              ele.created_on.substr(11, 5),
          };
        })
    );
  }, [userDataList]);

  return (
    <div>
      <Card>
        <Row>
          <Col sm={8} md={6} lg={5} className="text-left mb-3">
            <Input
              placeholder="Search"
              value={search}
              onChange={(e) => setsearch(e.target.value)}
            />
          </Col>
          <Col sm={16} md={18} lg={19} className="text-right mb-3">
            <ExcelDownload
              columns={downloadColumns}
              dataSet1={downloadData}
              filename="Active Users"
            />
            <Button
              type="primary ml-2"
              icon={<PlusCircleOutlined />}
              onClick={(e) => setModalVisible(true)}
            >
              Add User
            </Button>
          </Col>
          <Col sm={24} md={24} lg={24}>
            {" "}
            <Table
              className="border"
              columns={columns}
              ref={inputRef}
              dataSource={searchData ?? []}
              scroll={{ x: 1100 }}
            />
            <Button
              type="primary"
              style={{
                position: "absolute",
                top: "60px",
                right: "0",
                borderRadius: "0px",
                opacity: "0.7",
                padding: "3px 1px 1px 3px",
                zIndex: "997",
                display: showScrollL ? "none" : "",
              }}
              onClick={(e) => {
                var content =
                  inputRef.current.children[0].children[0].children[0]
                    .children[0].children[0];
                content.scrollLeft += 250;
                if (
                  Math.floor(content.scrollWidth - content.scrollLeft) <=
                  content.offsetWidth
                ) {
                  setshowScrollL(true);
                } else {
                  setshowScrollL(false);
                }
                if (content.scrollLeft !== 0) {
                  setshowScrollR(false);
                } else {
                  setshowScrollR(true);
                }
              }}
            >
              <CaretRightOutlined style={{ fontSize: "16px" }} />
            </Button>
            <Button
              type="primary"
              style={{
                position: "absolute",
                top: "60px",
                left: "0",
                borderRadius: "0px",
                opacity: "0.7",
                padding: "3px 1px 1px 3px",
                zIndex: "997",
                display: showScrollR ? "none" : "",
              }}
              onClick={(e) => {
                var content =
                  inputRef.current.children[0].children[0].children[0]
                    .children[0].children[0];
                content.scrollLeft -= 250;
                if (content.scrollLeft !== 0) {
                  setshowScrollR(false);
                } else {
                  setshowScrollR(true);
                }
                if (
                  Math.floor(content.scrollWidth - content.scrollLeft) <=
                  content.offsetWidth
                ) {
                  setshowScrollL(true);
                } else {
                  setshowScrollL(false);
                }
              }}
            >
              <CaretLeftOutlined style={{ fontSize: "16px" }} />
            </Button>
          </Col>
        </Row>
      </Card>
      <AddCompany visible={modalVisible} cancel={setModalVisible} />
      <EditCompany visible={modalVisibleedit} cancel={setModalVisibleedit} />
      <Company visible={modalVisibleCompany} cancel={setModalVisibleCompany} />
      <Project visible={modalVisibleProject} cancel={setModalVisibleProject} />
    </div>
  );
};

User.propTypes = {
  listUserCompanyData: PropTypes.func,
  listUserProjectData: PropTypes.func,
  getUserByMail: PropTypes.func,
  statusUserUpdate: PropTypes.func,
  authLoading: PropTypes.bool,
  isAuthenticated: PropTypes.bool,
  userLoading: PropTypes.bool,
  userDataList: PropTypes.array,
  isError: PropTypes.bool,
  isErrorType: PropTypes.string,
  cerrMessage: PropTypes.string,
};
const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
  userLoading: state.userManagement.loading,
  userDataList: state.userManagement.data,
  isError: state.userManagement.isError,
  isErrorType: state.userManagement.isErrorType,
  cerrMessage: state.userManagement.errMessage,
});
export default connect(mapStateToProps, {
  statusUserUpdate,
  getUserByMail,
  listUserCompanyData,
  listUserProjectData,
})(User);
