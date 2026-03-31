import React, { useEffect, useState } from "react";
import { connect } from "react-redux";
import { Button, Form, Input, Alert, message } from "antd";
import { MailOutlined, LockOutlined } from "@ant-design/icons";
import { login } from "../../../apis/login/auth";
import PropTypes from "prop-types";
import {
  loadCaptchaEnginge,
  LoadCanvasTemplate,
  validateCaptcha,
} from "react-simple-captcha";
import { Link, Redirect } from "react-router-dom";
import { motion } from "framer-motion";
import store from "../../../redux/store";
import {
  BACKEND_URL,
  SET_LOADING_FALSE,
  SSO_LOGIN,
} from "../../../actions/types";
import { APP_LANDING_PATH } from "../../../configs/AppConfig";
import axios from "axios";
var loadOne = true;

export const LoginForm = ({
  login,
  isAuthenticated,
  errMessage,
  isError,
  isErrorType,
  isOtp,
  isMainLoading,
}) => {
  const onLogin = async (values) => {
    setloadingButton(true);
    loadOne = false;
    store.dispatch({ type: SET_LOADING_FALSE });
    if (validateCaptcha(values.captcha) === true) {
      await login(values.email, values.password);
      await setTimeout(() => {
        loadOne = true;
      }, 500);
    } else {
      message.error("Invalid Captcha");
      setloadingButton(false);
    }
  };

  const [loadingButton, setloadingButton] = useState(false);

  const ssoFunc = async () => {
    const config = {
      "Content-Type": "application/json",
    };
    await axios({
      method: "POST",
      url: BACKEND_URL + "access/generate-saml-request",
      data: {},
      headers: config,
    })
      .then(async (response) => {
        if (response.data.statuscode === 200) {
          window.location.href = response.data.request;
        } else {
        }
      })
      .catch((error) => {});
  };

  useEffect(() => {
    if (isError && isErrorType === "LOGIN") {
      // loadCaptchaEnginge(6);
    }
    setloadingButton(false);
  }, [isError, isErrorType]);

  useEffect(() => {
    if (loadOne) {
      loadOne = false;
      loadCaptchaEnginge(6);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      window.location.href = APP_LANDING_PATH;
    }
  }, [isAuthenticated]);

  if (isOtp) {
    return <Redirect to="/auth/otp" />;
  } else {
    store.dispatch({ type: SET_LOADING_FALSE });
  }
  return (
    <>
      <motion.div
        initial={{ opacity: 0, marginBottom: 0 }}
        animate={{
          opacity: isError ? 1 : 0,
          marginBottom: isError ? 20 : 0,
        }}
        className="pt-2 "
      >
        {isError && isErrorType === "LOGIN" && (
          <Alert type="error" showIcon message={errMessage}></Alert>
        )}
      </motion.div>
      {SSO_LOGIN === "1" && (
        <>
          <Form.Item className="mb-4 mt-1 text-center">
            <Link
              to="#!"
              className=" text-center text-white"
              onClick={(e) => {
                e.preventDefault();
                ssoFunc();
                // window.location.href = ADFS_URL;
              }}
              style={{ textDecoration: "underline", fontSize: "110%" }}
            >
              Sign In with SSO
            </Link>
          </Form.Item>
          <hr className="text-white" />
          <p
            className="text-center text-white mb-2"
            style={{ marginTop: "-22px" }}
          >
            <span
              style={{
                padding: "8px",
                background: "#1245A8",
                fontSize: "16px",
              }}
            >
              OR
            </span>
          </p>
        </>
      )}
      <Form
        layout="vertical"
        name="login-form"
        className="text-white"
        onFinish={onLogin}
        values={{ captcha: "", email: "", password: "" }}
        autoComplete="off"
        autocompletetype="off"
      >
        <Form.Item
          name="email"
          label={<span className="text-white">Email</span>}
          className="mb-2"
          rules={[
            {
              required: true,
              message: "Please input your email",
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
            autoComplete="new-password"
            autocompletetype="off"
            placeholder="Email Address"
            prefix={<MailOutlined className="text-primary" />}
            onFocus={(e) => {
              e.target.setAttribute("autocomplete", "off");
            }}
          />
        </Form.Item>
        <Form.Item
          name="password"
          className="text-white mb-3"
          label={
            <div className={``}>
              <span className="text-white">Password</span>
            </div>
          }
          rules={[
            {
              required: true,
              message: "Please input your password",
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
            placeholder="Password"
            prefix={<LockOutlined className="text-primary" />}
          />
        </Form.Item>
        <div>
          <LoadCanvasTemplate />
        </div>
        <Form.Item
          name="captcha"
          className="text-white"
          label={
            <div className={``}>
              <span className="text-white">Captcha</span>
            </div>
          }
          rules={[
            {
              required: true,
              message: "Please input captcha text",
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
            autoComplete="off"
            autocompletetype="off"
            placeholder="Captcha"
          />
        </Form.Item>
        <Form.Item className="mb-2">
          <Button
            type="default"
            htmlType="submit"
            block
            loading={loadingButton}
          >
            Sign In
          </Button>
        </Form.Item>
        <p className="text-right text-white">
          <Link
            to="/auth/forgot-password"
            className="text-white"
            style={{ textDecoration: "underline" }}
          >
            Forgot Password
          </Link>
        </p>
      </Form>
    </>
  );
};

LoginForm.propTypes = {
  login: PropTypes.func.isRequired,
  isAuthenticated: PropTypes.bool,
  isError: PropTypes.bool,
  errMessage: PropTypes.string,
  isErrorType: PropTypes.string,
  isMainLoading: PropTypes.bool,
  isOtp: PropTypes.bool,
};
const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  isError: state.auth.isError,
  errMessage: state.auth.errMessage,
  isErrorType: state.auth.isErrorType,
  isMainLoading: state.auth.loading,
  isOtp: state.auth.isOtp,
});
export default connect(mapStateToProps, { login })(LoginForm);
