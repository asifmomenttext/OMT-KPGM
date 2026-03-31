import React from 'react';
import { Row, Col, Modal, Form, Input, Button } from 'antd';

const AddUser = ({ visible, cancel }) => {
  const onSubmit = (values) => {};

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
      >
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name='name'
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
              ]}
            >
              <Input placeholder='Email' />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name='Designation' label={<span>Designation</span>}>
              <Input placeholder='Designation' />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name='Reporting'
              label={<span>Reporting Manager Id</span>}
            >
              <Input placeholder='Reporting Manager Id' />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name='ReportingEmail'
              label={<span>Reporting Manager Email</span>}
            >
              <Input placeholder='Reporting Manager Email' />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item className='text-right mb-0 mt-3'>
          <Button type='primary' htmlType='submit'>
            Save
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AddUser;
