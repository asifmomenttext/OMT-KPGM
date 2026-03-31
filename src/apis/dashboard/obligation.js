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

export const createObligationFunc = async (data) => {
  return post("create-obligation", data);
};

export const getObligationFunc = async (data) => {
  return post("get-obligation", data);
};

export const listObligationFunc = async (data) => {
  return post("list-obligation", data);
};

export const listArchiveObligationFunc = async (data) => {
  return post("list-archive-obligation", data);
};

export const listTeamObligationFunc = async (data) => {
  return post("list-team-obligation", data);
};

export const removeObligationFromTeamFunc = async (data) => {
  return post("remove-obligation-from-team", data);
};

export const listAvailableObligationFunc = async (data) => {
  return post("list-available-obligation", data);
};

export const assignTeamObligationFunc = async (data) => {
  return post("assign-team-obligation", data);
};

export const removeTeamObligationFunc = async (data) => {
  return post("remove-team-obligation", data);
};

export const assignTeamOwnerFunc = async (data) => {
  return post("assign-team-owner", data);
};

export const assignTeamEscalator1Func = async (data) => {
  return post("assign-team-escalator1", data);
};

export const assignTeamEscalator2Func = async (data) => {
  return post("assign-team-escalator2", data);
};

export const assignTeamEscalator3Func = async (data) => {
  return post("assign-team-escalator3", data);
};

export const deleteObligationFunc = async (data) => {
  return post("delete-obligation", data);
};

export const editObligationFunc = async (data) => {
  return post("edit-obligation", data);
};
