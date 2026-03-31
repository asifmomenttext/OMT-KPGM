import React, { useEffect, useState } from "react";
import { Row, Col, Modal, Form, Input, Button, Alert, message } from "antd";
import PropTypes from "prop-types";
import { checkUserByEmail, createNewUser } from "../../../apis/login/user";
import store from "../../../redux/store";
import { UNDER_PROCESSING_PROJECT } from "../../../actions/types";
import { getRole, listProjects } from "../../../apis/dashboard/project";
import { connect } from "react-redux";
import { motion } from "framer-motion";
import { SyncOutlined } from "@ant-design/icons";
import validator from "validator";

const AddProject = ({
  visible,
  cancel,
  checkUserByEmail,
  createNewUser,
  isError,
  isErrorType,
  isUser,
  getRole,
  cerrMessage,
  cisError,
  cisErrorType,
  isOpen,
  companyList,
  listProjects,
  selectedValue,
  setselectedValue,
}) => {
  const [form] = Form.useForm();
  const [showLoader, setshowLoader] = useState(false);
  const onSubmit = (values) => {
    store.dispatch({
      type: UNDER_PROCESSING_PROJECT,
    });
    setshowLoader(true);
    getRole(
      values.dname,
      values.function,
      values.location,
      values.subsidiary,
      values.ps,
      values.tag
    );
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
    if (form.hasOwnProperty("company")) {
      form.setFieldsValue({ ...form, company: selectedValue });
    }
  }, [selectedValue, form]);

  const [showmsg, setShowmsg] = useState(false);
  const [showEmsg, setShowEmsg] = useState(false);

  useEffect(() => {
    if (isError && isErrorType === "COMPANY_MANAGEMENT") {
      setCreateUser(true);
    } else if (!isError && isErrorType === "COMPANY_MANAGEMENT" && isUser) {
      setCreateUser(false);
    } else {
      setCreateUser(false);
    }

    if (cisError) {
      setShowmsg(false);
      setShowEmsg(true);
      setshowLoader(false);
    } else if (!cisError && cisErrorType === "PROJECT_CREATE") {
      setShowmsg(true);
      setShowEmsg(false);
    } else {
      setShowEmsg(false);
      setShowmsg(false);
    }
  }, [cisError, cisErrorType, isError, isErrorType, isUser]);

  useEffect(() => {
    if (isOpen) {
      setshowLoader(false);
      cancel();
    }
  }, [cancel, isOpen]);

  return (
    <Modal
      title="New Division"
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
          <Col span={24}>
            <Form.Item
              name="dname"
              label={<span>Division Name</span>}
              rules={[
                {
                  required: true,
                  message: `Please input Division Name`,
                },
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
              <Input placeholder="Division Name" />
            </Form.Item>
          </Col>
          {/* <Col span={12}>
            <Form.Item
              name='company'
              label={<span>Company Name</span>}
              rules={[
                {
                  required: true,
                  message: `Please input Company Name`,
                },
              ]}
            >
              <Select
                showSearch
                labelInValue
                style={{ width: '100%' }}
                placeholder='Select Company'
                optionFilterProp='children'
                // value={selectedValue}
                onChange={(value, key) => {
                  setselectedValue(value);
                  localStorage.setItem('company_selected', key.key);
                  localStorage.setItem('company_selected_name', key.value);
                  store.dispatch({
                    type: LOADING_FALSE_PROJECT,
                  });
                  store.dispatch({
                    type: LOADING_TRUE_PROJECT,
                  });
                  listProjects();
                }}
                filterOption={(input, option) =>
                  option.props.children
                    .toLowerCase()
                    .indexOf(input.toLowerCase()) >= 0
                }
              >
                {companyList.map((item, index) => (
                  <Option key={item.key} value={item.label}>
                    {item.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col> */}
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
        <Row gutter={16} className="mt-3">
          <Col span={12}>
            <Form.Item
              name="function"
              label={<span>Function </span>}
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
              <Input placeholder="Function " />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="location"
              label={<span>Location</span>}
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
              <Input placeholder="Location " />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="subsidiary"
              label={<span>Subsidiary </span>}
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
              <Input placeholder="Subsidiary " />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="ps"
              label={<span>Plant / Store</span>}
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
              <Input placeholder="Plant / Store " />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="tag"
              label={<span>Tag </span>}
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
              <Input placeholder="Tag " />
            </Form.Item>
          </Col>
        </Row>
        <motion.div
          initial={{ opacity: 0, marginBottom: 0 }}
          animate={{
            opacity: 1,
            marginBottom: 10,
          }}
          className=""
        >
          {showEmsg && (
            <Alert type="error" showIcon message={cerrMessage}></Alert>
          )}
          {showmsg && (
            <Alert type="success" showIcon message={cerrMessage}></Alert>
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
