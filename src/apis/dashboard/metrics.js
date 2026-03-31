import axios from "axios";
import { BACKEND_URL_2 } from "actions/types";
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

export const getObligationStatusReportFunc = async (data) => {
  return post("metrics/get-obligation-status-report", data);
};

export const getDashboardDetailsFunc = async (data) => {
  return post("metrics/get-dashboard-details", data);
};

export const getObligationPriorityReportFunc = async (data) => {
  return post("metrics/get-obligation-priority-report", data);
};

export const getObligationFrequencyReportFunc = async (data) => {
  return post("metrics/get-obligation-frequency-report", data);
};

export const getComprehensiveObligationReportFunc = async (data) => {
  return post("metrics/get-comprehensive-obligation-report", data);
};

/** Start instances metrics job (returns tracking_id). */
export const getInstancesMetricsFunc = async (data) => {
  return post("metrics/get-instances-metrics", data);
};

/** Start report download (returns JSON with tracking_id). Same as KCRA metrics/download-compliance-data. */
export const startDownloadObligationReportFunc = async (data) => {
  return post("metrics/download-obligation-data", data);
};

/** Poll task status until file is ready. Same as KCRA project-management/get-task-status. */
export const getTaskStatusForReportFunc = async (data) => {
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL_2 + "project-management/get-task-status",
      data,
      { headers }
    );
    return response;
  } catch (error) {
    return null;
  }
};

/** User login report: metrics/user-login-reports. Use is_download: true for file download (blob). */
export const getUserLoginReportFunc = async (data, options = {}) => {
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL_2 + "metrics/user-login-reports",
      data,
      { headers, responseType: options.responseType || "json" }
    );
    return response;
  } catch (error) {
    return null;
  }
};

/** Get obligation overview / audit log categories for dashboard dropdown. Only runs when isAuthenticated is true. */
export const getObligationOverviewCategoriesFunc = async () => {
  if (!store.getState().auth?.isAuthenticated) return null;
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const company = parseInt(localStorage.getItem("company_selected"), 10);
    const response = await axios.post(
      BACKEND_URL_2 + "project-management/get-obligation-overview-filters",
      { company },
      { headers }
    );
    return response;
  } catch (error) {
    return null;
  }
};

/** Audit log download: project-management/download-audit-logs. category: ['Contracts','Obligations','TeamObligation','TeamObligationUsers','DueDateManager']. */
export const getDownloadAuditLogsFunc = async (data, options = {}) => {
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL_2 + "project-management/download-audit-logs",
      data,
      { headers, responseType: options.responseType || "json" }
    );
    return response;
  } catch (error) {
    return null;
  }
};

