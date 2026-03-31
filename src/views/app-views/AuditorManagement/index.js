import React, { useEffect, useRef, useState } from "react";
import { Table, Card, Switch, Button, Row, Col, Select, message } from "antd";
import {
  PlusCircleOutlined,
  CaretRightOutlined,
  CaretLeftOutlined,
} from "@ant-design/icons";
import AddUser from "./add";
import EditUser from "./EditUser";
import { connect } from "react-redux";
import {
  listCXOAdminFunc,
  deleteCXOAdminFunc,
} from "../../../apis/dashboard/cxoAdmin";
import PropTypes from "prop-types";
import {
  applySettingsCompanySelection,
  getSettingsCompanySelectOptions,
} from "../../../utils/roleUtils";

const { Option } = Select;

const AuditorManagement = ({
  companyLoading,
  companyList,
  isAuthenticated,
  authLoading,
}) => {
  const columns = [
    { title: "Srno", dataIndex: "srno", width: 80, key: "srno" },
    {
      title: "First Name",
      dataIndex: "fname",
      key: "fname",
      sorter: (a, b) => (a.fname || "").localeCompare(b.fname || ""),
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Last Name",
      dataIndex: "lname",
      key: "lname",
      sorter: (a, b) => (a.lname || "").localeCompare(b.lname || ""),
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      sorter: (a, b) => (a.email || "").localeCompare(b.email || ""),
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Created On",
      dataIndex: "created_on",
      key: "created_on",
      sorter: (a, b) => (a.created_on || "").localeCompare(b.created_on || ""),
      sortDirections: ["descend", "ascend"],
    },
    {
      title: "Updated On",
      dataIndex: "updated_on",
      key: "updated_on",
      sorter: (a, b) => (a.updated_on || "").localeCompare(b.updated_on || ""),
      sortDirections: ["descend", "ascend"],
    },
    { title: "Status", dataIndex: "status", key: "status", width: 100 },
  ];

  const [modalVisible, setModalVisible] = useState(false);
  const [modalVisibleEdit, setModalVisibleEdit] = useState(false);
  const [listCompany, setListCompany] = useState({});
  const [listCompanyData, setListCompanyData] = useState([]);
  const [adminData, setAdminData] = useState([]);
  const [loading, setLoading] = useState(true);
  const inputRef = useRef(null);
  const [showScrollL, setShowScrollL] = useState(false);
  const [showScrollR, setShowScrollR] = useState(true);

  const loadAuditors = async () => {
    const company = localStorage.getItem("company_selected");
    if (!company) return;
    setLoading(true);
    const res = await listCXOAdminFunc({ company });
    setLoading(false);
    if (res && res.statuscode === 200 && Array.isArray(res.data)) {
      const result = res.data.map((element, index) => ({
        key: element.id || index + 1,
        srno: index + 1,
        fname: element.user?.first_name ?? element.first_name ?? "",
        lname: element.user?.last_name ?? element.last_name ?? "",
        email: element.user?.email ?? element.email ?? "",
        created_on: element.created_at ? element.created_at.substr(0, 10) : "",
        updated_on: element.updated_at ? element.updated_at.substr(0, 10) : "",
        status: (
          <Switch
            checked={element.isActive}
            onChange={() =>
              handleDeactivate(
                element.user?.id ?? element.user_id,
                !element.isActive,
                element.role_id,
                element.company ?? company,
                element.id
              )
            }
          />
        ),
      }));
      setAdminData(result);
    } else {
      setAdminData([]);
    }
  };

  const handleDeactivate = async (user, status, roleId, company, id) => {
    const res = await deleteCXOAdminFunc({
      user,
      role: roleId,
      status,
      company,
      id,
    });
    if (res && res.data && res.data.statuscode === 200) {
      message.success(res.data.message || "Updated.");
      loadAuditors();
    } else {
      message.error(res?.data?.message || "Failed to update.");
    }
  };

  useEffect(() => {
    if (companyLoading) return;
    const sessionRole = localStorage.getItem("role");
    const result = getSettingsCompanySelectOptions(companyList || [], sessionRole);
    setListCompanyData(result);
    applySettingsCompanySelection(result, setListCompany);
  }, [companyList, companyLoading]);

  useEffect(() => {
    if (!isAuthenticated || authLoading) return;
    const company = localStorage.getItem("company_selected");
    if (listCompany.key != null || company) {
      loadAuditors();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, authLoading, listCompany.key, listCompanyData.length]);

  const onCompanyChange = async (value) => {
    setListCompany(value);
    localStorage.setItem("company_selected", value.key);
    localStorage.setItem("company_selected_name", value.label);
    await loadAuditors();
  };

  if (!isAuthenticated && !authLoading) return null;

  return (
    <div>
      <Card>
        <Row className="border-bottom pb-2 mb-2">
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
              value={listCompany.key != null ? listCompany : null}
              onChange={onCompanyChange}
              filterOption={(input, option) =>
                (option.props.children || "")
                  .toLowerCase()
                  .indexOf(input.toLowerCase()) >= 0
              }
            >
              {listCompanyData.map((item) => (
                <Option key={item.key} value={item.key}>
                  {item.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col className="text-right ml-auto">
            <Button
              type="primary"
              icon={<PlusCircleOutlined />}
              onClick={() => setModalVisible(true)}
            >
              New Cxo
            </Button>
          </Col>
        </Row>
        <Row>
          <Col sm={24} md={24} lg={24}>
            <Table
              className="border"
              columns={columns}
              dataSource={adminData ?? []}
              ref={inputRef}
              loading={loading}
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
              onClick={() => {
                const content =
                  inputRef.current?.children?.[0]?.children?.[0]?.children?.[0]
                    ?.children?.[0]?.children?.[0];
                if (content) {
                  content.scrollLeft += 250;
                  setShowScrollR(content.scrollLeft <= 0);
                  setShowScrollL(
                    Math.floor(content.scrollWidth - content.scrollLeft) <= content.offsetWidth
                  );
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
              onClick={() => {
                const content =
                  inputRef.current?.children?.[0]?.children?.[0]?.children?.[0]
                    ?.children?.[0]?.children?.[0];
                if (content) {
                  content.scrollLeft -= 250;
                  setShowScrollR(content.scrollLeft <= 0);
                  setShowScrollL(
                    Math.floor(content.scrollWidth - content.scrollLeft) <= content.offsetWidth
                  );
                }
              }}
            >
              <CaretLeftOutlined style={{ fontSize: "16px" }} />
            </Button>
          </Col>
        </Row>
      </Card>
      <AddUser
        visible={modalVisible}
        cancel={setModalVisible}
        onSuccess={loadAuditors}
      />
      <EditUser visible={modalVisibleEdit} cancel={setModalVisibleEdit} />
    </div>
  );
};

AuditorManagement.propTypes = {
  companyLoading: PropTypes.bool,
  companyList: PropTypes.array.isRequired,
  isAuthenticated: PropTypes.bool,
  authLoading: PropTypes.bool,
};

const mapStateToProps = (state) => ({
  companyLoading: state.company.loading,
  companyList: state.company.data || [],
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
});

export default connect(mapStateToProps)(AuditorManagement);
