import { BACKEND_URL, BACKEND_URL_2 } from "actions/types";
import axios from "axios";

let listCXO = null;
export const listCXOAdminFunc = async (payload) => {
  if (listCXO != null) {
    listCXO.cancel("New Call made");
    listCXO = null;
  }
  listCXO = axios.CancelToken.source();
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL_2 + "project-management/list-cxo-admin",
      payload,
      { headers, cancelToken: listCXO.token }
    );
    return response.data;
  } catch (err) {
    return null;
  }
};

let deleteCXO = null;
export const deleteCXOAdminFunc = async (payload) => {
  if (deleteCXO != null) {
    deleteCXO.cancel("New Call made");
    deleteCXO = null;
  }
  deleteCXO = axios.CancelToken.source();
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL_2 + "project-management/delete-cxo-admin",
      payload,
      { headers, cancelToken: deleteCXO.token }
    );
    return response;
  } catch (err) {
    return null;
  }
};

let assignCXO = null;
export const assignCXOAdminFunc = async (payload) => {
  if (assignCXO != null) {
    assignCXO.cancel("New Call made");
    assignCXO = null;
  }
  assignCXO = axios.CancelToken.source();
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL_2 + "project-management/assign-cxo-admin",
      payload,
      { headers, cancelToken: assignCXO.token }
    );
    return response;
  } catch (err) {
    return null;
  }
};

let getDivisionRoles = null;
export const getDivisionRolesFunc = async (payload) => {
  if (getDivisionRoles != null) {
    getDivisionRoles.cancel("New Call made");
    getDivisionRoles = null;
  }
  getDivisionRoles = axios.CancelToken.source();
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL_2 + "project-management/get-division-roles",
      payload,
      { headers, cancelToken: getDivisionRoles.token }
    );
    return response.data;
  } catch (err) {
    return null;
  }
};

/** Get role id for CUSTOM-USER (used before createUserCompanyRole). Same as KCRA access/get-role. */
let getRole = null;
export const getRoleFunc = async (payload) => {
  if (getRole != null) {
    getRole.cancel("New Call made");
    getRole = null;
  }
  getRole = axios.CancelToken.source();
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(BACKEND_URL + "access/get-role", payload, {
      headers,
      cancelToken: getRole.token,
    });
    return response.data;
  } catch (err) {
    return null;
  }
};

/** Create user company role. Same as KCRA org/create-usercompanyrole. */
let createUserCompanyRole = null;
export const createUserCompanyRoleFunc = async (payload) => {
  if (createUserCompanyRole != null) {
    createUserCompanyRole.cancel("New Call made");
    createUserCompanyRole = null;
  }
  createUserCompanyRole = axios.CancelToken.source();
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const response = await axios.post(
      BACKEND_URL + "org/create-usercompanyrole",
      payload,
      { headers, cancelToken: createUserCompanyRole.token }
    );
    return response.data;
  } catch (err) {
    return null;
  }
};
