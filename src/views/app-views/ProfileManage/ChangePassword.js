import React, { useState } from "react";
import { Row, Col, Form, Input, Button, Alert } from "antd";
import { BACKEND_URL } from "../../../actions/types";
import axios from "axios";
import { motion } from "framer-motion";
import { InfoCircleOutlined } from "@ant-design/icons";
import { Crypt } from "hybrid-crypto-js";
const publicKey = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC13UDmL+Acqc2LJGyrBGJTnb2o
9KvnrFftGSQPvE1tDoqV6Ms2602sQVL/TX4inZuDr5axIBNIdWsuU6xe0eX3TMw5
2WOnTcNtLFDiCB1IaWGgOHWQ1kaL5coz4v+PR4ymPfBLZSqS+c0BzM6RWyXnsFv8
Br7O1xXKjDpKozcQCQIDAQAB
-----END PUBLIC KEY-----`;

const ChangePassword = () => {
  const [form] = Form.useForm();
  const [showmsg, setShowmsg] = useState(false);
  const [showEmsg, setShowEmsg] = useState(false);
  const [cerrMessage, setMessage] = useState(true);
  const onSubmit = async () => {
    const config = {
      "Content-Type": "application/json",
    };
    var crypt = new Crypt();
    var encrypted = crypt.encrypt(
      publicKey,
      form.getFieldValue("currentPassword")
    );
    var data = JSON.parse(encrypted);
    var encData =
      data.iv +
      "$|" +
      data.cipher +
      "$|" +
      data.keys[Object.keys(data.keys)[0]];
    var encrypted1 = crypt.encrypt(
      publicKey,
      form.getFieldValue("newPassword")
    );
    var data1 = JSON.parse(encrypted1);
    var encData1 =
      data1.iv +
      "$|" +
      data1.cipher +
      "$|" +
      data1.keys[Object.keys(data1.keys)[0]];
    const body = {
      old_password: encData,
      new_password: encData1,
    };
    await axios({
      method: "POST",
      url: BACKEND_URL + "access/new-password",
      data: body,
      headers: config,
    })
      .then((response) => {
        if (response.data.statuscode === 200) {
          setShowmsg(true);
          setShowEmsg(false);
          setMessage(response.data.message);
          setTimeout(() => {
            setShowmsg(false);
            setShowEmsg(false);
            setMessage(true);
          }, 12000);
        } else {
          setShowmsg(false);
          setShowEmsg(true);
          setMessage(response.data.message);
          setTimeout(() => {
            setShowmsg(false);
            setShowEmsg(false);
            setMessage(true);
          }, 12000);
        }
      })
      .catch((error) => {
        setShowmsg(false);
        setShowEmsg(true);
        setMessage("server error");
        setTimeout(() => {
          setShowmsg(false);
          setShowEmsg(false);
          setMessage(true);
        }, 12000);
      });
  };
  return (
    <>
      <h2 className="mb-4">Change Password</h2>
      <Row>
        <Col xs={24} sm={24} md={24} lg={8}>
          <Form
            name="changePasswordForm"
            layout="vertical"
            onFinish={onSubmit}
            form={form}
          >
            <Form.Item
              label="Current Password"
              name="currentPassword"
              rules={[
                {
                  required: true,
                  message: "Please enter your currrent password!",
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
              <Input.Password
                autoComplete="new-password"
                autocompletetype="off"
                placeholder="Current Password"
              />
            </Form.Item>
            <div style={{ position: "relative" }}>
              {" "}
              <Form.Item
                label="New Password"
                name="newPassword"
                rules={[
                  {
                    required: true,
                    message: "Please enter your new password!",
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
                <Input.Password
                  autoComplete="new-password"
                  autocompletetype="off"
                  placeholder="New Password"
                />
              </Form.Item>{" "}
              <span
                title="1: Atleast 15 Characters &#013;2: Atleast 1 uppercase and 1 lowercase &#013;3: Atleast 1 number &#013;4: Atleast 1 special character"
                className=""
                style={{
                  position: "absolute",
                  right: "-24px",
                  top: "40px",
                  cursor: "pointer",
                }}
              >
                <InfoCircleOutlined
                  style={{ fontSize: "18px", fontWeight: "bold" }}
                />
              </span>
            </div>
            <Form.Item
              label="Confirm Password"
              name="confirmPassword"
              rules={[
                {
                  required: true,
                  message: "Please confirm your password!",
                },
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject("Password not matched!");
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
              <Input.Password
                autoComplete="new-password"
                autocompletetype="off"
                placeholder="Confirm Password"
              />
            </Form.Item>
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
            <Button type="primary" htmlType="submit">
              Change password
            </Button>
          </Form>
        </Col>
      </Row>
    </>
  );
};

export default ChangePassword;
