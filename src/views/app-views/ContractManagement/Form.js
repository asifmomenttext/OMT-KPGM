import React, { useEffect, useRef, useState } from "react";
import {
  Card,
  Form,
  Input,
  Button,
  Row,
  Col,
  DatePicker,
  message,
  Spin,
  InputNumber,
  Switch,
  Select,
  Tooltip,
  Upload,
  Table,
} from "antd";
import { ArrowLeftOutlined, PlusOutlined, MinusCircleOutlined, CheckOutlined, CloseOutlined, UploadOutlined, DeleteOutlined, DownloadOutlined } from "@ant-design/icons";
import { useHistory, useParams } from "react-router-dom";
import { connect } from "react-redux";
import {
  createContractFunc,
  editContractFunc,
  getContractFunc,
  uploadContractFileFunc,
  getContractFileDownloadUrlFunc,
  deleteContractFileFunc,
} from "../../../apis/dashboard/contract";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import { BACKEND_URL_2 } from "../../../actions/types";
import moment from "moment";

const parseDate = (value) => {
  if (value == null || value === "") return null;
  if (moment.isMoment(value) && value.isValid()) return value;
  if (typeof value === "string") {
    const ddmmyyyy = moment(value, "DD-MM-YYYY", true);
    if (ddmmyyyy.isValid()) return ddmmyyyy;
    const iso = moment(value, moment.ISO_8601, true);
    if (iso.isValid()) return iso;
  }
  const any = moment(value);
  return any.isValid() ? any : null;
};

const { Option } = Select;

const CONTRACT_TYPES = ["MSA", "SOW", "Amendment", "Other Contracts"];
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
const STATUS_OPTIONS = ["Inactive", "Draft", "In-progress", "Completed", "Archived", "Deleted"];

const ContractForm = ({ companyId: companyIdProp, isAuthenticated, authLoading, companyRole }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetchingContract, setFetchingContract] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const history = useHistory();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const disablePastExpiryDate = (current) =>
    !isEdit &&
    !!current &&
    current.valueOf() < moment().startOf("day").valueOf();
  const companyId = companyIdProp || localStorage.getItem("company_selected");
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (isEdit && id && companyId) {
      setFetchingContract(true);
      getContractFunc({ contract_id: parseInt(id, 10), company: parseInt(companyId, 10) })
        .then((res) => {
          const data = res?.data?.data || res?.data;
          if (isMountedRef.current && data) {
            setFormFromContract(data);
            setUploadedFiles(Array.isArray(data.files) ? data.files : []);
          }
        })
        .catch(() => {
          if (isMountedRef.current) message.error("Failed to load contract.");
        })
        .finally(() => {
          if (isMountedRef.current) setFetchingContract(false);
        });
    } else if (!isEdit) {
      form.setFieldsValue({
        contract_meta: [{ label: "", value: "" }],
        amendment_meta: [{ label: "", value: "" }],
        amendment: false,
      });
    }
  }, [isEdit, id, companyId]); // eslint-disable-line react-hooks/exhaustive-deps

  const setFormFromContract = (data) => {
    const contractMeta = Array.isArray(data.contract_meta)
      ? data.contract_meta
      : data.contract_meta && typeof data.contract_meta === "object"
      ? Object.entries(data.contract_meta).map(([label, value]) => ({ label, value }))
      : [];
    const amendmentMeta = Array.isArray(data.amendment_meta)
      ? data.amendment_meta
      : data.amendment_meta && typeof data.amendment_meta === "object"
      ? Object.entries(data.amendment_meta).map(([label, value]) => ({ label, value }))
      : [];
    form.setFieldsValue({
      c_title: data.contract_name || data.c_title,
      c_code: data.c_code ?? undefined,
      c_description: data.c_description ?? undefined,
      c_type: data.c_type ?? undefined,
      c_category: data.c_category ?? undefined,
      contracting_entity: data.contracting_entity ?? undefined,
      party_name: data.party_name ?? undefined,
      counterparty_name: data.counterparty_name ?? undefined,
      c_status: data.c_status ?? undefined,
      amendment: data.amendment === true,
      amendment_meta: amendmentMeta.length > 0 ? amendmentMeta : [{ label: "", value: "" }],
      effective_date: parseDate(data.effective_date),
      expiry_date: parseDate(data.expiry_date),
      business_line: data.business_line ?? undefined,
      currency: data.currency ?? undefined,
      tcv: data.tcv != null ? data.tcv : undefined,
      isActive: true,
      contract_meta: contractMeta.length > 0 ? contractMeta : [{ label: "", value: "" }],
    });
  };

  const loadUploadedFiles = async (contractId) => {
    if (!contractId || !companyId) return;
    setFilesLoading(true);
    const res = await getContractFunc({ contract_id: parseInt(contractId, 10), company: parseInt(companyId, 10) });
    if (isMountedRef.current) {
      setFilesLoading(false);
      const data = res?.data?.data || res?.data;
      setUploadedFiles(Array.isArray(data?.files) ? data.files : []);
    }
  };

  const handleDownloadFile = async (file) => {
    const res = await getContractFileDownloadUrlFunc({
      category: "CONTRACT_META",
      file_id: file.id,
      fileName: file.original_file_name ?? file.file_name,
    });
    if (res?.data?.statuscode === 200) {
      const response = res.data;
      const downloadUrl =
        response?.data?.url ??
        response?.url ??
        (typeof response?.data === "string" ? response.data : null);
      if (!downloadUrl) {
        message.error("Failed to get download link.");
        return;
      }
      const values = {
        fileName: file.original_file_name ?? file.file_name ?? "download",
      };
      const req = new XMLHttpRequest();
      req.open("GET", BACKEND_URL_2 + downloadUrl, true);
      req.setRequestHeader("Authorization", localStorage.getItem("token"));
      req.responseType = "blob";
      req.onload = function () {
        const blob = req.response;
        const link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.target = "_blank";
        link.download = values.fileName;
        link.click();
        window.URL.revokeObjectURL(link.href);
      };
      req.send();
    } else {
      message.error("Failed to get download link.");
    }
  };

  const handleDeleteUploadedFile = async (file) => {
    const res = await deleteContractFileFunc({ file_id: file.id });
    if (res?.data?.statuscode === 200) {
      message.success("File deleted.");
      loadUploadedFiles(id);
    } else {
      message.error("Failed to delete file.");
    }
  };

  const uploadFiles = async (cCode) => {
    if (!fileList.length || !cCode) return;
    setUploadingFiles(true);
    for (const file of fileList) {
      const fd = new FormData();
      fd.append("file", file.originFileObj ?? file);
      fd.append("company", companyId);
      fd.append("category", "CONTRACT_META");
      fd.append("report_number", cCode);
      const res = await uploadContractFileFunc(fd);
      if (!res || res?.data?.statuscode !== 200) {
        message.error(`Failed to upload: ${file.name}`);
      }
    }
    if (isMountedRef.current) {
      setUploadingFiles(false);
      setFileList([]);
      if (id) await loadUploadedFiles(id);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const company = companyId || localStorage.getItem("company_selected");
      if (!company) {
        message.error("Please select a company first.");
        return;
      }
      if (uploadedFiles.length === 0 && fileList.length === 0) {
        message.error("Please upload at least one file. File upload is compulsory.");
        return;
      }
      const contractMetaArr = values.contract_meta || [];
      const contract_meta = contractMetaArr
        .filter((item) => item && (item.label || "").toString().trim() !== "")
        .map((item) => ({
          label: (item.label || "").toString().trim(),
          value: (item.value != null ? String(item.value) : "").trim(),
        }));
      const amendmentMetaArr = values.amendment_meta || [];
      const amendment_meta = amendmentMetaArr
        .filter((item) => item && (item.label || "").toString().trim() !== "")
        .map((item) => ({
          label: (item.label || "").toString().trim(),
          value: (item.value != null ? String(item.value) : "").trim(),
        }));
      const toDate = (v) => (v && (v.toISOString ? v.toISOString() : v)) || null;
      const str = (v) => (v == null || v === "") ? "" : String(v).trim();
      const num = (v) => (v == null || v === "" || Number.isNaN(Number(v))) ? null : Number(v);
      const payload = {
        company: parseInt(company, 10),
        c_title: str(values.c_title),
        c_description: str(values.c_description),
        c_type: str(values.c_type),
        effective_date: toDate(values.effective_date),
        expiry_date: toDate(values.expiry_date),
        contract_meta: contract_meta.length ? contract_meta : null,
        c_code: str(values.c_code),
        c_category: str(values.c_category),
        contracting_entity: str(values.contracting_entity),
        party_name: str(values.party_name),
        counterparty_name: str(values.counterparty_name),
        c_status: isEdit ? str(values.c_status) : "Draft",
        amendment: !!values.amendment,
        amendment_meta: amendment_meta.length ? amendment_meta : null,
        business_line: str(values.business_line),
        currency: str(values.currency),
        tcv: num(values.tcv),
        isActive: true,
      };
      setLoading(true);
      if (isEdit && id) {
        const res = await editContractFunc({ contract_id: parseInt(id, 10), ...payload });
        if (!isMountedRef.current) return;
        const ok = res?.data?.statuscode === 200 || res?.data?.statusCode === 200;
        if (res && ok) {
          await uploadFiles(values.c_code);
          if (!isMountedRef.current) return;
          message.success(res.data?.message || "Contract updated.");
          history.push(`${APP_PREFIX_PATH}/contract-management`);
        } else {
          message.error(res?.data?.message || "Update failed. Please try again.");
        }
      } else {
        const res = await createContractFunc(payload);
        if (!isMountedRef.current) return;
        const ok = res?.data?.statuscode === 200 || res?.data?.statusCode === 200;
        if (res && ok) {
          if (values.c_code) await uploadFiles(values.c_code);
          if (!isMountedRef.current) return;
          message.success(res.data?.message || "Contract created.");
          history.push(`${APP_PREFIX_PATH}/contract-management`);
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
        title={isEdit ? "Edit Contract" : "Add Contract"}
        extra={
          <Tooltip title="Back">
            <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => history.push(`${APP_PREFIX_PATH}/contract-management`)} />
          </Tooltip>
        }
      >
        <Spin spinning={fetchingContract}>
          <Form form={form} layout="vertical" onFinish={handleSubmit} initialValues={{ amendment: false }}>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="c_title" label="Contract Title" rules={[{ required: true }]}>
                  <Input placeholder="Contract title" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="c_code" label="Contract Code">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="c_type" label="Contract Type" rules={[{ required: true }]}>
                  <Select placeholder="Select contract type" allowClear>
                    {CONTRACT_TYPES.map((opt) => (
                      <Option key={opt} value={opt}>
                        {opt}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} md={24}>
                <Form.Item name="c_description" label="Description" rules={[{ required: true }]}>
                  <Input.TextArea rows={2} placeholder="Contract description" />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="c_category" label="Category">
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
                <Form.Item name="contracting_entity" label="Contracting Entity">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="party_name" label="Party Name">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="counterparty_name" label="Counterparty Name">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="c_status" label="Status">
                  <Select placeholder="Select status" allowClear>
                    {STATUS_OPTIONS.map((opt) => (
                      <Option key={opt} value={opt}>
                        {opt}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="effective_date" label="Effective Date" rules={[{ required: true }]}>
                  <DatePicker style={{ width: "100%" }} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="expiry_date" label="Expiry Date" rules={[{ required: true }]}>
                  <DatePicker style={{ width: "100%" }} disabledDate={disablePastExpiryDate} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="business_line" label="Business Line">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="currency" label="Currency">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="tcv" label="Total Contract Value">
                  <InputNumber style={{ width: "100%" }} placeholder="Optional" min={0} step={0.01} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="amendment" label="Amendment" valuePropName="checked">
                  <Switch />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item noStyle shouldUpdate={(prev, curr) => prev.amendment !== curr.amendment}>
              {() =>
                form.getFieldValue("amendment") === true ? (
                  <Form.Item label="Amendment meta (label / value)">
                    <Form.List name="amendment_meta">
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
                          <Button type="dashed" onClick={() => add({ label: "", value: "" })} icon={<PlusOutlined />}>
                            Add amendment field
                          </Button>
                        </>
                      )}
                    </Form.List>
                  </Form.Item>
                ) : null
              }
            </Form.Item>
            <Form.Item label="Contract meta (label / value)">
              <Form.List name="contract_meta">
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
                    <Button type="dashed" onClick={() => add({ label: "", value: "" })} icon={<PlusOutlined />}>
                      Add field
                    </Button>
                  </>
                )}
              </Form.List>
            </Form.Item>
            {/* ── Previously uploaded files ── */}
            {(isEdit || uploadedFiles.length > 0) && (
              <Form.Item label={`Uploaded Files (${uploadedFiles.length})`}>
                <Table
                  size="small"
                  loading={filesLoading}
                  pagination={false}
                  locale={{ emptyText: "No files uploaded yet" }}
                  dataSource={(uploadedFiles ?? []).map((f, i) => ({ ...f, _key: i }))}
                  rowKey={(r) => r.id ?? r._key}
                  columns={[
                    {
                      title: "File Name",
                      key: "name",
                      render: (_, r) => r.original_file_name ?? r.file_name ?? "—",
                    },
                    {
                      title: "Type",
                      key: "type",
                      width: 70,
                      render: (_, r) => {
                        const name = r.original_file_name ?? r.file_name ?? "";
                        return name.split(".").pop() || "—";
                      },
                    },
                    {
                      title: "Uploaded On",
                      dataIndex: "created_on",
                      key: "created_on",
                      width: 160,
                      render: (v) => v ? moment(v).format("DD-MM-YYYY HH:mm") : "—",
                    },
                    {
                      title: "Download",
                      key: "download",
                      width: 80,
                      render: (_, r) => (
                        <DownloadOutlined
                          style={{ fontSize: 16, color: "#1890ff", cursor: "pointer" }}
                          onClick={() => handleDownloadFile(r)}
                        />
                      ),
                    },
                    {
                      title: "Delete",
                      key: "delete",
                      width: 70,
                      render: (_, r) => (
                        <DeleteOutlined
                          style={{ fontSize: 16, color: "#ff4d4f", cursor: "pointer" }}
                          onClick={() => handleDeleteUploadedFile(r)}
                        />
                      ),
                    },
                  ]}
                />
              </Form.Item>
            )}

            {/* ── File Upload Section ── */}
            <Form.Item label={<span>Attachments <span style={{ color: "#ff4d4f" }}>*</span></span>}>
              <Upload.Dragger
                multiple
                beforeUpload={() => false}
                fileList={fileList}
                onChange={({ fileList: newList }) => setFileList(newList)}
                onRemove={(file) => setFileList((prev) => prev.filter((f) => f.uid !== file.uid))}
                style={{ marginBottom: fileList.length > 0 ? 8 : 0 }}
              >
                <p className="ant-upload-drag-icon">
                  <UploadOutlined style={{ fontSize: 24, color: "#1890ff" }} />
                </p>
                <p className="ant-upload-text">Click or drag files here to upload</p>
                <p className="ant-upload-hint" style={{ fontSize: 12 }}>
                  Files will be attached after the contract is saved
                </p>
              </Upload.Dragger>
              {fileList.length > 0 && (
                <Table
                  size="small"
                  className="mt-2 border"
                  pagination={false}
                  dataSource={(fileList ?? []).map((f, i) => ({ key: i, name: f.name, size: f.size }))}
                  columns={[
                    { title: "File", dataIndex: "name", key: "name" },
                    {
                      title: "Size",
                      dataIndex: "size",
                      key: "size",
                      render: (s) => s ? `${(s / 1024).toFixed(1)} KB` : "—",
                    },
                    {
                      title: "",
                      key: "del",
                      width: 40,
                      render: (_, row) => (
                        <DeleteOutlined
                          style={{ color: "red", cursor: "pointer" }}
                          onClick={() =>
                            setFileList((prev) => prev.filter((_, i) => i !== row.key))
                          }
                        />
                      ),
                    },
                  ]}
                />
              )}
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading || uploadingFiles}
                icon={<CheckOutlined />}
              >
                {isEdit ? "Update" : "Save"}
              </Button>
              <Button
                icon={<CloseOutlined />}
                onClick={() => history.push(`${APP_PREFIX_PATH}/contract-management`)}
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

export default connect(mapStateToProps)(ContractForm);
