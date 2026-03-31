import React, { useState } from "react";
import { Row, Col, Form, Input, Button, Alert } from "antd";
import { connect } from "react-redux";
import PropTypes from "prop-types";
import { BACKEND_URL } from "../../../actions/types";
import axios from "axios";
import { motion } from "framer-motion";
import { getUserData } from "../../../apis/login/auth";

const EditProfile = ({ profileData, getUserData }) => {
  const [form] = Form.useForm();
  const [showmsg, setShowmsg] = useState(false);
  const [showEmsg, setShowEmsg] = useState(false);
  const [cerrMessage, setMessage] = useState(true);
  const onSubmit = async (values) => {
    const config = {
      "Content-Type": "application/json",
    };
    const body = {
      user_id: profileData.id,
      first_name: form.getFieldValue("first_name"),
      last_name: form.getFieldValue("last_name"),
      name:
        form.getFieldValue("first_name") +
        " " +
        form.getFieldValue("last_name"),
    };
    await axios({
      method: "POST",
      url: BACKEND_URL + "access/edit-user-byid",
      data: body,
      headers: config,
    })
      .then((response) => {
        if (response.data.statuscode === 200) {
          getUserData(localStorage.getItem("email"));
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
      <h2 className="mb-4">User Details</h2>
      <div className="mt-4">
        <Form
          name="basicInformation"
          layout="vertical"
          form={form}
          onFinish={onSubmit}
          initialValues={{
            first_name: profileData.first_name,
            last_name: profileData.last_name,
          }}
        >
          <Row>
            <Col xs={24} sm={24} md={24} lg={16}>
              <Row gutter={12}>
                <Col xs={24} sm={24} md={12}>
                  <Form.Item
                    label="First Name"
                    name="first_name"
                    rules={[
                      {
                        required: true,
                        message: "Please input your first name!",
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
                      placeholder="First Name"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={24} md={12}>
                  <Form.Item
                    label="Last Name"
                    name="last_name"
                    rules={[
                      {
                        required: true,
                        message: "Please input your last name!",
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
                      placeholder="Last Name"
                    />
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
              <Button type="primary" htmlType="submit">
                Save Change
              </Button>
            </Col>
          </Row>
        </Form>
      </div>
    </>
  );
};

EditProfile.propTypes = {
  profileData: PropTypes.object,
  getUserData: PropTypes.func,
};
const mapStateToProps = (state) => ({
  profileData: state.auth.UserByEmail,
});
export default connect(mapStateToProps, { getUserData })(EditProfile);
