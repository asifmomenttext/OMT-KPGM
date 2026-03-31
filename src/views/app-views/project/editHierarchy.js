import React, { useEffect, useState } from "react";
import {
  Row,
  Col,
  Modal,
  Form,
  Input,
  Button,
  Alert,
  message,
  TreeSelect,
} from "antd";
import PropTypes from "prop-types";
import { checkUserByEmail, createNewUser } from "../../../apis/login/user";
import { getRole, listProjects } from "../../../apis/dashboard/project";
import { connect } from "react-redux";
import { motion } from "framer-motion";
import { SyncOutlined } from "@ant-design/icons";
import validator from "validator";
import {
  deactivateUseridFunc,
  editDivisionFunc,
} from "apis/dashboard/hierarchy";

function transformListToTree(data) {
  const nodeMap = new Map();
  let rootNodes = [];

  // Initialize the map with nodes
  data.forEach((item) => {
    nodeMap.set(item.id, {
      value: item.uuid,
      title: item.title,
      id: item.id,
      disabled: item.disabled,
      division: item.header || "",
      children: [],
    });
  });

  // Build the tree by assigning children
  data.forEach((item) => {
    if (item.parent) {
      const parentNode = nodeMap.get(item.parent);
      if (parentNode) {
        parentNode.children.push(nodeMap.get(item.id));
      }
    } else {
      rootNodes.push(nodeMap.get(item.id));
    }
  });

  if (rootNodes.length === 1) {
    rootNodes = rootNodes[0].children;
  }

  return rootNodes;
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

const AddProject = ({
  visible,
  cancel,
  checkUserByEmail,
  createNewUser,
  isError,
  isErrorType,
  isUser,
  getRole,
  selectedValue,
  emailUserId,
  singleDivision,
  listProjects,
  listProjectApi,
}) => {
  const [form] = Form.useForm();
  const [showLoader, setshowLoader] = useState(false);
  const [hierarchyData, sethierarchyData] = useState([]);

  useEffect(() => {
    if (selectedValue !== null && singleDivision !== null) {
      let hierarchyData = selectedValue.entity_meta;
      sethierarchyData(hierarchyData);
      form.setFieldsValue({
        email: singleDivision.legal_admin.user_email,
      });
    }
  }, [selectedValue, singleDivision, form]);

  const onSubmit = (values) => {
    setshowLoader(true);
    editDivisionFunc({
      company: selectedValue.id,
      user:
        values.email === singleDivision.legal_admin[0].user_email
          ? null
          : emailUserId,
      div_meta: value?.value,
      division: singleDivision.division,
    })
      .then(async (res) => {
        if (res !== null) {
          if (res.data.statuscode === 200) {
            if (values.email !== singleDivision.legal_admin[0].user_email) {
              await deactivateUseridFunc({
                project_user_id: singleDivision.legal_admin[0].project_user_id,
                user_status: false,
                company_id: localStorage.getItem("company_selected"),
              });
            }
            listProjectApi();
            seterrType("success");
            seterrMessage(res.data.message);
          } else {
            seterrType("error");
            seterrMessage(res.data?.message || "Server Error");
          }
          setTimeout(() => {
            seterrMessage(null);
            seterrType(null);
          }, 2000);
          setshowLoader(false);
        } else {
          seterrType("error");
          seterrMessage("Server Error");
          setTimeout(() => {
            seterrMessage(null);
            seterrType(null);
          }, 2000);
        }
      })
      .catch((error) => {
        setshowLoader(false);
      });
  };

  const [createUser, setCreateUser] = useState(false);
  const onClickCreateUser = async () => {
    if (
      form.getFieldValue("first_name") !== "" &&
      form.getFieldValue("last_name") !== "" &&
      typeof form.getFieldValue("last_name") !== "undefined" &&
      typeof form.getFieldValue("last_name") !== "undefined"
    ) {
      createNewUser(
        form.getFieldValue("first_name"),
        form.getFieldValue("last_name"),
        form.getFieldValue("email")
      );
    } else {
      message.error("Please provide all details");
    }
  };

  useEffect(() => {
    if (isError && isErrorType === "COMPANY_MANAGEMENT") {
      setCreateUser(true);
    } else if (!isError && isErrorType === "COMPANY_MANAGEMENT" && isUser) {
      setCreateUser(false);
    } else {
      setCreateUser(false);
    }
  }, [isError, isErrorType, isUser]);

  const [errType, seterrType] = useState(null);
  const [errMessage, seterrMessage] = useState(null);

  const [value, setValue] = useState({ value: "", label: "" });

  const [treeData, settreeData] = useState([]);

  useEffect(() => {
    if (hierarchyData.length > 0) {
      let newData = getOrderedUnifiedHierarchy(
        hierarchyData,
        hierarchyData.filter((el) => !el.disabled).map((el) => el.uuid)
      );
      if (
        newData.filter((el) => el.uuid === singleDivision?.div_meta).length > 0
      ) {
        setValue({
          value: newData.filter((el) => el.uuid === singleDivision?.div_meta)[0]
            .uuid,
          label: newData.filter((el) => el.uuid === singleDivision?.div_meta)[0]
            .title,
        });
      }

      let data = transformListToTree(newData);
      data = [...data];
      settreeData(data);
    }
  }, [hierarchyData, singleDivision?.div_meta]);

  const onChange = (newValue, current) => {
    setValue({
      value: newValue,
      label: current[0],
    });
  };

  const tProps = {
    treeData,
    value,
    onChange,
    // treeCheckable: true,
    treeDefaultExpandAll: true, // Expand all nodes by default
    placeholder: "Please select",
    className: "mt-2",
    style: {
      width: "100%",
    },
  };

  return (
    <Modal
      title="Edit Team"
      visible={visible}
      centered
      footer={null}
      width={700}
      getContainer={false}
      destroyOnClose={true}
      onCancel={(e) => cancel(false)}
    >
      <Form
        form={form}
        layout="vertical"
        name="new-team"
        preserve={false}
        onFinish={onSubmit}
      >
        <Row gutter={16}>
          <Col sm={24} md={24} lg={24} className="pl-2 mb-3">
            <label
              className="mb-0 font-weight-semibold d-block text-black "
              style={{ color: "rgb(26, 51, 83)" }}
            >
              Select Team
            </label>
            <TreeSelect {...tProps} />
          </Col>
          {/* {structureData.map(
            (item, index) =>
              item.chidren.length > 0 && (
                <Col span={12} key={index} className="mb-3">
                  <label
                    className="mb-0 font-weight-semibold d-block text-black"
                    style={{ color: "rgb(26, 51, 83)" }}
                  >
                    <span className="text-danger mr-1 font-weight-normal">
                      *
                    </span>
                    {index === 0 ? "Subsidiary" : item.header}{" "}
                  </label>
                  <Select
                    showSearch
                    style={{ width: "100%" }}
                    placeholder="Select"
                    className="mt-2"
                    optionFilterProp="children"
                    value={item.selected}
                    onChange={(e) => {
                      let data = [...structureData];
                      data = data.slice(0, index + 1);
                      let hierarchyData = selectedValue.entity_meta;
                      if (e !== "") {
                        let single = hierarchyData.filter(
                          (ele) => ele.id === e
                        );
                        if (single.length > 0) {
                          let children = hierarchyData
                            .filter((item) => item.parent === single[0].id)
                            .map((ele, index) => {
                              return {
                                value: ele.id,
                                label: ele.title,
                                key: ele.id,
                              };
                            });
                          if (children.length > 0) {
                            data.push({
                              ...single[0],
                              chidren: children,
                              isOpen: false,
                              selected: "",
                            });
                          }
                        }
                      }
                      data[index].selected = e;
                      setstructureData(data);
                    }}
                    onFocus={() => {}}
                    onBlur={() => {}}
                    onSearch={() => {}}
                  >
                    <Select.Option value={""} disabled>
                      Select
                    </Select.Option>
                    {item.chidren.map((ele, index) => (
                      <Select.Option key={ele.key} value={ele.value}>
                        {ele.label}
                      </Select.Option>
                    ))}
                  </Select>
                </Col>
              )
          )} */}
        </Row>
        <Form.Item
          name="email"
          label={<span>Legal Admin</span>}
          className="mb-2"
          rules={[
            {
              required: true,
              message: `Please input legal admin's email`,
            },
            {
              type: "email",
              message: "Please enter a validate email!",
            },
            ({ getFieldValue }) => ({
              validator(rule, value) {
                if (value) {
                  if (validator.isEmail(getFieldValue("email"))) {
                    checkUserByEmail(getFieldValue("email"));
                  }
                } else {
                  return Promise.resolve();
                }
                if (!createUser) {
                  return Promise.resolve();
                }
                return Promise.resolve();
              },
            }),
            ({ getFieldValue }) => ({
              validator(rule, value) {
                if (value) {
                  var format =
                    /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                  if (format.test(value)) {
                    return Promise.reject(
                      "Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script"
                    );
                  }
                  return Promise.resolve();
                } else {
                  return Promise.resolve();
                }
              },
            }),
          ]}
        >
          <Input placeholder="Email Id" />
        </Form.Item>
        <Col
          span={24}
          className={"border mb-4 " + (createUser ? "" : "d-none")}
        >
          <Form.Item className="pl-3 pt-3 pr-3 mb-0 pb-0">
            <p className="border-bottom text-danger">
              Please Enter User details to create a new user
            </p>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="first_name"
                  label={<span>First Name</span>}
                  className="mb-2"
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(rule, value) {
                        if (value) {
                          var format =
                            /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                          if (format.test(value)) {
                            return Promise.reject(
                              "Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script"
                            );
                          }
                          return Promise.resolve();
                        } else {
                          return Promise.resolve();
                        }
                      },
                    }),
                  ]}
                >
                  <Input placeholder="First Name" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="last_name"
                  label={<span>Last Name</span>}
                  className="mb-2"
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(rule, value) {
                        if (value) {
                          var format =
                            /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                          if (format.test(value)) {
                            return Promise.reject(
                              "Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script"
                            );
                          }
                          return Promise.resolve();
                        } else {
                          return Promise.resolve();
                        }
                      },
                    }),
                  ]}
                >
                  <Input placeholder="Last Name" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item className="text-right mb-3 mt-0">
              <Button
                type="primary"
                htmlType="button"
                onClick={(e) => {
                  e.preventDefault();
                  onClickCreateUser();
                }}
              >
                Create
              </Button>
            </Form.Item>
          </Form.Item>
        </Col>
        <motion.div
          initial={{ opacity: 0, marginBottom: 0 }}
          animate={{
            opacity: 1,
            marginBottom: 10,
          }}
          className=""
        >
          {errType !== null && (
            <Alert
              type={errType}
              showIcon
              message={errMessage}
              className="text-left mt-2"
            ></Alert>
          )}
        </motion.div>
        <Form.Item className="text-right mb-0">
          <Button type="primary" htmlType="submit" disabled={showLoader}>
            {showLoader ? <SyncOutlined spin /> : "Save"}
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

AddProject.propTypes = {
  checkUserByEmail: PropTypes.func.isRequired,
  createNewUser: PropTypes.func.isRequired,
  authLoading: PropTypes.bool,
  getRole: PropTypes.func.isRequired,
  isError: PropTypes.bool,
  errMessage: PropTypes.string,
  isErrorType: PropTypes.string,
  companyLoading: PropTypes.bool,
  emailUserId: PropTypes.number,
  cisError: PropTypes.bool,
  cerrMessage: PropTypes.string,
  cisErrorType: PropTypes.string,
  isOpen: PropTypes.bool,
  isProcessing: PropTypes.bool,
  listProjects: PropTypes.func.isRequired,
};
const mapStateToProps = (state) => ({
  isError: state.user.isError,
  errMessage: state.user.errMessage,
  isErrorType: state.user.isErrorType,
  isUser: state.user.isUser,
  companyLoading: state.company.loading,
  emailUserId: state.user.emailUserId,
  cisError: state.project.isError,
  authLoading: state.auth.loading,
  cerrMessage: state.project.errMessage,
  cisErrorType: state.project.isErrorType,
  isOpen: state.project.isOpen,
  isProcessing: state.project.isProcessing,
});
export default connect(mapStateToProps, {
  checkUserByEmail,
  createNewUser,
  getRole,
  listProjects,
})(AddProject);
