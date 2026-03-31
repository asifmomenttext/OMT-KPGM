import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Button,
  Select,
  Row,
  Col,
  Alert,
} from "antd";
import { UserAddOutlined } from "@ant-design/icons";
import validator from "validator";
import { connect } from "react-redux";
import { checkUserByEmail, createNewUser } from "../../../apis/login/user";
import { RESET_ERROR_USER } from "../../../actions/types";
import {
  assignTeamOwnerFunc,
  assignTeamEscalator1Func,
  assignTeamEscalator2Func,
  assignTeamEscalator3Func,
} from "../../../apis/dashboard/obligation";

const RESTRICTED_FORMAT = /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;

const ROLE_OPTIONS = [
  { value: "owner", label: "Owner", assignFunc: assignTeamOwnerFunc },
  { value: "escalator1", label: "Escalator 1", assignFunc: assignTeamEscalator1Func },
  { value: "escalator2", label: "Escalator 2", assignFunc: assignTeamEscalator2Func },
  { value: "escalator3", label: "Escalator 3", assignFunc: assignTeamEscalator3Func },
];

const DEFAULT_ROLE_ID = 4;

const TeamObligationUserModal = ({
  visible,
  onClose,
  isAllSelected,
  obligationIds,
  excludedRowIds,
  companyId,
  teamId,
  onSuccess,
  checkUserByEmail,
  createNewUser,
  isError,
  isErrorType,
  emailUserId,
  errMessage,
  resetUserError,
}) => {
  const [form] = Form.useForm();
  const [assignRole, setAssignRole] = useState("owner");
  const [addLoading, setAddLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const createAttemptedRef = useRef(false);

  const showCreateUser = isError && isErrorType === "COMPANY_MANAGEMENT";

  useEffect(() => {
    if (visible) {
      form.resetFields();
      setErrorMsg("");
      setSuccessMsg("");
      setAssignRole("owner");
      resetUserError();
      createAttemptedRef.current = false;
    }
  }, [visible, form, resetUserError]);

  useEffect(() => {
    if (!createAttemptedRef.current) return;
    if (isError && errMessage) {
      setErrorMsg(errMessage);
      setAddLoading(false);
      createAttemptedRef.current = false;
    } else if (!isError) {
      setAddLoading(false);
      setSuccessMsg("User created. Enter email above and click Assign to assign.");
      createAttemptedRef.current = false;
    }
  }, [isError, errMessage]);

  const handleEmailChange = (e) => {
    const value = (e.target.value || "").trim();
    if (value && validator.isEmail(value)) {
      checkUserByEmail(value);
    }
  };

  const getAssignFunc = () => {
    const opt = ROLE_OPTIONS.find((o) => o.value === assignRole);
    return opt ? opt.assignFunc : assignTeamOwnerFunc;
  };

  const handleAssign = async () => {
    try {
      await form.validateFields(["email"]);
      const email = (form.getFieldValue("email") || "").trim();
      if (!email || !validator.isEmail(email)) {
        setErrorMsg("Please enter a valid email.");
        return;
      }
      if (showCreateUser) {
        setErrorMsg("User not found. Enter details below and click Create user, then click Assign.");
        return;
      }
      if (emailUserId == null) {
        setErrorMsg("Please enter a valid email (user is checked on change).");
        return;
      }
      const hasObligations = isAllSelected || (obligationIds?.length > 0);
      if (!hasObligations || !companyId || !teamId) {
        setErrorMsg("Missing obligation, company or team.");
        return;
      }
      setAddLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      const assignFunc = getAssignFunc();
      const payload = {
        company: parseInt(companyId, 10),
        team: teamId,
        role: DEFAULT_ROLE_ID,
        user: emailUserId,
      };
      if (isAllSelected) {
        payload.is_all = true;
        payload.ids = excludedRowIds ?? [];
      } else {
        payload.obligation_id = obligationIds;
      }
      const res = await assignFunc(payload);
      setAddLoading(false);
      if (res?.data?.statuscode === 200) {
        setSuccessMsg(res.data.message || "User assigned.");
        form.resetFields();
        resetUserError();
        onSuccess && onSuccess();
        onClose();
      } else {
        setErrorMsg(res?.data?.message || "Failed to assign user.");
      }
    } catch (e) {
      if (e.errorFields) return;
      setAddLoading(false);
      setErrorMsg("Please enter a valid email.");
    }
  };

  const handleCreateUser = () => {
    form
      .validateFields(["email", "first_name", "last_name"])
      .then((values) => {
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
      })
      .catch(() => {
        setErrorMsg("Please fill first name and last name.");
      });
  };

  return (
    <Modal
      title="Add User to Obligation(s)"
      visible={visible}
      onCancel={() => {
        resetUserError();
        onClose();
      }}
      footer={null}
      width={560}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item label="Assign as" className="mb-2">
          <Select
            value={assignRole}
            options={ROLE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={setAssignRole}
            style={{ width: "100%" }}
          />
        </Form.Item>
        <Form.Item
          name="email"
          label="Email"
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
                  return Promise.reject("Restricted character/word(s) detected.");
                }
                return Promise.resolve();
              },
            }),
          ]}
        >
          <Input
            placeholder="Email"
            onChange={handleEmailChange}
            onBlur={(e) => handleEmailChange(e)}
          />
        </Form.Item>
        {showCreateUser && (
          <div className="border rounded p-3 mb-3">
            <p className="mb-2">Enter details below and click Create user, then click Assign.</p>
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
                          return Promise.reject("Restricted character/word(s) detected.");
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
                          return Promise.reject("Restricted character/word(s) detected.");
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
              <Button type="primary" htmlType="button" loading={addLoading} onClick={handleCreateUser}>
                Create user
              </Button>
            </Form.Item>
          </div>
        )}
        {!showCreateUser && (
          <Form.Item>
            <Button type="primary" htmlType="button" icon={<UserAddOutlined />} loading={addLoading} onClick={handleAssign}>
              Assign
            </Button>
          </Form.Item>
        )}
        {errorMsg && <Alert type="error" showIcon message={errorMsg} className="mb-2" />}
        {successMsg && <Alert type="success" showIcon message={successMsg} className="mb-2" />}
      </Form>
    </Modal>
  );
};

const mapStateToProps = (state) => ({
  isError: state.user.isError,
  isErrorType: state.user.isErrorType,
  emailUserId: state.user.emailUserId,
  errMessage: state.user.errMessage,
});

const mapDispatchToProps = (dispatch) => ({
  checkUserByEmail: (email) => dispatch(checkUserByEmail(email)),
  createNewUser: (first_name, last_name, email) =>
    dispatch(createNewUser(first_name, last_name, email)),
  resetUserError: () => dispatch({ type: RESET_ERROR_USER }),
});

export default connect(mapStateToProps, mapDispatchToProps)(TeamObligationUserModal);
