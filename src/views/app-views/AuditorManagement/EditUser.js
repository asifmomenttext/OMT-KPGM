import React from "react";
import { Row, Col, Modal, Form, Input, Button } from "antd";

const EditUser = ({ visible, cancel }) => {
  const onSubmit = (values) => {
    // TODO: wire to edit-auditor API when available
  };

  return (
    <Modal
      title="Edit User"
      visible={visible}
      centered
      footer={null}
      width={700}
      destroyOnClose
      onCancel={(e) => cancel(false)}
    >
      <Form layout="vertical" name="edit-auditor" preserve={false} onFinish={onSubmit}>
        <Form.Item
          name="email"
          label={<span>Email</span>}
          rules={[
            { required: true, message: "Please input Email" },
            { type: "email", message: "Please enter a valid email!" },
            {
              validator: (rule, value) => {
                if (value) {
                  const format =
                    /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console\.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                  if (format.test(value)) {
                    return Promise.reject(
                      "Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script"
                    );
                  }
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <Input placeholder="Email" />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="first_name"
              label={<span>First Name</span>}
              rules={[
                { required: true, message: "Please input First Name" },
                {
                  validator: (rule, value) => {
                    if (value) {
                      const format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console\.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          "Restricted character/word(s) detected."
                        );
                      }
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <Input placeholder="First Name" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="last_name"
              label={<span>Last Name</span>}
              rules={[
                { required: true, message: "Please input Last Name" },
                {
                  validator: (rule, value) => {
                    if (value) {
                      const format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console\.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          "Restricted character/word(s) detected."
                        );
                      }
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <Input placeholder="Last Name" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item className="text-right mb-0">
          <Button type="primary" htmlType="submit">
            Save
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default EditUser;
