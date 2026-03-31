import React, { useEffect, useState } from "react";
import { Row, Col, Modal, Form, Input, Button, Alert, message } from "antd";
import PropTypes from "prop-types";
import store from "../../../redux/store";
import { UNDER_PROCESSING_PROJECT } from "../../../actions/types";
import {
  editDivisionFunc,
  editProjectFunc,
  getRoleEdit,
} from "../../../apis/dashboard/project";
import { connect } from "react-redux";
import { SyncOutlined } from "@ant-design/icons";
import { checkUserByEmail, createNewUser } from "../../../apis/login/user";
import validator from "validator";
import { motion } from "framer-motion";

const EditProject = ({
  visible,
  cancel,
  editProjectFunc,
  isError,
  isErrorType,
  isUser,
  getRole,
  cerrMessage,
  cisError,
  cisErrorType,
  isOpen,
  selectedValue,
  editProjectData,
  editDivisionFunc,
  checkUserByEmail,
  createNewUser,
  getRoleEdit,
}) => {
  const [form] = Form.useForm();
  const [showLoader, setshowLoader] = useState(false);
  const [createUser, setCreateUser] = useState(false);

  const onSubmit = async (values) => {
    store.dispatch({
      type: UNDER_PROCESSING_PROJECT,
    });

    if (values.dname === editProjectData.div_data.name) {
      setshowLoader(true);
      await editDivisionFunc(
        values.function,
        values.location,
        values.subsidiary,
        values.ps,
        values.tag,
        values.dname,
        editProjectData.legal_admin.user_email === form.getFieldValue("email")
          ? true
          : false
      );
    } else {
      setshowLoader(true);
      await editProjectFunc(
        values.dname,
        values.function,
        values.location,
        values.subsidiary,
        values.ps,
        values.tag,
        editProjectData.legal_admin.user_email === form.getFieldValue("email")
          ? true
          : false
      );
    }
    if (
      editProjectData.legal_admin.user_email !== form.getFieldValue("email")
    ) {
      await getRoleEdit(
        editProjectData.div_data.id,
        editProjectData.legal_admin.project_user_id
      );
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
    } else if (!cisError && cisErrorType === "PROJECT_EDIT") {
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
  useEffect(() => {
    if (editProjectData.hasOwnProperty("div_data")) {
      form.setFieldsValue({
        dname: editProjectData.div_data.name,
        function: editProjectData.function,
        location: editProjectData.location,
        subsidiary: editProjectData.subsidiary,
        tag: editProjectData.tag,
        ps: editProjectData.plant_store,
        email: editProjectData.legal_admin.user_email,
      });
    }
  }, [editProjectData, form]);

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

EditProject.propTypes = {
  authLoading: PropTypes.bool,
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
  editProjectFunc: PropTypes.func.isRequired,
  editProjectData: PropTypes.object.isRequired,
  editDivisionFunc: PropTypes.func,
  getRoleEdit: PropTypes.func,
};
const mapStateToProps = (state) => ({
  isError: state.user.isError,
  errMessage: state.user.errMessage,
  isErrorType: state.user.isErrorType,
  isUser: state.user.isUser,
  cisError: state.project.isError,
  authLoading: state.auth.loading,
  editProjectData: state.project.editProject,
  cerrMessage: state.project.errMessage,
  cisErrorType: state.project.isErrorType,
  isOpen: state.project.isOpen,
  isProcessing: state.project.isProcessing,
});
export default connect(mapStateToProps, {
  editProjectFunc,
  editDivisionFunc,
  getRoleEdit,
  checkUserByEmail,
  createNewUser,
})(EditProject);
