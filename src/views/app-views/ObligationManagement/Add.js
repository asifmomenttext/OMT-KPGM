import React, { useEffect, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Button,
  Row,
  Col,
  Select,
  message,
  Spin,
} from "antd";
import { PlusOutlined, MinusCircleOutlined } from "@ant-design/icons";
import { createObligationFunc, editObligationFunc, getObligationFunc } from "../../../apis/dashboard/obligation";

const { Option } = Select;

const MONTHS = [
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
  { value: 6, label: "6" },
  { value: 7, label: "7" },
  { value: 8, label: "8" },
  { value: 9, label: "9" },
  { value: 10, label: "10" },
  { value: 11, label: "11" },
  { value: 12, label: "12" },
];

const AddObligation = ({ visible, cancel, onSuccess, editData, companyId, contractId }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (visible) {
      if (editData) {
        const company = companyId || localStorage.getItem("company_selected");
        if (editData.id && company) {
          setFetching(true);
          getObligationFunc({ id: editData.id, company: parseInt(company, 10) })
            .then((res) => {
              setFetching(false);
              const data = res?.data?.data || res?.data;
              if (data) {
                setFormFromObligation(data);
              } else {
                setFormFromObligation(editData);
              }
            })
            .catch(() => {
              setFetching(false);
              setFormFromObligation(editData);
            });
        } else {
          setFormFromObligation(editData);
        }
      } else {
        form.resetFields();
        form.setFieldsValue({
          contract_id: contractId ? parseInt(contractId, 10) : undefined,
          obligation_meta: [{ label: "", value: "" }],
        });
      }
    }
  }, [visible, editData?.id, companyId, contractId]); // eslint-disable-line react-hooks/exhaustive-deps

  const setFormFromObligation = (data) => {
    const obligationMeta = data.obligation_meta && typeof data.obligation_meta === "object"
      ? Array.isArray(data.obligation_meta)
        ? data.obligation_meta
        : Object.entries(data.obligation_meta).map(([label, value]) => ({ label, value }))
      : [];
    form.setFieldsValue({
      o_title: data.o_title,
      o_code: data.o_code,
      contract_id: data.contract_id,
      clause_name: data.clause_name,
      contract_type: data.contract_type,
      counterparty_name: data.counterparty_name,
      performance_type: data.performance_type,
      category: data.category,
      priority: data.priority,
      status: data.status,
      responsibility: data.responsibility,
      owner_reminder: data.owner_reminder,
      esc1_days: data.esc1_days,
      esc2_days: data.esc2_days,
      esc3_days: data.esc3_days,
      days: data.days,
      types: data.types,
      start_month: data.start_month,
      start_year: data.start_year,
      obligation_meta: obligationMeta.length > 0 ? obligationMeta : [{ label: "", value: "" }],
    });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const company = companyId || localStorage.getItem("company_selected");
      if (!company) {
        message.error("Please select a company first.");
        return;
      }
      const obligationMetaArr = values.obligation_meta || [];
      const obligation_meta = obligationMetaArr
        .filter((item) => item && (item.label || "").toString().trim() !== "")
        .map((item) => ({
          label: (item.label || "").toString().trim(),
          value: (item.value != null ? String(item.value) : "").trim(),
        }));
      const str = (v) => (v == null || v === "") ? "" : String(v).trim();

      setLoading(true);
      const payload = {
        contract_id: parseInt(values.contract_id, 10),
        company: parseInt(company, 10),
        obligation_meta: obligation_meta.length ? obligation_meta : null,
        clause_name: str(values.clause_name),
        contract_type: str(values.contract_type),
        counterparty_name: str(values.counterparty_name),
        performance_type: str(values.performance_type),
        category: str(values.category),
        priority: str(values.priority),
        status: str(values.status),
        responsibility: str(values.responsibility),
        owner_reminder: values.owner_reminder != null && values.owner_reminder !== "" ? Number(values.owner_reminder) : null,
        esc1_days: values.esc1_days != null && values.esc1_days !== "" ? Number(values.esc1_days) : null,
        esc2_days: values.esc2_days != null && values.esc2_days !== "" ? Number(values.esc2_days) : null,
        esc3_days: values.esc3_days != null && values.esc3_days !== "" ? Number(values.esc3_days) : null,
        days:
          values.days != null && values.days !== ""
            ? (() => {
                const n = parseInt(Number(values.days), 10);
                return Number.isFinite(n) && !Number.isNaN(n) ? n : null;
              })()
            : null,
        types: str(values.types),
        start_month: values.start_month != null && values.start_month !== "" ? Number(values.start_month) : null,
        start_year: values.start_year != null && values.start_year !== "" ? Number(values.start_year) : null,
      };

      if (editData && editData.id) {
        const res = await editObligationFunc({
          id: editData.id,
          o_title: str(values.o_title),
          o_code: str(values.o_code),
          ...payload,
        });
        setLoading(false);
        if (res && res.data && res.data.statuscode === 200) {
          message.success(res.data.message || "Obligation updated.");
          cancel();
          onSuccess && onSuccess();
        } else {
          const errMsg = res?.data?.message || "Failed to update obligation.";
          message.error(errMsg);
          if (res?.data?.errors && typeof res.data.errors === "object") {
            const fieldErrors = Object.entries(res.data.errors).map(([name, err]) => ({
              name,
              errors: Array.isArray(err) ? err : [err],
            }));
            form.setFields(fieldErrors);
          }
        }
      } else {
        const res = await createObligationFunc({
          o_title: str(values.o_title),
          ...payload,
        });
        setLoading(false);
        if (res && res.data && res.data.statuscode === 200) {
          message.success(res.data.message || "Obligation created.");
          cancel();
          onSuccess && onSuccess();
        } else {
          const errMsg = res?.data?.message || "Failed to create obligation.";
          message.error(errMsg);
          if (res?.data?.errors && typeof res.data.errors === "object") {
            const fieldErrors = Object.entries(res.data.errors).map(([name, err]) => ({
              name,
              errors: Array.isArray(err) ? err : [err],
            }));
            form.setFields(fieldErrors);
          }
        }
      }
    } catch (err) {
      if (err.errorFields) return;
      message.error("Please fill required fields.");
      setLoading(false);
    }
  };

  return (
    <Modal
      title={editData ? "Edit Obligation" : "Add Obligation"}
      visible={visible}
      onCancel={cancel}
      footer={null}
      width={900}
      destroyOnClose
    >
      <Spin spinning={fetching}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="o_title" label="Obligation Title" rules={[{ required: true, message: "Required" }]}>
                <Input placeholder="Obligation title" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="clause_name" label="Clause name" rules={[{ required: true, message: "Required" }]}>
                <Input placeholder="Clause name" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="contract_type" label="Contract Type" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select contract type">
                  <Option value="MSA">MSA</Option>
                  <Option value="SOW">SOW</Option>
                  <Option value="Amendment">Amendment</Option>
                  <Option value="Other Contracts">Other Contracts</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="contract_id" hidden>
            <Input type="hidden" />
          </Form.Item>

          <Row gutter={16}>
            {editData && (
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="o_code" label="Obligation Code" rules={[{ required: true, message: "Required" }]}>
                  <Input placeholder="Obligation code" />
                </Form.Item>
              </Col>
            )}
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="counterparty_name" label="Counterparty Name" rules={[{ required: true, message: "Required" }]}>
                <Input placeholder="Counterparty Name" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="performance_type" label="Performance Type" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select performance type">
                  <Option value="Deliverable">Deliverable</Option>
                  <Option value="Milestone">Milestone</Option>
                  <Option value="Obligation">Obligation</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="category" label="Category" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select category">
                  <Option value="Financial">Financial</Option>
                  <Option value="Operational">Operational</Option>
                  <Option value="Audit">Audit</Option>
                  <Option value="Audits & Internal Controls">Audits & Internal Controls</Option>
                  <Option value="Data Protection">Data Protection</Option>
                  <Option value="Policies and Regulatory">Policies and Regulatory</Option>
                  <Option value="Business Continuity Plan">Business Continuity Plan</Option>
                  <Option value="Quality Assurance">Quality Assurance</Option>
                  <Option value="Resourcing">Resourcing</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="priority" label="Priority" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select priority">
                  <Option value="High">High</Option>
                  <Option value="Medium">Medium</Option>
                  <Option value="Low">Low</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="status" label="Status" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select status">
                  <Option value="Inactive">Inactive</Option>
                  <Option value="Draft">Draft</Option>
                  <Option value="In-progress">In-progress</Option>
                  <Option value="Completed">Completed</Option>
                  <Option value="Archived">Archived</Option>
                  <Option value="Deleted">Deleted</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="responsibility" label="Responsibility" rules={[{ required: true, message: "Required" }]}>
                <Select placeholder="Select responsibility">
                  <Option value="Client">Client</Option>
                  <Option value="Supplier">Supplier</Option>
                  <Option value="Both - Client & Supplier">Both - Client & Supplier</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Obligation meta (key / value)" className="mb-1">
            <Form.List name="obligation_meta">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Row key={key} gutter={8} align="middle" style={{ marginBottom: 8 }}>
                      <Col span={10}>
                        <Form.Item {...restField} name={[name, "label"]} noStyle>
                          <Input placeholder="Label" />
                        </Form.Item>
                      </Col>
                      <Col span={10}>
                        <Form.Item {...restField} name={[name, "value"]} noStyle>
                          <Input placeholder="Value" />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <MinusCircleOutlined onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Form.Item>
                    <Button type="dashed" onClick={() => add({ label: "", value: "" })} block icon={<PlusOutlined />}>
                      Add field
                    </Button>
                  </Form.Item>
                </>
              )}
            </Form.List>
          </Form.Item>

          <div className="border rounded p-3 mb-3">
            <Row gutter={16}>
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="owner_reminder" label="Owner Reminder" rules={[{ required: true, message: "Required" }]}>
                  <Input type="number" min={0} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="esc1_days" label="Escalator 1 day" rules={[{ required: true, message: "Required" }]}>
                  <Input type="number" min={0} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="esc2_days" label="Escalator 2 day" rules={[{ required: true, message: "Required" }]}>
                  <Input type="number" min={0} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="esc3_days" label="Escalator 3 day" rules={[{ required: true, message: "Required" }]}>
                  <Input type="number" min={0} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item
                  name="days"
                  label="Days"
                  dependencies={["types"]}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (getFieldValue("types") === "Time Based" && (value == null || value === "")) {
                          return Promise.reject(new Error("Required for Time Based"));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                  getValueFromEvent={(e) => (e.target.value === "" ? undefined : Number(e.target.value))}
                  normalize={(v) => (v === "" || v == null ? undefined : Number(v))}
                >
                  <Input type="number" min={0} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item name="types" label="Type" rules={[{ required: true, message: "Required" }]}>
                  <Select placeholder="Select type">
                    <Option value="Time Based">Time Based</Option>
                    <Option value="Event Based">Event Based</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item
                  name="start_month"
                  label="Start Month"
                  dependencies={["types"]}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (getFieldValue("types") === "Time Based" && (value == null || value === "")) {
                          return Promise.reject(new Error("Required for Time Based"));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <Select placeholder="Select" allowClear>
                    {MONTHS.map((m) => (
                      <Option key={m.value} value={m.value}>
                        {m.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item
                  name="start_year"
                  label="Start Year"
                  dependencies={["types"]}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (getFieldValue("types") === "Time Based" && (value == null || value === "")) {
                          return Promise.reject(new Error("Required for Time Based"));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <Input type="number" placeholder="e.g. 2026" min={2000} max={2100} />
                </Form.Item>
              </Col>
            </Row>
          </div>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              {editData ? "Update" : "Create"}
            </Button>
            <Button onClick={cancel} style={{ marginLeft: 8 }}>
              Cancel
            </Button>
          </Form.Item>
        </Form>
      </Spin>
    </Modal>
  );
};

export default AddObligation;
