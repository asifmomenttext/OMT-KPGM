import React, { useState } from "react";
import { Modal, message, Upload, Button } from "antd";
import { connect } from "react-redux";
import {
  InboxOutlined,
  LoadingOutlined,
  UploadOutlined,
} from "@ant-design/icons";

import Dragger from "antd/lib/upload/Dragger";
import {
  bulkUploadFunc,
  taskBulkUploadFunc,
} from "apis/dashboard/hierarchy.js";
import { BACKEND_URL_2 } from "actions/types";
import ExportHierarchyExcel from "../company/ExportHierarchy";

const AddUser = ({
  cancel,
  visible,
  hierarchyData,
  selectedValue,
  listProjects,
}) => {
  const [fileName, setFileName] = useState(""); // State to store selected file name
  const [fileList, setFileList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMesssage, setloadingMesssage] = useState("");
  const props = {
    name: "file",
    multiple: false,
    fileList,
    beforeUpload: (file, filel) => {
      const isExcel = file.name.endsWith(".xls") || file.name.endsWith(".xlsx");
      if (!isExcel) {
        message.error("Only .xls or .xlsx files are allowed!");
        return Upload.LIST_IGNORE; // Prevents file from being uploaded
      }
      let newFileList = [...filel];
      if (!file.name.endsWith(".xls") && !file.name.endsWith(".xlsx")) {
        newFileList = [];
        setFileName(""); // Reset file name
      } else {
        setFileName(file.name); // Set the selected file name
      }
      setFileList(newFileList);
      return Upload.LIST_IGNORE;
    },
    customRequest: ({ onSuccess }) => {
      setTimeout(() => onSuccess("ok"), 0); // Prevents unwanted API calls
    },
  };

  const handleUpload = () => {
    setloadingMesssage("Uploading...");
    setLoading(true);
    let recursive = (value) => {
      taskBulkUploadFunc(value).then((res) => {
        if (res !== null) {
          if (res?.data?.statuscode === 200) {
            if (res?.data?.isUploading === true) {
              setloadingMesssage(res?.data?.message || "Uploading...");
              setTimeout(() => {
                recursive(value);
              }, 3000);
            } else {
              if (res?.data?.isError === true) {
                message.error(res?.data?.message);
                setLoading(false);
                setloadingMesssage("");
                if (res.data.hasOwnProperty("url")) {
                  if (res?.data?.url !== "") {
                    const base = (BACKEND_URL_2 || "").replace(/\/$/, "");
                    const url = res.data.url;
                    const fullUrl = url.startsWith("http") ? url : `${base}${url.startsWith("/") ? url : `/${url}`}`;
                    let req = new XMLHttpRequest();
                    req.open("GET", fullUrl, true);
                    req.setRequestHeader(
                      "Authorization",
                      localStorage.getItem("token")
                    );
                    req.responseType = "blob";
                    req.onload = function (event) {
                      var blob = req.response;
                      var link = document.createElement("a");
                      link.href = window.URL.createObjectURL(blob);
                      link.download = "errorlog.txt";
                      link.click();
                    };
                    req.send();
                  }
                }
              } else {
                setLoading(false);
                setloadingMesssage("");

                message.success(res?.data?.message);
                listProjects();
              }
            }
          } else {
            setLoading(false);
            setloadingMesssage("");
          }
        }
      });
    };
    let value = {
      company: selectedValue.id,
      file: fileList[0],
      category: "CREATE_TEAMS",
    };
    bulkUploadFunc(value).then((res) => {
      setFileList([]);
      setFileName("");
      if (res !== null) {
        if (res?.data?.statuscode === 200) {
          recursive({
            company: selectedValue.id,
            task_type: "CREATE_TEAMS",
            tracking_id: res?.data?.tracking_id,
          });
        } else {
          message.error(res?.data?.message || "Server Error");
          setLoading(false);
          setloadingMesssage("");
        }
      } else {
        setLoading(false);
        setloadingMesssage("");
      }
    });
  };

  return (
    <Modal
      title="Bulk Upload"
      visible={visible}
      centered
      footer={null}
      width={800}
      getContainer={false}
      destroyOnClose={true}
      onCancel={(e) => {
        cancel(false);
      }}
    >
      {hierarchyData && <ExportHierarchyExcel hierarchyData={hierarchyData} />}
      <Dragger {...props} showUploadList={false} disabled={loading}>
        <p className="ant-upload-drag-icon">
          {loading ? <LoadingOutlined /> : <InboxOutlined />}
        </p>
        {loading ? (
          <p className="ant-upload-text mb-0">{loadingMesssage}</p>
        ) : (
          <>
            <p className="ant-upload-text mb-0">
              Click or drag file to this area to upload
            </p>
            <p className="ant-upload-hint">
              Support only .xls, .xlsx files only
            </p>
            {fileName && (
              <p>
                Selected File: <strong>{fileName}</strong>
              </p>
            )}
          </>
        )}
      </Dragger>
      <div className="mt-2 text-right">
        <Button
          type="primary"
          icon={<UploadOutlined />}
          onClick={handleUpload}
          loading={loading}
          disabled={fileList.length === 0}
        >
          Upload
        </Button>
      </div>
    </Modal>
  );
};

AddUser.propTypes = {};
const mapStateToProps = (state) => ({});
export default connect(mapStateToProps, {})(AddUser);
