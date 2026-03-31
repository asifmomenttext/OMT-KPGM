import React, { useEffect, useState } from 'react';
import { Row, Col, Modal, Form, Input, Button, Alert } from 'antd';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { motion } from 'framer-motion';
import { editUserApiCall } from '../../../apis/dashboard/userManagement';

const EditUser = ({
  visible,
  cancel,
  isError,
  isErrorType,
  cerrMessage,
  editUserData,
  editUserApiCall,
  isOpen,
}) => {
  const [form] = Form.useForm();

  const onSubmit = (values) => {
    editUserApiCall(
      values.fname,
      values.lname,
      values.email,
      values.designation,
      values.reporting,
      values.reportingManager
    );
  };

  const [showmsg, setShowmsg] = useState(false);
  const [showEmsg, setShowEmsg] = useState(false);
  useEffect(() => {
    if (isError) {
      setShowmsg(false);
      setShowEmsg(true);
    } else if (!isError && isErrorType === 'ADD_USER_DATA') {
      setShowmsg(true);
      setShowEmsg(false);
    } else if (!isError && isErrorType === null) {
      setShowEmsg(false);
      setShowmsg(false);
    }
  }, [isError, isErrorType]);
  useEffect(() => {
    if (isOpen) {
      cancel(false);
    }
  }, [cancel, isOpen]);

  useEffect(() => {
    if (Object.keys(editUserData).length > 0) {
      form.setFieldsValue({
        fname: editUserData.first_name,
        lname: editUserData.last_name,
        email: editUserData.email,
        designation: editUserData.designation,
        reporting: editUserData.reporting_manager_name,
        reportingManager: editUserData.reporting_manager_email,
      });
    }
  }, [editUserData, form]);

  return (
    <Modal
      title='New User'
      visible={visible}
      centered
      footer={null}
      width={700}
      destroyOnClose={true}
      onCancel={(e) => cancel(false)}
    >
      <Form
        layout='vertical'
        name='new-company'
        preserve={false}
        onFinish={onSubmit}
        form={form}
      >
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name='fname'
              label={<span>First Name</span>}
              rules={[
                {
                  required: true,
                  message: `Please input First Name`,
                },
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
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
              <Input placeholder='First Name' />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name='lname'
              label={<span>Last Name</span>}
              rules={[
                {
                  required: true,
                  message: `Please input Last Name`,
                },
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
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
              <Input placeholder='Last Name' />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name='email'
              label={<span>Email</span>}
              rules={[
                {
                  required: true,
                  message: `Please input Email`,
                },
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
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
              <Input placeholder='Email' />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name='designation'
              label={<span>Designation</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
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
              <Input placeholder='Designation' />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name='reporting'
              label={<span>Reporting Manager Id</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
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
              <Input placeholder='Reporting Manager Id' />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name='reportingEmail'
              label={<span>Reporting Manager Email</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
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
              <Input placeholder='Reporting Manager Email' />
            </Form.Item>
          </Col>
        </Row>
        <motion.div
          initial={{ opacity: 0, marginBottom: 0 }}
          animate={{
            opacity: 1,
            marginBottom: 10,
          }}
          className=''
        >
          {showEmsg && (
            <Alert type='error' showIcon message={cerrMessage}></Alert>
          )}
          {showmsg && (
            <Alert type='success' showIcon message={cerrMessage}></Alert>
          )}
        </motion.div>
        <Form.Item className='text-right mb-0 mt-3'>
          <Button type='primary' htmlType='submit'>
            Save
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

EditUser.propTypes = {
  editUserApiCall: PropTypes.func,
  isError: PropTypes.bool,
  isErrorType: PropTypes.string,
  cerrMessage: PropTypes.string,
  isOpen: PropTypes.bool,
  editUserData: PropTypes.object,
};
const mapStateToProps = (state) => ({
  isError: state.userManagement.isError,
  isErrorType: state.userManagement.isErrorType,
  cerrMessage: state.userManagement.errMessage,
  isOpen: state.userManagement.isOpen,
  editUserData: state.userManagement.userByEmail,
});
export default connect(mapStateToProps, { editUserApiCall })(EditUser);
