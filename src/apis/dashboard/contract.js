import { BACKEND_URL_2 } from "actions/types";
import axios from "axios";

const basePath = "project-management";

const post = async (path, data) => {
  try {
    const response = await axios.post(BACKEND_URL_2 + basePath + "/" + path, data, {
      headers: { "Content-Type": "application/json" },
    });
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
    const response = await axios.post(BACKEND_URL_2 + basePath + "/" + path, formData, { headers });
    return response;
  } catch (error) {
    return null;
  }
};

export const createContractFunc = async (data) => {
  return post("create-contract", data);
};

export const getContractFunc = async (data) => {
  return post("get-contract", data);
};

export const listContractFunc = async (data) => {
  return post("list-contract", data);
};

export const listArchiveContractFunc = async (data) => {
  return post("list-archive-contract", data);
};

export const listAvailableContractFunc = async (data) => {
  return post("list-available-contract", data);
};

export const deleteContractFunc = async (data) => {
  return post("delete-contract", data);
};

export const editContractFunc = async (data) => {
  return post("edit-contract", data);
};

export const assignContractAdminFunc = async (data) => {
  return post("assign-contract-admin", data);
};

export const getContractAdminFunc = async (data) => {
  return post("get-contract-admin", data);
};

export const deleteContractAdminFunc = async (data) => {
  return post("delete-contract-admin", data);
};

export const uploadContractFileFunc = async (formData) => {
  return postMultipart("upload-file", formData);
};

export const getContractFilesFunc = async (data) => {
  return post("list-files", data);
};

export const getContractFileDownloadUrlFunc = async (data) => {
  return post("get-download-url", data);
};

export const deleteContractFileFunc = async (data) => {
  return post("delete-files", data);
};
