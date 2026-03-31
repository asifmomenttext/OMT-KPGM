import React, { useState } from "react";
import { Row, Col, Modal, Form, Input, Button, Alert } from "antd";
import { connect } from "react-redux";
import { motion } from "framer-motion";
import { SyncOutlined } from "@ant-design/icons";
import validator from "validator";
import { checkUserFunc, createuserFunc } from "apis/dashboard/Auditor";
import { assignCXOAdminFunc } from "apis/dashboard/cxoAdmin";

/** Directly call assign-cxo-admin with role 2 (no get-division-roles in between). */
const assignCXOAndFinish = async (userId) => {
  const company = localStorage.getItem("company_selected");
  const assignRes = await assignCXOAdminFunc({
    role: 2,
    user: userId,
    company,
  });
  if (assignRes && assignRes.data && assignRes.data.statuscode === 200) {
    return null;
  }
  return assignRes?.data?.message || "Failed to assign CXO.";
};

const AddUser = ({ cancel, visible, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [showEmsg, setshowEmsg] = useState(0);
  const [cerrMessage, setcerrMessage] = useState("");
  const [showLoader, setshowLoader] = useState(false);

  const showSuccess = (msg) => {
    setshowEmsg(2);
    setcerrMessage(msg || "CXO Admin added.");
    setTimeout(() => {
      setshowEmsg(0);
      setcerrMessage("");
      setshowLoader(false);
      if (onClose) onClose();
      if (onSuccess) onSuccess();
      cancel(false);
    }, 2000);
  };

  const showError = (msg) => {
    setshowEmsg(1);
    setcerrMessage(msg || "Failed.");
    setTimeout(() => {
      setshowEmsg(0);
      setcerrMessage("");
    }, 5000);
    setshowLoader(false);
  };

  const onSubmit = async (values) => {
    const data = values;
    setshowLoader(true);
    if (createUser) {
      data.name = (data.first_name || "") + " " + (data.last_name || "");
      const userRes = await createuserFunc(data);
      if (!userRes || !userRes.data) {
        showError(userRes?.data?.message || "Server Error");
        return;
      }
      if (userRes.data.statuscode !== 200) {
        showError(userRes.data.message);
        return;
      }
      const newUserId = userRes.data.data?.id ?? userRes.data.data;
      if (!newUserId) {
        showError("User created but no user id returned.");
        return;
      }
      // After registration, directly call assign-cxo-admin (get division role + assign)
      const err = await assignCXOAndFinish(newUserId);
      if (err) {
        showError(err);
        return;
      }
      showSuccess("CXO Admin added.");
    } else {
      const userRes = await checkUserFunc({ email: data.email });
      if (!userRes || !userRes.data) {
        showError("Server Error");
        return;
      }
      if (userRes.data.isNew) {
        showError(userRes.data.message || "User not found.");
        return;
      }
      const userId = userRes.data.data?.id ?? userRes.data.data;
      if (!userId) {
        showError("User id not found.");
        return;
      }
      const err = await assignCXOAndFinish(userId);
      if (err) {
        showError(err);
        return;
      }
      showSuccess("CXO Admin added.");
    }
  };
  const [createUser, setCreateUser] = useState(false);

  return (
    <Modal
      title="Add CXO Admin"
      visible={visible}
      centered
      footer={null}
      width={700}
      getContainer={false}
      destroyOnClose={true}
      onCancel={(e) => {
        cancel(false);
        form.resetFields();
        setCreateUser(false);
        setshowLoader(false);
        setshowEmsg(0);
        setcerrMessage("");
      }}
    >
      <Form
        form={form}
        layout="vertical"
        name="new-team"
        preserve={false}
        onFinish={onSubmit}
      >
        <Form.Item
          name="email"
          label={<span>Email</span>}
          className="mb-2"
          rules={[
            {
              required: true,
              message: `Please input Email`,
            },
            {
              type: "email",
              message: "Please enter a validate email!",
            },
            ({ getFieldValue }) => ({
              validator(rule, value) {
                if (value) {
                  if (validator.isEmail(getFieldValue("email"))) {
                    checkUserFunc({ email: getFieldValue("email") }).then(
                      (res) => {
                        if (res !== null) {
                          if (res.data.hasOwnProperty("isNew")) {
                            if (res.data.isNew) {
                              setCreateUser(true);
                            } else {
                              setCreateUser(false);
                            }
                          }
                        }
                      }
                    );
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
        <Col span={24} className={"p-0 " + (createUser ? "" : "d-none")}>
          <Form.Item className="pl-0 pt-2 pr-0 mb-0 pb-0">
            <Row gutter={16} className="">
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
          {showEmsg === 1 && (
            <Alert type="error" showIcon message={cerrMessage}></Alert>
          )}
          {showEmsg === 2 && (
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

AddUser.propTypes = {};
const mapStateToProps = (state) => ({});
export default connect(mapStateToProps, {})(AddUser);
