import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Table,
  Card,
  Switch,
  Button,
  Row,
  Col,
  Tooltip,
  Input,
  Popconfirm,
} from "antd";
import { Link } from "react-router-dom";
import {
  PlusCircleOutlined,
  EditOutlined,
  CaretRightOutlined,
  CaretLeftOutlined,
  BranchesOutlined,
} from "@ant-design/icons";
import AddCompany from "./addCompany";
import EditCompany from "./EditCompany";
import PropTypes from "prop-types";
import { isCompanyAdminEquivalent } from "../../../utils/roleUtils";
import {
  deactivateCompany,
  listCompanyByEmail,
} from "../../../apis/dashboard/company";
import { connect } from "react-redux";
import store from "../../../redux/store";
import Hierarchy from "./Hierarchy";
import { getUserHierarchyFunc } from "apis/dashboard/hierarchy";

const Company = ({
  companyList,
  loading,
  deactivateCompany,
  isAuthenticated,
  customUser,
  authLoading,
}) => {
  const columns = [
    {
      title: "Sr no",
      dataIndex: "srno",
      innerWidth: "24px",
      key: "srno",
    },
    {
      title: "Company Name",
      dataIndex: "company_name",
      key: "company_name",
      sorter: (a, b) => {
        if (a.act === b.company_name) {
          return 0;
        } else {
          var arr = [a.company_name, b.company_name].sort();
          if (arr[0] === a.company_name) {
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
      title: "Company Admin",
      dataIndex: "company_admin",
      key: "company_admin",
      sorter: (a, b) => {
        if (a.act === b.company_admin) {
          return 0;
        } else {
          var arr = [a.company_admin, b.company_admin].sort();
          if (arr[0] === a.company_admin) {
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
      title: "Actions",
      dataIndex: "action",
      key: "x",
    },
  ];

  const [companyData, setCompanyData] = useState([]);
  const [singleCompany, setsingleCompany] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalVisibleedit, setModalVisibleedit] = useState(false);
  const [hierarchyModal, sethierarchyModal] = useState(false);
  const [searchData, setsearchData] = useState([]);
  const [search, setsearch] = useState("");

  const editCompanyHandle = useCallback(
    async (flag, idz) => {
      const editCompanyVal = await companyList.filter(
        (company) => company.id === idz
      );

      await store.dispatch(
        listCompanyByEmail(
          editCompanyVal[0].id,
          editCompanyVal[0].company_admin
        )
      );
      await setModalVisibleedit(true);
    },
    [companyList]
  );

  useEffect(() => {
    if (!loading && companyList.length > 0) {
      var result = [];
      companyList.forEach((element, index) => {
        result.push({
          key: index + 1,
          srno: index + 1,
          company_name: element.name,
          created_on:
            element.created_on.substring(0, 10).split("-").reverse().join("-") +
            " " +
            element.created_on.substring(11, 16),
          company_admin: element.company_admin,
          status: (
            <Popconfirm
              title={
                <span>
                  This will remove the mapping from all <br /> the compliances
                  for current company
                </span>
              }
              onConfirm={(e) => deactivateCompany(element.id, !element.status)}
              okText="Yes"
              cancelText="No"
            >
              <Switch checked={element.status} />
            </Popconfirm>
          ),
          action: (
            <div>
              <Tooltip title="Create Hierarchy">
                <Link to="#!">
                  <BranchesOutlined
                    className="text-primary mr-3"
                    style={{ fontSize: "16px" }}
                    onClick={(e) => {
                      getUserHierarchyFunc({
                        company: element.id,
                        is_shorter: false,
                      }).then((res) => {
                        if (res !== null) {
                          if (res.data.statuscode === 200) {
                            let newSet = {
                              ...element,
                              entity_meta: res.data.entity_meta,
                            };
                            setsingleCompany(newSet);
                            sethierarchyModal(true);
                          }
                        }
                      });
                    }}
                  />
                </Link>
              </Tooltip>
              <Tooltip title="Edit">
                <Link to="#!">
                  <EditOutlined
                    className="text-success"
                    style={{ fontSize: "16px" }}
                    onClick={(e) => {
                      editCompanyHandle(true, element.id);
                    }}
                  />
                </Link>
              </Tooltip>
            </div>
          ),
        });
      });
      setsearch("");
      setCompanyData(result);
    } else {
      setsearch("");
      setCompanyData(null);
    }
  }, [loading, companyList, deactivateCompany, editCompanyHandle]);

  useEffect(() => {
    var result = companyData;
    if (search !== "" && search !== null && companyData !== null) {
      result = companyData.filter(
        (item) =>
          item.company_name.toLowerCase().indexOf(search.toLowerCase()) > -1 ||
          item.company_admin.toLowerCase().indexOf(search.toLowerCase()) > -1
      );
    }
    setsearchData(result);
  }, [search, companyData]);
  const inputRef = useRef(null);
  const [showScrollL, setshowScrollL] = useState(false);
  const [showScrollR, setshowScrollR] = useState(true);

  if (isAuthenticated && !authLoading) {
    if (
      localStorage.getItem("role") === "PROJECT-ADMIN" ||
      isCompanyAdminEquivalent(localStorage.getItem("role")) ||
      localStorage.getItem("role") === "USER"
    ) {
      window.location.href = "/auth";
    }
    if (localStorage.getItem("role") === "CUSTOM-USER") {
      if (customUser === "CXO-ADMIN") {
        window.location.href = "/auth";
      }
    }
  }

  return (
    <div>
      {" "}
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
            <Button
              type="primary "
              icon={<PlusCircleOutlined />}
              onClick={(e) => setModalVisible(true)}
            >
              Add Company
            </Button>
          </Col>
          <Col sm={24} md={24} lg={24}>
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
      <Hierarchy
        visible={hierarchyModal}
        cancel={sethierarchyModal}
        companyData={singleCompany}
      />
    </div>
  );
};

Company.propTypes = {
  deactivateCompany: PropTypes.func.isRequired,
  companyList: PropTypes.array.isRequired,
  loading: PropTypes.bool.isRequired,
  authLoading: PropTypes.bool,
  isAuthenticated: PropTypes.bool,
  customUser: PropTypes.any,
};
const mapStateToProps = (state) => ({
  companyList: state.company.data,
  loading: state.company.loading,
  isAuthenticated: state.auth.isAuthenticated,
  customUser: state.auth.customeUserRole,
  authLoading: state.auth.loading,
});
export default connect(mapStateToProps, {
  deactivateCompany,
})(Company);
