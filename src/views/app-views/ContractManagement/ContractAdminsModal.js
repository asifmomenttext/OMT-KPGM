import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Button,
  Table,
  Row,
  Col,
  message,
  Popconfirm,
  Tooltip,
  Alert,
} from "antd";
import { UserAddOutlined, DeleteOutlined } from "@ant-design/icons";
import validator from "validator";
// eslint-disable-next-line no-unused-vars
import { connect } from "react-redux";
// eslint-disable-next-line no-unused-vars
import { checkUserByEmail, createNewUser } from "../../../apis/login/user";
import { RESET_ERROR_USER } from "../../../actions/types";
import {
  getContractAdminFunc,
  assignContractAdminFunc,
  deleteContractAdminFunc,
} from "../../../apis/dashboard/contract";

const RESTRICTED_FORMAT = /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;

const ContractAdminsModal = ({
  visible,
  onClose,
  contract,
  companyId,
  onSuccess,
  checkUserByEmail,
  createNewUser,
  isError,
  isErrorType,
  isUser,
  emailUserId,
  errMessage,
  resetUserError,
}) => {
  const [form] = Form.useForm();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const createAttemptedRef = useRef(false);

  const showCreateUser = isError && isErrorType === "COMPANY_MANAGEMENT";

  const loadAdmins = () => {
    if (!contract?.id || !companyId) return;
    setLoading(true);
    getContractAdminFunc({
      contract_id: contract.id,
      company: parseInt(companyId, 10),
    })
      .then((res) => {
        setLoading(false);
        if (res && res.data && res.data.statuscode === 200 && Array.isArray(res.data.data)) {
          setAdmins(res.data.data);
        } else {
          setAdmins([]);
        }
      })
      .catch(() => {
        setLoading(false);
        setAdmins([]);
      });
  };

  useEffect(() => {
    if (visible && contract?.id && companyId) {
      loadAdmins();
      form.resetFields();
      setErrorMsg("");
      setSuccessMsg("");
      resetUserError();
      createAttemptedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, contract?.id, companyId]);

  useEffect(() => {
    if (!createAttemptedRef.current) return;
    if (isError && errMessage) {
      setErrorMsg(errMessage);
      setAddLoading(false);
      createAttemptedRef.current = false;
    } else if (!isError) {
      setAddLoading(false);
      setSuccessMsg("User created. Click Add admin to assign.");
      createAttemptedRef.current = false;
    }
  }, [isError, errMessage]);

  const assignUserAsAdmin = async (userId) => {
    setAddLoading(true);
    setErrorMsg("");
    const res = await assignContractAdminFunc({
      contract_id: contract.id,
      company: parseInt(companyId, 10),
      user: userId,
      role: 1,
    });
    setAddLoading(false);
    if (res && res.data && res.data.statuscode === 200) {
      setSuccessMsg(res.data.message || "Admin added.");
      form.resetFields();
      loadAdmins();
      onSuccess && onSuccess();
      resetUserError();
    } else {
      setErrorMsg(res?.data?.message || "Failed to add admin.");
    }
  };

  const handleEmailChange = (e) => {
    const value = (e.target.value || "").trim();
    if (value && validator.isEmail(value)) {
      checkUserByEmail(value);
    }
  };

  const handleAdd = async () => {
    try {
      await form.validateFields(["email"]);
      const email = (form.getFieldValue("email") || "").trim();
      if (!email || !validator.isEmail(email)) {
        setErrorMsg("Please enter a valid email.");
        return;
      }
      if (showCreateUser) {
        setErrorMsg("User not found. Enter details below and click Create user, then click Add admin to assign.");
        return;
      }
      if (emailUserId == null) {
        setErrorMsg("Please enter a valid email (user is checked on change).");
        return;
      }
      setAddLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      await assignUserAsAdmin(emailUserId);
      setAddLoading(false);
    } catch (e) {
      if (e.errorFields) return;
      setAddLoading(false);
      setErrorMsg("Please enter a valid email.");
    }
  };

  const handleCreateUser = () => {
    form.validateFields(["email", "first_name", "last_name"]).then((values) => {
      const email = (values.email || "").trim();
      const first_name = (values.first_name || "").trim();
      const last_name = (values.last_name || "").trim();
      if (!validator.isEmail(email) || !first_name || !last_name) {
        setErrorMsg("Please enter valid email, first name and last name.");
        return;
      }
      setAddLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      createAttemptedRef.current = true;
      createNewUser(first_name, last_name, email);
    }).catch(() => {
      setErrorMsg("Please fill first name and last name.");
    });
  };

  const handleDelete = (admin) => {
    const userId = admin.user?.id ?? admin.id ?? admin.user_id ?? admin.user;
    if (!userId) {
      message.error("Cannot remove admin.");
      return;
    }
    deleteContractAdminFunc({
      contract_id: contract.id,
      company: parseInt(companyId, 10),
      user: userId,
    }).then((res) => {
      if (res && res.data && res.data.statuscode === 200) {
        message.success(res.data.message || "Admin removed.");
        loadAdmins();
        onSuccess && onSuccess();
      } else {
        message.error(res?.data?.message || "Failed to remove admin.");
      }
    });
  };

  return (
    <Modal
      title="Contract Admins"
      visible={visible}
      onCancel={() => {
        resetUserError();
        onClose();
      }}
      footer={null}
      width={720}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleAdd}>
        <Form.Item
          name="email"
          label="Add admin by email"
          className="mb-2"
          rules={[
            { required: true, message: "Please enter email" },
            { type: "email", message: "Please enter a valid email!" },
            ({ getFieldValue }) => ({
              validator() {
                const value = getFieldValue("email");
                if (value && validator.isEmail(value)) {
                  checkUserByEmail(value);
                }
                return Promise.resolve();
              },
            }),
            ({ getFieldValue }) => ({
              validator(rule, value) {
                if (value && RESTRICTED_FORMAT.test(value)) {
                  return Promise.reject(
                    "Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script"
                  );
                }
                return Promise.resolve();
              },
            }),
          ]}
        >
          <Input placeholder="Email Id" onChange={handleEmailChange} onKeyUp={handleEmailChange} />
        </Form.Item>
        {showCreateUser && (
          <div className="border rounded p-3 mb-3">
            <p className="text-danger mb-2">Please Enter User details to create a new user</p>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="first_name"
                  label="First Name"
                  className="mb-2"
                  rules={[
                    { required: true, message: "Required" },
                    {
                      validator(rule, value) {
                        if (value && RESTRICTED_FORMAT.test(value)) {
                          return Promise.reject(
                            "Restricted character/word(s) detected."
                          );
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
                  label="Last Name"
                  className="mb-2"
                  rules={[
                    { required: true, message: "Required" },
                    {
                      validator(rule, value) {
                        if (value && RESTRICTED_FORMAT.test(value)) {
                          return Promise.reject(
                            "Restricted character/word(s) detected."
                          );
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
            <Form.Item className="mb-0">
              <Button
                type="primary"
                htmlType="button"
                loading={addLoading}
                onClick={handleCreateUser}
              >
                Create user
              </Button>
            </Form.Item>
          </div>
        )}
        {!showCreateUser && (
          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<UserAddOutlined />} loading={addLoading}>
              Add admin
            </Button>
          </Form.Item>
        )}
        {errorMsg && <Alert type="error" showIcon message={errorMsg} className="mb-2" />}
        {successMsg && <Alert type="success" showIcon message={successMsg} className="mb-2" />}
      </Form>
      <div className="mt-3 pt-3 border-top">
        <strong>Admins ({(admins ?? []).length})</strong>
        <Table
          loading={loading}
          dataSource={admins ?? []}
          rowKey={(row) => row.id ?? row.user?.id ?? `${row.user?.email ?? row.email}-${row.user?.first_name ?? row.first_name}`}
          size="small"
          pagination={false}
          locale={{ emptyText: "No admins yet" }}
          columns={[
            {
              title: "First Name",
              key: "first_name",
              render: (_, row) => {
                const val = row.user?.first_name ?? row.first_name;
                return val != null && String(val).trim() ? String(val).trim() : "-";
              },
            },
            {
              title: "Last Name",
              key: "last_name",
              render: (_, row) => {
                const val = row.user?.last_name ?? row.last_name;
                return val != null && String(val).trim() ? String(val).trim() : "-";
              },
            },
            {
              title: "Email",
              key: "email",
              render: (_, row) => {
                const val = row.user?.email ?? row.email ?? row.user_email;
                return val != null ? String(val) : "-";
              },
            },
            {
              title: "Action",
              key: "action",
              width: 80,
              render: (_, record) => (
                <Popconfirm
                  title="Remove this admin?"
                  onConfirm={() => handleDelete(record)}
                  okText="Yes"
                  cancelText="No"
                >
                  <Tooltip title="Remove">
                    <DeleteOutlined className="text-danger" style={{ cursor: "pointer" }} />
                  </Tooltip>
                </Popconfirm>
              ),
            },
          ]}
        />
      </div>
    </Modal>
  );
};

const mapStateToProps = (state) => ({
  isError: state.user.isError,
  isErrorType: state.user.isErrorType,
  isUser: state.user.isUser,
  emailUserId: state.user.emailUserId,
  errMessage: state.user.errMessage,
});

const mapDispatchToProps = (dispatch) => ({
  checkUserByEmail: (email) => dispatch(checkUserByEmail(email)),
  createNewUser: (first_name, last_name, email) =>
    dispatch(createNewUser(first_name, last_name, email)),
  resetUserError: () => dispatch({ type: RESET_ERROR_USER }),
});

export default connect(mapStateToProps, mapDispatchToProps)(ContractAdminsModal);
