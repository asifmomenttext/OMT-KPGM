import React, { useEffect, useRef, useState } from "react";
import {
  Card,
  Form,
  Input,
  Button,
  Row,
  Col,
  message,
  Spin,
  Select,
  Switch,
  InputNumber,
  Tooltip,
} from "antd";
import { ArrowLeftOutlined, PlusOutlined, MinusCircleOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import { useHistory, useParams, useLocation } from "react-router-dom";
import { connect } from "react-redux";
import { createObligationFunc, editObligationFunc, getObligationFunc } from "../../../apis/dashboard/obligation";
import { listContractFunc } from "../../../apis/dashboard/contract";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import { FREQUENCY_OPTIONS } from "../../../configs/FrequencyOptions";

const { Option } = Select;

const TYPES_OPTIONS = ["Time Based", "Event Based"];
const PERFORMANCE_TYPE_OPTIONS = ["Deliverable", "Milestone", "Obligation"];
const CATEGORIES = [
  "Financial",
  "Operational",
  "Audit",
  "Audits & Internal Controls",
  "Data Protection",
  "Policies and Regulatory",
  "Business Continuity Plan",
  "Quality Assurance",
  "Resourcing",
];
const PRIORITY_OPTIONS = ["High", "Medium", "Low"];
const RESPONSIBILITY_OPTIONS = ["Client", "Supplier", "Both - Client & Supplier"];
const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];
const WEEK_DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
];
const TYPES_TIME_BASED = "Time Based";
const TYPES_EVENT_BASED = "Event Based";
const TIME_BASED_FREQUENCY_OPTIONS = FREQUENCY_OPTIONS.filter((opt) => opt !== "One time");
const DEFAULT_TIME_BASED_FREQUENCY = "Daily";
const DEFAULT_EVENT_BASED_FREQUENCY = "One time";

const ObligationForm = ({
  companyId: companyIdProp,
  isAuthenticated,
  authLoading,
  companyRole,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetchingObligation, setFetchingObligation] = useState(false);
  const [contractList, setContractList] = useState([]);
  const history = useHistory();
  const { id } = useParams();
  const location = useLocation();
  const isEdit = Boolean(id);
  const companyId = companyIdProp || localStorage.getItem("company_selected");
  const isMountedRef = useRef(true);
  const contractIdFromQuery = location.search ? new URLSearchParams(location.search).get("contract_id") : null;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const company = companyId ? parseInt(companyId, 10) : parseInt(localStorage.getItem("company_selected"), 10);
    if (!company || isNaN(company)) return;
    listContractFunc({ company })
      .then((res) => {
        if (!isMountedRef.current) return;
        if (res?.data?.statuscode === 200 && Array.isArray(res?.data?.data)) {
          setContractList((res.data.data || []).filter((c) => c.isActive !== false));
        } else {
          setContractList([]);
        }
      })
      .catch(() => {
        if (isMountedRef.current) setContractList([]);
      });
  }, [isAuthenticated, companyId]);

  useEffect(() => {
    if (isEdit && id && companyId) {
      setFetchingObligation(true);
      getObligationFunc({ id: parseInt(id, 10), company: parseInt(companyId, 10) })
        .then((res) => {
          const data = res?.data?.data || res?.data;
          if (isMountedRef.current && data) setFormFromObligation(data);
        })
        .catch(() => {
          if (isMountedRef.current) message.error("Failed to load obligation.");
        })
        .finally(() => {
          if (isMountedRef.current) setFetchingObligation(false);
        });
    } else if (!isEdit) {
      form.setFieldsValue({
        obligation_meta: [{ label: "", value: "" }],
        notification_required: false,
        proof_required: false,
        contract_id: contractIdFromQuery ? parseInt(contractIdFromQuery, 10) : undefined,
      });
    }
  }, [isEdit, id, companyId, contractIdFromQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const setFormFromObligation = (data) => {
    const obligationMeta =
      data.obligation_meta && typeof data.obligation_meta === "object"
        ? Array.isArray(data.obligation_meta)
          ? data.obligation_meta
          : Object.entries(data.obligation_meta).map(([label, value]) => ({ label, value }))
        : [];
    const typesVal = data.types ?? undefined;
    const frequencyVal =
      typesVal === TYPES_EVENT_BASED
        ? DEFAULT_EVENT_BASED_FREQUENCY
        : (data.frequency ?? DEFAULT_TIME_BASED_FREQUENCY);
    form.setFieldsValue({
      contract_id: data.contract_id,
      o_title: data.o_title ?? undefined,
      o_code: data.o_code ?? undefined,
      o_description: data.o_description ?? undefined,
      types: typesVal,
      o_category: data.o_category ?? undefined,
      clause_no: data.clause_no ?? undefined,
      clause_name: data.clause_name ?? undefined,
      performance_type: data.performance_type ?? undefined,
      priority: data.priority ?? undefined,
      obligation_function: data.function ?? undefined,
      page_no: data.page_no ?? undefined,
      frequency: frequencyVal,
      status: data.status ?? undefined,
      responsibility: data.responsibility ?? undefined,
      days: data.days != null ? data.days : undefined,
      start_month: data.start_month != null ? data.start_month : undefined,
      start_year: data.start_year != null ? data.start_year : undefined,
      owner_reminder: data.owner_reminder ?? undefined,
      esc1_days: data.esc1_days ?? undefined,
      esc2_days: data.esc2_days ?? undefined,
      esc3_days: data.esc3_days ?? undefined,
      notification_required: data.notification_required === true,
      proof_required: data.proof_required === true,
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
      const contractId = values.contract_id;
      if (!contractId) {
        message.error("Please select a contract.");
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
      const toInt = (v) => (v != null && v !== "" && !Number.isNaN(Number(v)) ? parseInt(Number(v), 10) : null);
      const payload = {
        contract: parseInt(contractId, 10),
        contract_id: parseInt(contractId, 10),
        company: parseInt(company, 10),
        obligation_meta: obligation_meta.length ? obligation_meta : null,
        o_code: str(values.o_code),
        o_title: str(values.o_title),
        o_description: str(values.o_description),
        types: str(values.types),
        o_category: str(values.o_category),
        clause_no: toInt(values.clause_no),
        clause_name: str(values.clause_name),
        performance_type: str(values.performance_type),
        priority: str(values.priority),
        function: str(values.obligation_function),
        page_no: toInt(values.page_no),
        frequency: str(values.frequency),
        status: str(values.status),
        responsibility: str(values.responsibility),
        days: toInt(values.days),
        start_month: toInt(values.start_month),
        start_year: toInt(values.start_year),
        owner_reminder: toInt(values.owner_reminder),
        esc1_days: toInt(values.esc1_days),
        esc2_days: toInt(values.esc2_days),
        esc3_days: toInt(values.esc3_days),
        notification_required: !!values.notification_required,
        proof_required: !!values.proof_required,
        isActive: true,
      };
      setLoading(true);
      if (isEdit && id) {
        const res = await editObligationFunc({ id: parseInt(id, 10), ...payload });
        if (!isMountedRef.current) return;
        const ok = res?.data?.statuscode === 200 || res?.data?.statusCode === 200;
        if (res && ok) {
          message.success(res.data?.message || "Obligation updated.");
          history.push(`${APP_PREFIX_PATH}/obligation-management`);
        } else {
          message.error(res?.data?.message || "Update failed. Please try again.");
        }
      } else {
        const res = await createObligationFunc(payload);
        if (!isMountedRef.current) return;
        const ok = res?.data?.statuscode === 200 || res?.data?.statusCode === 200;
        if (res && ok) {
          message.success(res.data?.message || "Obligation created.");
          history.push(`${APP_PREFIX_PATH}/obligation-management`);
        } else {
          message.error(res?.data?.message || "Create failed. Please try again.");
        }
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      if (err?.errorFields) {
        message.warning("Please fix the errors in the form.");
        return;
      }
      message.error(err?.data?.message || err?.message || "Something went wrong. Please try again.");
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  if (!isAuthenticated && !authLoading) return null;
  if (
    isAuthenticated &&
    !authLoading &&
    (companyRole === "PROJECT-ADMIN" || companyRole === "CUSTOM-USER" || companyRole === "USER")
  ) {
    window.location.href = "/app";
    return null;
  }

  return (
    <div>
      <Card
        title={isEdit ? "Edit Obligation" : "Add Obligation"}
        extra={
          <Tooltip title="Back">
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => history.push(`${APP_PREFIX_PATH}/obligation-management`)}
            />
          </Tooltip>
        }
      >
        <Spin spinning={fetchingObligation}>
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            initialValues={{
              obligation_meta: [{ label: "", value: "" }],
              notification_required: false,
              proof_required: false,
            }}
          >
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="contract_id" label="Contract" rules={[{ required: true, message: "Required" }]}>
                  <Select
                    placeholder="Select contract"
                    allowClear
                    showSearch
                    optionFilterProp="children"
                    disabled={!!contractIdFromQuery}
                  >
                    {contractList.map((c) => (
                      <Option key={c.id} value={c.id}>
                        {c.contract_name || c.c_title || `Contract ${c.id}`}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="o_title" label="Obligation Title" rules={[{ required: true, message: "Required" }]}>
                  <Input placeholder="Obligation title" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="o_code" label="Obligation Code" rules={[{ required: true, message: "Required" }]}>
                  <Input placeholder="Obligation code" />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24}>
                <Form.Item name="o_description" label="Description" rules={[{ required: true, message: "Required" }]}>
                  <Input.TextArea rows={2} placeholder="Description" />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="types" label="Type" rules={[{ required: true, message: "Required" }]}>
                  <Select
                    placeholder="Time Based / Event Based"
                    allowClear={!isEdit}
                    disabled={isEdit}
                    onChange={(val) => {
                      if (val === TYPES_EVENT_BASED) {
                        form.setFieldsValue({ frequency: DEFAULT_EVENT_BASED_FREQUENCY });
                      } else if (val === TYPES_TIME_BASED) {
                        form.setFieldsValue({ frequency: DEFAULT_TIME_BASED_FREQUENCY });
                      }
                    }}
                  >
                    {TYPES_OPTIONS.map((opt) => (
                      <Option key={opt} value={opt}>
                        {opt}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="o_category" label="Category">
                  <Select placeholder="Select category" allowClear>
                    {CATEGORIES.map((opt) => (
                      <Option key={opt} value={opt}>
                        {opt}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="clause_no" label="Clause No">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="clause_name" label="Clause Name">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="performance_type" label="Performance Type">
                  <Select placeholder="Select" allowClear>
                    {PERFORMANCE_TYPE_OPTIONS.map((opt) => (
                      <Option key={opt} value={opt}>
                        {opt}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="priority" label="Priority">
                  <Select placeholder="Select" allowClear>
                    {PRIORITY_OPTIONS.map((opt) => (
                      <Option key={opt} value={opt}>
                        {opt}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="obligation_function" label="Function">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="page_no" label="Page No">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item noStyle shouldUpdate={(prev, curr) => prev.types !== curr.types}>
                  {({ getFieldValue, setFieldsValue }) => {
                    const types = getFieldValue("types");
                    const isEventBased = types === TYPES_EVENT_BASED;
                    if (isEventBased) {
                      const freq = getFieldValue("frequency");
                      if (freq !== DEFAULT_EVENT_BASED_FREQUENCY) {
                        setFieldsValue({ frequency: DEFAULT_EVENT_BASED_FREQUENCY });
                      }
                    } else if (types === TYPES_TIME_BASED) {
                      const freq = getFieldValue("frequency");
                      if (!freq || freq === DEFAULT_EVENT_BASED_FREQUENCY) {
                        setFieldsValue({ frequency: DEFAULT_TIME_BASED_FREQUENCY });
                      }
                    }
                    return (
                      <Form.Item name="frequency" label="Frequency" rules={[{ required: true, message: "Required" }]}>
                        <Select
                          placeholder="Select frequency"
                          allowClear={!isEventBased}
                          disabled={isEventBased}
                        >
                          {(isEventBased ? ["One time"] : TIME_BASED_FREQUENCY_OPTIONS).map((opt) => (
                            <Option key={opt} value={opt}>
                              {opt}
                            </Option>
                          ))}
                        </Select>
                      </Form.Item>
                    );
                  }}
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="responsibility" label="Responsibility">
                  <Select placeholder="Select" allowClear>
                    {RESPONSIBILITY_OPTIONS.map((opt) => (
                      <Option key={opt} value={opt}>
                        {opt}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            <Form.Item noStyle shouldUpdate={(prev, curr) => prev.types !== curr.types || prev.frequency !== curr.frequency}>
              {({ getFieldValue }) => {
                const types = getFieldValue("types");
                const isTimeBased = types === TYPES_TIME_BASED;
                const isWeekly = String(getFieldValue("frequency") || "").trim().toLowerCase() === "weekly";
                return (
                  <div className="border rounded p-3 mb-3">
                    <Row gutter={16}>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item
                          name="owner_reminder"
                          label="Owner Reminder (days)"
                          rules={[{ required: true, message: "Required" }]}
                        >
                          <InputNumber min={0} style={{ width: "100%" }} placeholder="0" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item name="esc1_days" label="Escalation 1 (days)" rules={[{ required: true, message: "Required" }]}>
                          <InputNumber min={0} style={{ width: "100%" }} placeholder="0" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item name="esc2_days" label="Escalation 2 (days)" rules={[{ required: true, message: "Required" }]}>
                          <InputNumber min={0} style={{ width: "100%" }} placeholder="0" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item name="esc3_days" label="Escalation 3 (days)" rules={[{ required: true, message: "Required" }]}>
                          <InputNumber min={0} style={{ width: "100%" }} placeholder="0" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item
                          name="days"
                          label="Days"
                          required={isTimeBased}
                          dependencies={["types", "frequency"]}
                          rules={[
                            {
                              validator: (_, value) => {
                                const t = form.getFieldValue("types");
                                if (t === TYPES_TIME_BASED && (value == null || value === "")) {
                                  return Promise.reject(new Error("Required for Time Based"));
                                }
                                return Promise.resolve();
                              },
                            },
                          ]}
                        >
                          {isWeekly ? (
                            <Select placeholder="Select week day" allowClear>
                              {WEEK_DAYS.map((d) => (
                                <Option key={d.value} value={d.value}>
                                  {d.label}
                                </Option>
                              ))}
                            </Select>
                          ) : (
                            <InputNumber min={0} style={{ width: "100%" }} placeholder="Days" />
                          )}
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item
                          name="start_month"
                          label="Start Month"
                          required={isTimeBased}
                          dependencies={["types"]}
                          rules={[
                            {
                              validator: (_, value) => {
                                const t = form.getFieldValue("types");
                                if (t === TYPES_TIME_BASED && (value == null || value === "")) {
                                  return Promise.reject(new Error("Required for Time Based"));
                                }
                                return Promise.resolve();
                              },
                            },
                          ]}
                        >
                          <Select placeholder="Select month" allowClear>
                            {MONTHS.map((m) => (
                              <Option key={m.value} value={m.value}>
                                {m.label}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item
                          name="start_year"
                          label="Start Year"
                          required={isTimeBased}
                          dependencies={["types"]}
                          rules={[
                            {
                              validator: (_, value) => {
                                const t = form.getFieldValue("types");
                                if (t === TYPES_TIME_BASED && (value == null || value === "")) {
                                  return Promise.reject(new Error("Required for Time Based"));
                                }
                                return Promise.resolve();
                              },
                            },
                          ]}
                        >
                          <InputNumber min={2000} max={2100} style={{ width: "100%" }} placeholder="e.g. 2025" />
                        </Form.Item>
                      </Col>
                    </Row>
                  </div>
                );
              }}
            </Form.Item>

            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="notification_required" label="Notification Required" valuePropName="checked">
                  <Switch />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="proof_required" label="Proof Required" valuePropName="checked" rules={[{ required: true, message: "Required" }]}>
                  <Switch />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Obligation meta (label / value)">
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
                    <Button type="dashed" onClick={() => add({ label: "", value: "" })} block icon={<PlusOutlined />}>
                      Add field
                    </Button>
                  </>
                )}
              </Form.List>
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} icon={<CheckOutlined />}>
                {isEdit ? "Update" : "Save"}
              </Button>
              <Button
                icon={<CloseOutlined />}
                onClick={() => history.push(`${APP_PREFIX_PATH}/obligation-management`)}
                style={{ marginLeft: 8 }}
              >
                Cancel
              </Button>
            </Form.Item>
          </Form>
        </Spin>
      </Card>
    </div>
  );
};

const mapStateToProps = (state) => ({
  companyId: localStorage.getItem("company_selected") || state.auth?.data?.company_id,
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
  companyRole: state.auth.companyRole,
});

export default connect(mapStateToProps)(ObligationForm);
