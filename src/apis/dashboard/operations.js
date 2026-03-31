import { BACKEND_URL_2 } from "actions/types";
import axios from "axios";
import store from "../../redux/store";

const post = async (path, data) => {
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(BACKEND_URL_2 + path, data, { headers });
    return response;
  } catch (error) {
    return null;
  }
};

const postMultipart = async (path, formData) => {
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "multipart/form-data" };
    if (token) headers.Authorization = token;
    const response = await axios.post(BACKEND_URL_2 + path, formData, { headers });
    return response;
  } catch (error) {
    return null;
  }
};

export const listContractByUserFunc = async (data) => {
  return post("operations/list-contract-by-user", data);
};

export const listTimeInstancesFunc = async (data) => {
  return post("operations/list-time-instances", data);
};

export const listEventInstancesFunc = async (data) => {
  return post("operations/list-event-instances", data);
};

export const changeDueDateFunc = async (data) => {
  return post("operations/change-due-date", data);
};

export const delegateTeamUserFunc = async (data) => {
  return post("project-management/delegate-team-user", data);
};

export const listInstanceObligationFunc = async (data) => {
  if (!store.getState().auth?.isAuthenticated) return null;
  return post("operations/list-instance-obligation", data);
};

export const getInstanceDetailFunc = async (data) => {
  return post("operations/get-team-instance-detail", data);
};

export const getInstanceSavedDataFunc = async (data) => {
  return post("operations/get-team-instance", data);
};

export const saveInstanceFunc = async (data) => {
  return post("operations/save-instance", data);
};

export const submitInstanceFunc = async (data) => {
  return post("operations/submit-instance", data);
};

export const saveRemarksFunc = async (data) => {
  return post("operations/save-remarks", data);
};

/** Add remark for escalator2/escalator3 (KCRA: operations/add-remark with role). */
export const addRemarkFunc = async (data) => {
  return post("operations/add-remark", data);
};

export const deleteInstanceFileFunc = async (data) => {
  return post("project-management/delete-files", data);
};

export const getDownloadUrlFunc = async (data) => {
  return post("project-management/get-download-url", data);
};

export const uploadInstanceFilesFunc = async (formData) => {
  return postMultipart("project-management/upload-obligation", formData);
};

export const listApprovalTaskFunc = async (data) => {
  return post("operations/list-instance-for-approval", data);
};

export const approvalMultiInstanceFunc = async (data) => {
  return post("operations/team-instance-approve", data);
};

export const listAuditTaskFunc = async (data) => {
  return post("operations/list-instance-for-audit", data);
};

export const auditDivInstanceFunc = async (data) => {
  return post("operations/audit-team-instance", data);
};

/** Trigger event (event-based obligation). KCRA: operations/event-instance-action. */
export const triggerEventInstanceFunc = async (payload) => {
  return post("operations/event-instance-action", payload);
};
