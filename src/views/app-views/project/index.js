import React, { useEffect, useRef, useState } from "react";
import {
  Table,
  Card,
  Switch,
  Button,
  Row,
  Col,
  Tooltip,
  Select,
  // Input,
  message,
  Popconfirm,
} from "antd";
import {
  PlusCircleOutlined,
  CaretRightOutlined,
  CaretLeftOutlined,
  UploadOutlined,
  EditOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import PropTypes from "prop-types";
// import EditCompany from "./EditProject";
import store from "../../../redux/store";
import {
  applySettingsCompanySelection,
  getSettingsCompanySelectOptions,
} from "../../../utils/roleUtils";
import { tableRange } from "../DynamicFilter/columns";
import {
  BACKEND_URL_2,
  EDIT_PROJECT_DATA,
  LOADING_FALSE_PROJECT,
  LOADING_TRUE_PROJECT,
} from "../../../actions/types";
import {
  deactivateProject,
  getProjectListFunc,
} from "../../../apis/dashboard/project";
import { connect } from "react-redux";
import AddHierarchy from "./addHierarchy";
import EditHierarchy from "./editHierarchy";
import BulkUpload from "./BulkUpload";
import PaginationDropdown from "../DynamicFilter/pagination";
import { Link } from "react-router-dom/cjs/react-router-dom.min";
import {
  deactivateProjectByIdFunc,
  getUserHierarchyFunc,
  updateHierarchFunc,
  updateHierarchTaskFunc,
} from "apis/dashboard/hierarchy";
import { checkProgressDetails } from "apis/login/user";
const { Option } = Select;

function getParentHeaderToCurrentTitleMap(data, targetUuid) {
  data = data.map((item) => ({
    ...item,
    header: item.header === "" ? "Subsidiary" : item.header,
  }));
  const nodeMap = new Map();
  const result = {};

  // Create a map for quick lookup
  data.forEach((item) => nodeMap.set(item.uuid, item));

  // Start from the target node and traverse up the hierarchy
  let current = nodeMap.get(targetUuid);
  while (current && current.parent) {
    const parent = nodeMap.get(
      // eslint-disable-next-line no-loop-func
      data.find((item) => item.id === current.parent)?.uuid
    );
    if (parent && parent.header) {
      result[parent.header] = current.title;
    }
    current = parent;
  }

  return result;
}

const Project = ({
  deactivateProject,
  companyList,
  companyLoading,
  projectLoading,
  isAuthenticated,
  authLoading,
  disError,
  disErrorType,
  derrMessage,
  companyRole,
  activeProcesses,
  checkProgressDetails,
}) => {
  const columns = [
    {
      title: "Subsidiary",
      dataIndex: "Subsidiary",
      key: "Subsidiary",
    },
    {
      title: "Division",
      dataIndex: "Division",
      key: "Division",
    },
    {
      title: "Sub Division",
      dataIndex: "SubDivision",
      key: "SubDivision",
    },
    {
      title: "Location",
      dataIndex: "Location",
      key: "Location",
    },
    {
      title: "Sub Location",
      dataIndex: "SubLocation",
      key: "SubLocation",
    },
    {
      title: "Function",
      dataIndex: "Function",
      key: "Function",
    },
    {
      title: "Sub Function",
      dataIndex: "SubFunction",
      key: "SubFunction",
    },
    {
      title: "Legal Admin",
      dataIndex: "Division_admin",
      key: "Division_admin",
      sorter: (a, b) => {
        if (a.act === b.Division_admin) {
          return 0;
        } else {
          var arr = [a.Division_admin, b.Division_admin].sort();
          if (arr[0] === a.Division_admin) {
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

  const [projectData, setprojectData] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [bulkUploadModal, setbulkUploadModal] = useState(false);
  const [modalVisibleedit, setModalVisibleedit] = useState(false);
  const [loading, setloading] = useState(false);
  const [searchData, setsearchData] = useState([]);
  const [search, setsearch] = useState("");
  const selectedRangeRef = useRef([0, tableRange]);
  const setselectedRange = (e) => {
    selectedRangeRef.current = e;
  };
  const [totalRange, settotalRange] = useState(5000);
  const [rangeSelected, setrangeSelected] = useState(tableRange);
  useEffect(() => {
    setrangeSelected(tableRange);
    // checkProgressDetails();
  }, [checkProgressDetails]);

  const resetListData = useRef(null);
  const updateListData = () => {
    setloading(true);
    // setcomplianceMasterList([]);
    const company_id = store.getState().auth.data.company_id;
    const company = localStorage.getItem("company_selected");
    getProjectListFunc({
      company_id: company_id,
      company: company,
      showAdmin: true,
    }).then((res) => {
      if (res !== null) {
        if (res.statuscode === 200) {
          setProjectList(res.data);
          // setcomplianceMasterList(res.data);
          settotalRange(res.total);
        } else {
          // setcomplianceMasterList([]);
          setProjectList([]);
          settotalRange(0);
        }
      }
      setloading(false);
    });
  };

  resetListData.current = () => {
    updateListData();
  };

  const [listCompany, setListCompany] = useState({});
  const [singleCompany, setsingleCompany] = useState(null);
  const [singleDivision, setsingleDivision] = useState(null);
  const [listCompanyData, setListCompanyData] = useState([]);
  const [projectList, setProjectList] = useState([]);

  useEffect(() => {
    if (activeProcesses.update_user_hierarchy && singleCompany !== null) {
      let list = activeProcesses.update_user_hierarchy.filter(
        (item) =>
          item.company === singleCompany.id &&
          item.task_type === "UPDATE_USER_HIERARCHY" &&
          item.update_user_hierarchy.isUploading
      );
      if (list.length > 0) {
        handleLoadProcess({
          company: localStorage.getItem("company_selected"),
          task_type: "UPDATE_USER_HIERARCHY",
          tracking_id: list[0].tracking_id,
        });
      }
    }
  }, [activeProcesses, singleCompany]);

  useEffect(() => {
    if (singleCompany !== null) {
      setloading(true);
      const company_id = store.getState().auth.data.company_id;
      const company = localStorage.getItem("company_selected");
      getProjectListFunc({
        company_id: company_id,
        company: company,
        showAdmin: true,
      }).then((res) => {
        if (res !== null) {
          if (res.statuscode === 200) {
            setProjectList(res.data);
            // setcomplianceMasterList(res.data);
            settotalRange(res.total);
          } else {
            setProjectList([]);
            // setcomplianceMasterList([]);
            settotalRange(0);
          }
        }
        setloading(false);
      });
      return () => {
        setloading(false);
      };
    }
  }, [singleCompany]);

  useEffect(() => {
    if (companyLoading) return;
    const sessionRole = localStorage.getItem("role");
    const result = getSettingsCompanySelectOptions(companyList || [], sessionRole);
    setListCompanyData(result);
    applySettingsCompanySelection(result, setListCompany);
  }, [companyList, companyLoading]);

  const listCompDataSingle = useRef(null);
  listCompDataSingle.current = () => {
    if (Object.keys(listCompany).length > 0) {
      let data = companyList.filter(
        (ele) => ele.id === parseInt(listCompany.key)
      );
      if (data.length > 0) {
        getUserHierarchyFunc({
          company: data[0].id,
          is_shorter: false,
        }).then((res) => {
          if (res !== null) {
            if (res.data.statuscode === 200) {
              data[0].entity_meta = res.data.entity_meta;
              setsingleCompany(data[0]);
            } else {
              setsingleCompany(null);
            }
          }
        });
      } else {
        setsingleCompany(null);
      }
    } else {
      setsingleCompany(null);
    }
  };

  useEffect(() => {
    if (!modalVisibleedit) {
      setsingleDivision(null);
    }
  }, [modalVisibleedit]);

  useEffect(() => {
    listCompDataSingle.current();
  }, [listCompany]);

  useEffect(() => {
    var result = projectData;
    if (search !== "" && search !== null && projectData !== null) {
      result = projectData.filter(
        (item) =>
          item.Division.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
          item.Division_admin.toLowerCase().indexOf(search.toLowerCase()) >
            -1 ||
          item.Location.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
          item.SubDivision.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
          item.SubLocation.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
          item.Function.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
          item.SubFunction.toLowerCase().indexOf(search.toLowerCase()) > -1
      );
    }
    setsearchData(result);
  }, [search, projectData]);

  useEffect(() => {
    if (!loading && projectList.length > 0 && singleCompany !== null) {
      var result = [];
      projectList.forEach((element, index) => {
        let colData = getParentHeaderToCurrentTitleMap(
          singleCompany.entity_meta,
          element.div_meta
        );
        result.push({
          key: index + 1,
          srno: index + 1,
          Division_name: element.div_data.name,
          created_on:
            element.div_data.created_at
              .substring(0, 10)
              .split("-")
              .reverse()
              .join("-") +
            " " +
            element.div_data.created_at.substring(11, 16),
          Division_admin: element.legal_admin
            ? element.legal_admin[0].user_email
            : "",
          // Subsidiary: element.subsidiary,
          ps: element.plant_store,
          tag: element.tag,
          Subsidiary: colData["Subsidiary"] ? (
            colData["Subsidiary"].length > 20 ? (
              <Tooltip title={colData["Subsidiary"]}>
                {colData["Subsidiary"].slice(0, 20) + "..."}
              </Tooltip>
            ) : (
              colData["Subsidiary"]
            )
          ) : (
            ""
          ),
          Division: colData["Division"] ? (
            colData["Division"].length > 20 ? (
              <Tooltip title={colData["Division"]}>
                {colData["Division"].slice(0, 20) + "..."}
              </Tooltip>
            ) : (
              colData["Division"]
            )
          ) : (
            ""
          ),
          SubDivision: colData["Sub Division"] ? (
            colData["Sub Division"].length > 20 ? (
              <Tooltip title={colData["Sub Division"]}>
                {colData["Sub Division"].slice(0, 20) + "..."}
              </Tooltip>
            ) : (
              colData["Sub Division"]
            )
          ) : (
            ""
          ),
          Location: colData["Location"] ? (
            colData["Location"].length > 20 ? (
              <Tooltip title={colData["Location"]}>
                {colData["Location"].slice(0, 20) + "..."}
              </Tooltip>
            ) : (
              colData["Location"]
            )
          ) : (
            ""
          ),
          SubLocation: colData["Sub Location"] ? (
            colData["Sub Location"].length > 20 ? (
              <Tooltip title={colData["Sub Location"]}>
                {colData["Sub Location"].slice(0, 20) + "..."}
              </Tooltip>
            ) : (
              colData["Sub Location"]
            )
          ) : (
            ""
          ),
          Function: colData["Function"] ? (
            colData["Function"].length > 20 ? (
              <Tooltip title={colData["Function"]}>
                {colData["Function"].slice(0, 20) + "..."}
              </Tooltip>
            ) : (
              colData["Function"]
            )
          ) : (
            ""
          ),
          SubFunction: colData["Sub Function"] ? (
            colData["Sub Function"].length > 20 ? (
              <Tooltip title={colData["Sub Function"]}>
                {colData["Sub Function"].slice(0, 20) + "..."}
              </Tooltip>
            ) : (
              colData["Sub Function"]
            )
          ) : (
            ""
          ),
          status: (
            <Popconfirm
              title={
                <span>
                  This will remove the mapping from all <br /> the compliances
                  for current division
                </span>
              }
              onConfirm={(e) => {
                deactivateProjectByIdFunc({
                  company: localStorage.getItem("company_selected"),
                  division: element.division,
                  status: !element.div_data.status,
                  div_meta: element.div_meta,
                }).then((res) => {
                  if (res !== null) {
                    if (res.data.statuscode === 200) {
                      resetListData.current();
                      message.success(res.data.message);
                    } else {
                      message.error(res?.data?.message || "Server Error");
                    }
                  }
                });
              }}
              okText="Yes"
              cancelText="No"
            >
              <Switch checked={element.div_data.status} />
            </Popconfirm>
          ),
          action: (
            <Tooltip title="Edit">
              <Link to="#!">
                <EditOutlined
                  className="text-success"
                  onClick={async (e) => {
                    await store.dispatch({
                      type: EDIT_PROJECT_DATA,
                      payload: {},
                    });
                    await store.dispatch({
                      type: EDIT_PROJECT_DATA,
                      payload: element,
                    });
                    setModalVisibleedit(true);
                    setsingleDivision(element);
                  }}
                />
              </Link>
            </Tooltip>
          ),
        });
      });
      setsearch("");
      setprojectData(result);
    } else {
      setsearch("");
      setprojectData([]);
    }
  }, [projectList, deactivateProject, singleCompany, loading]);

  const inputRef = useRef(null);
  const [showScrollL, setshowScrollL] = useState(false);
  const [showScrollR, setshowScrollR] = useState(true);
  const [uploading, setuploading] = useState(false);

  if (isAuthenticated && !authLoading) {
    if (companyRole === null) {
      if (
        localStorage.getItem("role") === "CUSTOM-USER" ||
        localStorage.getItem("role") === "USER"
      ) {
        window.location.href = "/app";
      }
    } else {
      if (
        companyRole === "PROJECT-ADMIN" ||
        companyRole === "CUSTOM-USER" ||
        companyRole === "USER"
      ) {
        window.location.href = "/app";
      }
    }
  }

  const handleLoadProcess = (value) => {
    setuploading(true);
    let recursive = (value) => {
      setuploading(true);
      updateHierarchTaskFunc(value).then((res) => {
        if (res !== null) {
          if (res?.data?.statuscode === 200) {
            if (res?.data?.isUploading === true) {
              setTimeout(() => {
                recursive(value);
              }, 3000);
            } else {
              if (res?.data?.isError === true) {
                message.error(res?.data?.message);
                setuploading(false);
                if (res.data.hasOwnProperty("url")) {
                  if (res?.data?.url !== "") {
                    let req = new XMLHttpRequest();
                    const base = (BACKEND_URL_2 || "").replace(/\/$/, "");
                    const url = res.data.url;
                    const fullUrl = url.startsWith("http") ? url : `${base}${url.startsWith("/") ? url : `/${url}`}`;
                    req.open("GET", fullUrl, true);
                    req.setRequestHeader(
                      "Authorization",
                      localStorage.getItem("token")
                    );
                    req.responseType = "blob";
                    req.onload = function (event) {
                      var blob = req.response;
                      var link = document.createElement("a");
                      link.href = window.URL.createObjectURL(blob);
                      link.download = "errorlog.txt";
                      link.click();
                    };
                    req.send();
                  }
                }
              } else {
                message.success(res?.data?.message);
              }
              setuploading(false);
            }
          } else {
            message.error(res?.data?.message || "Something went wrong");
            setuploading(false);
          }
        }
      });
    };
    recursive(value);
  };

  const updateHierarch = () => {
    setuploading(true);
    let recursive = (value) => {
      updateHierarchTaskFunc(value).then((res) => {
        if (res !== null) {
          if (res?.data?.statuscode === 200) {
            if (res?.data?.isUploading === true) {
              setTimeout(() => {
                recursive(value);
              }, 3000);
            } else {
              if (res?.data?.isError === true) {
                message.error(res?.data?.message);
                setuploading(false);
                if (res.data.hasOwnProperty("url")) {
                  if (res?.data?.url !== "") {
                    let req = new XMLHttpRequest();
                    const base = (BACKEND_URL_2 || "").replace(/\/$/, "");
                    const url = res.data.url;
                    const fullUrl = url.startsWith("http") ? url : `${base}${url.startsWith("/") ? url : `/${url}`}`;
                    req.open("GET", fullUrl, true);
                    req.setRequestHeader(
                      "Authorization",
                      localStorage.getItem("token")
                    );
                    req.responseType = "blob";
                    req.onload = function (event) {
                      var blob = req.response;
                      var link = document.createElement("a");
                      link.href = window.URL.createObjectURL(blob);
                      link.download = "errorlog.txt";
                      link.click();
                    };
                    req.send();
                  }
                }
              } else {
                message.success(res?.data?.message);
              }
              setuploading(false);
            }
          } else {
            message.error(res?.data?.message || "Something went wrong");
            setuploading(false);
          }
        }
      });
    };

    updateHierarchFunc({
      company: localStorage.getItem("company_selected"),
      division: null,
      category: "UPDATE_USER_HIERARCHY",
    }).then((res) => {
      if (res !== null) {
        if (res.data.statuscode === 200) {
          recursive({
            company: localStorage.getItem("company_selected"),
            task_type: "UPDATE_USER_HIERARCHY",
            tracking_id: res?.data?.tracking_id,
          });
        } else {
          setuploading(false);
          message.error(res.data.message);
        }
      } else {
        setuploading(false);
      }
    });
  };

  useEffect(() => {
    if (disError && disErrorType === "PROJECT_MANAGEMENT") {
      message.error(derrMessage);
    }
  }, [disError, disErrorType, derrMessage]);

  return (
    <div>
      <Card>
        <Row className="border-bottom pb-0">
          <Col sm={8} md={8} lg={5}>
            <Select
              showSearch
              labelInValue
              loading={companyLoading}
              disabled={companyLoading || listCompanyData.length === 0}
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
                    key: key.key,
                    label: key.value,
                    value: key.key,
                  });
                  localStorage.setItem("company_selected", key.key);
                  localStorage.setItem("company_selected_name", key.value);
                  store.dispatch({
                    type: LOADING_FALSE_PROJECT,
                  });
                  store.dispatch({
                    type: LOADING_TRUE_PROJECT,
                  });
                }}
                filterOption={(input, option) =>
                  option.props.children
                    .toLowerCase()
                    .indexOf(input.toLowerCase()) >= 0
                }
              >
              {listCompanyData.map((item) => (
                <Option key={item.key} value={item.label}>
                  {item.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col className="text-right mb-2 ml-auto ">
            <Tooltip
              title="Apply hierarchy and team management settings across the entity.
          This might take a few minutes."
            >
              <Button
                type="primary mr-2"
                icon={<ReloadOutlined />}
                loading={uploading}
                onClick={(e) => {
                  updateHierarch();
                }}
              >
                Apply
              </Button>
            </Tooltip>
            <Button
              type="primary mr-2"
              icon={<UploadOutlined />}
              onClick={(e) => setbulkUploadModal(true)}
            >
              Bulk Upload
            </Button>
            <Button
              type="primary "
              icon={<PlusCircleOutlined />}
              onClick={(e) => setModalVisible(true)}
            >
              Add Team
            </Button>
          </Col>
        </Row>
        <Row className="mt-3">
          <Col sm={24} md={24} lg={24}>
            <Table
              className="border"
              columns={columns}
              ref={inputRef}
              pagination={false}
              dataSource={searchData ?? []}
              loading={loading && projectLoading}
              scroll={{ x: 1350 }}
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
          <Col sm={24} md={24} lg={24} className="mt-3 mb-2 text-right">
            <PaginationDropdown
              totalRange={totalRange}
              rangeSelected={rangeSelected}
              onRangeChange={(e) => {
                setselectedRange(e);
                updateListData();
              }}
            />
          </Col>
        </Row>
      </Card>
      <AddHierarchy
        visible={modalVisible}
        cancel={setModalVisible}
        selectedValue={singleCompany}
        listProjectApi={resetListData.current}
      />
      <EditHierarchy
        visible={modalVisibleedit}
        cancel={setModalVisibleedit}
        selectedValue={singleCompany}
        singleDivision={singleDivision}
        listProjectApi={resetListData.current}
      />
      <BulkUpload
        visible={bulkUploadModal}
        cancel={setbulkUploadModal}
        hierarchyData={singleCompany?.entity_meta || []}
        selectedValue={singleCompany}
        listProjects={updateListData}
      />
    </div>
  );
};

Project.propTypes = {
  authLoading: PropTypes.bool,
  companyLoading: PropTypes.bool,
  isAuthenticated: PropTypes.bool,
  companyList: PropTypes.array.isRequired,
  deactivateProject: PropTypes.func.isRequired,
  projectLoading: PropTypes.bool.isRequired,
  disError: PropTypes.any,
  disErrorType: PropTypes.any,
  derrMessage: PropTypes.any,
  companyRole: PropTypes.any,
  activeProcesses: PropTypes.any,
};
const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  companyLoading: state.company.loading,
  authLoading: state.auth.loading,
  companyList: state.company.data,
  projectLoading: state.project.loading,
  disError: state.project.disError,
  disErrorType: state.project.disErrorType,
  derrMessage: state.project.derrMessage,
  companyRole: state.auth.companyRole,
  activeProcesses: state.auth.activeProcesses,
});
export default connect(mapStateToProps, {
  checkProgressDetails,
  deactivateProject,
})(Project);
