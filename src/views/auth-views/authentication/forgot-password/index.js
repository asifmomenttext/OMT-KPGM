import React, { useEffect } from "react";
import { Card, Row, Col, Form, Input, Button, Alert } from "antd";
import { MailOutlined } from "@ant-design/icons";
import { connect, useSelector } from "react-redux";
import { forgotPassword } from "../../../../apis/login/auth";
import PropTypes from "prop-types";
import { RESET_LOGIN_FAILED } from "../../../../actions/types";
import { motion } from "framer-motion";
import { useHistory } from "react-router-dom";
import store from "../../../../redux/store";

const ForgotPassword = ({
  forgotPassword,
  isError,
  errMessage,
  isErrorType,
}) => {
  const [form] = Form.useForm();
  const history = useHistory();
  const theme = useSelector((state) => state.theme.currentTheme);
  const onSend = async (values) => {
    await localStorage.setItem("email_otp_val", values.email);
    await forgotPassword(values.email);
  };
  useEffect(() => {
    if (isError && isErrorType === "RESET_SUCCESS") {
      const uri =
        "/auth/reset-password?user_email=" +
        encodeURIComponent(localStorage.getItem("email_otp_val"));
      setTimeout((e) => {
        store.dispatch({ type: RESET_LOGIN_FAILED });
        history.push(uri);
      }, 3000);
    }
  }, [isError, isErrorType, history, form]);

  return (
    <div className="h-100 bg background_csp5">
      <div className="container d-flex flex-column justify-content-center h-100">
        <Row justify="center">
          <Col xs={20} sm={20} md={20} lg={9}>
            <Card className="shadow background_csp4">
              <div className="my-2">
                <div className="text-center">
                  <img
                    className="img-fluid height_70px_csp3"
                    src={`/img/${
                      theme === "light" ? "logo-white.png" : "logo-white.png"
                    }`}
                    alt=""
                  />
                  <h3 className="mt-3 font-weight-bold text-white">
                    Forgot Password?
                  </h3>
                  <p className="mb-4 text-white">
                    Enter your Email to reset password
                  </p>
                </div>
                <Row justify="center" className="marginTop_minus10px_csp6">
                  <Col xs={24} sm={24} md={20} lg={20}>
                    <motion.div
                      initial={{ opacity: 0, marginBottom: 0 }}
                      animate={{
                        opacity: isError ? 1 : 0,
                        marginBottom: isError ? 10 : 0,
                      }}
                      className=""
                    >
                      {isError && isErrorType === "RESET_FAILED" ? (
                        <Alert
                          type="error"
                          showIcon
                          message={errMessage}
                        ></Alert>
                      ) : (
                        isError &&
                        isErrorType === "RESET_SUCCESS" && (
                          <Alert
                            type="success"
                            showIcon
                            message={errMessage}
                          ></Alert>
                        )
                      )}
                    </motion.div>
                    <Form
                      form={form}
                      layout="vertical"
                      name="forget-password"
                      onFinish={onSend}
                    >
                      <Form.Item
                        name="email"
                        rules={[
                          {
                            required: true,
                            message: "Please input your email address",
                          },
                          {
                            type: "email",
                            message: "Please enter a validate email!",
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
                        <Input
                          placeholder="Email Address"
                          autoComplete="off"
                          prefix={<MailOutlined className="text-primary" />}
                        />
                      </Form.Item>
                      <Form.Item className="mb-0">
                        <Button
                          loading={false}
                          type="default"
                          htmlType="submit"
                          block
                        >
                          {false ? "Sending" : "Send"}
                        </Button>
                      </Form.Item>
                      <p className="text-right pr-2">
                        <a href="/auth/login" className="text-white">
                          Login
                        </a>
                      </p>
                    </Form>
                  </Col>
                </Row>
              </div>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
};

ForgotPassword.propTypes = {
  forgotPassword: PropTypes.func.isRequired,
  isError: PropTypes.bool,
  isErrorType: PropTypes.string,
  errMessage: PropTypes.string,
};
const mapStateToProps = (state) => ({
  isError: state.auth.isError,
  errMessage: state.auth.errMessage,
  isErrorType: state.auth.isErrorType,
});
export default connect(mapStateToProps, { forgotPassword })(ForgotPassword);
