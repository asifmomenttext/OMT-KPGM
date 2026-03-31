import { BACKEND_URL, BACKEND_URL_2 } from "actions/types";
import axios from "axios";

let listAuditors = null;
export const listAuditorsFunc = async (value) => {
  const url = "project-management/list-auditor";
  if (listAuditors !== null) {
    listAuditors.cancel("New Call made");
    listAuditors = null;
  }
  listAuditors = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL_2 + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: listAuditors.token,
    });
    return response.data;
  } catch (error) {
    return null;
  }
};

let assignAuditors = null;
export const assignAuditorsFunc = async (value) => {
  const url = "project-management/assign-auditor";
  if (assignAuditors !== null) {
    assignAuditors.cancel("New Call made");
    assignAuditors = null;
  }
  assignAuditors = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL_2 + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: assignAuditors.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};

let checkUser = null;
export const checkUserFunc = async (value) => {
  const url = "access/list-user-byemail";
  if (checkUser !== null) {
    checkUser.cancel("New Call made");
    checkUser = null;
  }
  checkUser = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: checkUser.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};

let createuser = null;
export const createuserFunc = async (value) => {
  const url = "access/register-user";
  if (createuser !== null) {
    createuser.cancel("New Call made");
    createuser = null;
  }
  createuser = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: createuser.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};

let deleteAuditors = null;
export const deleteAuditorsFunc = async (value) => {
  const url = "project-management/delete-auditor";
  if (deleteAuditors !== null) {
    deleteAuditors.cancel("New Call made");
    deleteAuditors = null;
  }
  deleteAuditors = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL_2 + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: deleteAuditors.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};

let getRole = null;
export const getRoleFunc = async (value) => {
  const url = "access/get-role";
  if (getRole !== null) {
    getRole.cancel("New Call made");
    getRole = null;
  }
  getRole = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: getRole.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};

let auditorCompliance = null;
export const auditorComplianceFunc = async (value) => {
  const url = "operations/list-instance-for-audit";
  if (auditorCompliance !== null) {
    auditorCompliance.cancel("New Call made");
    auditorCompliance = null;
  }
  auditorCompliance = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL_2 + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: auditorCompliance.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};

let auditDivInstance = null;
export const auditDivInstanceFunc = async (value) => {
  const url = "operations/audit-team-instance";
  if (auditDivInstance !== null) {
    auditDivInstance.cancel("New Call made");
    auditDivInstance = null;
  }
  auditDivInstance = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL_2 + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: auditDivInstance.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};

let downloadFileUrlData = null;
export const downloadFileUrl = async (value) => {
  const url = "project-management/get-download-url";
  if (downloadFileUrlData !== null) {
    downloadFileUrlData.cancel("New Call made");
    downloadFileUrlData = null;
  }
  downloadFileUrlData = axios.CancelToken.source();
  try {
    const response = await axios.post(BACKEND_URL_2 + url, value, {
      headers: {
        "Content-Type": "application/json",
      },
      cancelToken: downloadFileUrlData.token,
    });
    return response;
  } catch (error) {
    return null;
  }
};
