import React, { useEffect, useState } from "react";
import {
  Modal,
  Button,
  Alert,
  Row,
  Col,
  Card,
  message,
  Upload,
  Popover,
} from "antd";
import { connect } from "react-redux";
import PropTypes from "prop-types";
import { checkUserByEmail, createNewUser } from "../../../apis/login/user";
import { createCompanyAPI, listCompany } from "../../../apis/dashboard/company";
import HierarchyBuilder from "../HierarchyBuilder/";
import {
  // DownloadOutlined,
  InboxOutlined,
  LoadingOutlined,
  PlusCircleOutlined,
  SyncOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  getUserHierarchyFunc,
  saveHierarchyFunc,
  uploadHierachyTaskFunc,
  uploadHierarchyFunc,
} from "apis/dashboard/hierarchy";
import store from "../../../redux/store";
import { BACKEND_URL_2, SET_LOGOUT_PROVISION } from "../../../actions/types";
// import * as XLSX from "xlsx";
import Dragger from "antd/lib/upload/Dragger";
// import { Link } from "react-router-dom/cjs/react-router-dom.min";
import ExportHierarchyExcel from "./ExportHierarchy";

const generateUUID = () => {
  return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) =>
    (
      c ^
      (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))
    ).toString(16)
  );
};

// const processExcelFile = (file, companyData, callback) => {
//   const reader = new FileReader();

//   reader.onload = (e) => {
//     const data = new Uint8Array(e.target.result);
//     const workbook = XLSX.read(data, { type: "array" });
//     const sheetName = workbook.SheetNames[0];
//     const sheet = workbook.Sheets[sheetName];
//     const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

//     let idCounter = 1;
//     let hierarchy = [];
//     let invalidRows = [];
//     let parentMap = {}; // Tracks node by path
//     let pathConstraints = {}; // Enforces a path structure
//     let nodeMap = {}; // Maps ID to node

//     const rootNode = {
//       id: idCounter++,
//       uuid: generateUUID(),
//       header: "",
//       title: companyData.name,
//       company: companyData.id,
//       parent: null,
//     };

//     hierarchy.push(rootNode);
//     parentMap["ROOT"] = rootNode.id;
//     pathConstraints["ROOT"] = new Set();
//     nodeMap[rootNode.id] = rootNode;

//     const headers = [
//       "Subsidiary",
//       "Division",
//       "Sub Division",
//       "Location",
//       "Sub Location",
//       "Function",
//       "Sub Function",
//     ];

//     jsonData.slice(1).forEach((row, rowIndex) => {
//       let lastParentId = rootNode.id;
//       let pathKey = "ROOT"; // To track the full hierarchy path
//       let seenHeaders = new Set();

//       for (let i = 0; i < headers.length; i++) {
//         const title = row[i] ? row[i].toString().trim() : "";
//         const header = headers[i];

//         if (title) {
//           const nodeKey = `${pathKey}->${header}:${title}`;

//           // Validate against established hierarchy paths
//           if (pathConstraints[pathKey] && pathConstraints[pathKey].size > 0) {
//             if (!pathConstraints[pathKey].has(header)) {
//               invalidRows.push({
//                 rowIndex: rowIndex + 1,
//                 data: row,
//                 reason: `Invalid Structure: ${header} cannot be a child of ${pathKey}.`,
//               });
//               return;
//             }
//           }

//           let newNode;
//           if (!parentMap[nodeKey]) {
//             newNode = {
//               id: idCounter++,
//               uuid: generateUUID(),
//               title,
//               header, // Assign the current column's header as the current node's header
//               isEdit: true,
//               parent: lastParentId,
//             };

//             hierarchy.push(newNode);
//             parentMap[nodeKey] = newNode.id;
//             nodeMap[newNode.id] = newNode;

//             // // Assign the parent's header (from the previous column)
//             // if (i > 0 && nodeMap[lastParentId]) {
//             //   nodeMap[lastParentId].header = headers[i - 1];
//             // }

//             if (!pathConstraints[pathKey]) {
//               pathConstraints[pathKey] = new Set();
//             }
//             pathConstraints[pathKey].add(header); // Ensure all children maintain structure
//           } else {
//             newNode = nodeMap[parentMap[nodeKey]];
//           }

//           lastParentId = parentMap[nodeKey];
//           pathKey = nodeKey; // Move deeper into the hierarchy
//           seenHeaders.add(header);
//         }
//       }
//     });

//     hierarchy = hierarchy.map((item, index) => {
//       return {
//         ...item,
//         header:
//           hierarchy.filter((ele) => ele.parent === item.id)[0]?.header || "",
//       };
//     });
//     callback({
//       hierarchy: hierarchy.map((item) => {
//         return {
//           ...item,
//           header: item.header === "Subsidiary" ? "" : item.header,
//         };
//       }),
//       invalidRows,
//     });
//   };

//   reader.readAsArrayBuffer(file);
// };

const AddCompany = ({ visible, cancel, companyData, listCompany }) => {
  const [showLoader, setshowLoader] = useState(false);
  const [uploadType, setuploadType] = useState(0);
  const [allowEdit, setallowEdit] = useState(true);
  const [errType, seterrType] = useState(null);
  const [errMessage, seterrMessage] = useState(null);
  const [hierarchyData, sethierarchyData] = useState([]);
  const [hierarchyReturnData, sethierarchyReturnData] = useState([]);

  useEffect(() => {
    if (companyData) {
      getUserHierarchyFunc({
        company: companyData.id,
        is_shorter: true,
      }).then((res) => {
        if (res !== null) {
          if (res.data.statuscode === 200) {
            let hierarchy = res.data.entity_meta.filter(
              (item) => item.isActive
            );
            let flag = hierarchy.length === 0;
            setallowEdit(flag);
          }
        }
      });
      // listDivisionFunc({
      //   company: companyData.id,
      //   company_id: localStorage.getItem("company_id"),
      // }).then((res) => {
      //   if (res !== null) {
      //     if (res?.data?.statuscode === 200) {
      //     }
      //   }
      // });
    }
  }, [companyData]);

  // useEffect(() => {
  //   if (!allowEdit) {
  //     setuploadType(1);
  //   } else {
  //     setuploadType(0);
  //   }
  // }, [allowEdit]);

  const saveHierarchy = (reset = false) => {
    if (uploadType === 2) {
      if (fileList.length > 0) {
        handleUpload(fileList);
      }
    } else {
      if (reset) {
        sethierarchyData([
          {
            id: 1,
            uuid: generateUUID(),
            header: "",
            title: companyData.name,
            company: companyData.id,
            parent: null,
          },
        ]);
        setResult(null);
        setallowEdit(true);
      }
      setshowLoader(true);
      saveHierarchyFunc({
        entity_meta: reset ? [] : hierarchyReturnData,
        company: companyData.id,
      }).then((res) => {
        if (res !== null) {
          if (res.data.statuscode === 200) {
            // listCompany();
            seterrType("success");
            seterrMessage(res.data.message);
            setTimeout(() => {
              seterrMessage(null);
              seterrType(null);
              setshowLoader(false);
              cancel();
            }, 2000);
            return;
          } else if (res.data.statuscode === 403) {
            store.dispatch({ type: SET_LOGOUT_PROVISION });
          } else {
            seterrType("error");
            seterrMessage(res.data?.message || "Server Error");
          }
          setTimeout(() => {
            seterrMessage(null);
            seterrType(null);
          }, 2000);
          setshowLoader(false);
        } else {
          seterrType("error");
          seterrMessage(res?.data?.message || "Server Error");
          setTimeout(() => {
            seterrMessage(null);
            seterrType(null);
          }, 2000);
        }
      });
    }
  };

  useEffect(() => {
    if (companyData !== null) {
      if (companyData.entity_meta.length > 0) {
        let metaData = companyData.entity_meta;
        metaData = metaData.map((item) => {
          if (item.parent === null) {
            return {
              ...item,
              title: companyData.name,
              company: companyData.id,
            };
          }
          return item;
        });
        sethierarchyData(metaData);
      } else {
        sethierarchyData([
          {
            id: 1,
            uuid: generateUUID(),
            header: "",
            title: companyData.name,
            company: companyData.id,
            parent: null,
          },
        ]);
      }
    }
  }, [companyData]);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // const handleFileUpload = async (fileList) => {
  //   const file = fileList[0];
  //   // if (file) {
  //   //   await processExcelFile(file, companyData, setResult);
  //   //   setLoading(false);
  //   // }
  // };

  const handleUpload = (fileList) => {
    setLoading(true);
    let recursive = (value) => {
      uploadHierachyTaskFunc(value).then((res) => {
        if (res !== null) {
          if (res?.data?.statuscode === 200) {
            if (res?.data?.isUploading === true) {
              setTimeout(() => {
                recursive(value);
              }, 3000);
            } else {
              if (res?.data?.isError === true) {
                message.error(res?.data?.message);
                setLoading(false);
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
                seterrType("success");
                seterrMessage(res?.data?.message || "Done");
                setTimeout(() => {
                  seterrMessage(null);
                  seterrType(null);
                  setshowLoader(false);
                  setLoading(false);
                  setuploadType(0);
                  cancel();
                }, 2000);
                message.success(res?.data?.message);
              }
            }
          } else {
            seterrType("error");
            seterrMessage(res?.data?.message || "Server Error");
            setTimeout(() => {
              seterrMessage(null);
              seterrType(null);
            }, 2000);
            // message.error(res?.data?.message || "Server Error");
            setLoading(false);
          }
        }
      });
    };

    let formData = new FormData();
    formData.append("file", fileList[0]);
    formData.append("company", companyData.id);
    formData.append("category", "HEIRARCHY-FILE-UPLOAD");
    uploadHierarchyFunc(formData).then((res) => {
      setFileList([]);
      if (res !== null) {
        if (res?.data?.statuscode === 200) {
          recursive({
            company: companyData.id,
            progress_type: "HEIRARCHY-FILE-UPLOAD",
            tracking_id: res?.data?.tracking_id,
          });
        } else {
          message.error(res?.data?.message || "Server Error");
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    });
  };

  useEffect(() => {
    if (result !== null && companyData !== null) {
      let data = [...result.hierarchy];
      if (data) {
        data[0] = {
          id: 1,
          uuid: generateUUID(),
          header: "",
          title: companyData.name,
          company: companyData.id,
          parent: null,
        };
      } else {
        data = [];
        data[0] = {
          id: 1,
          uuid: generateUUID(),
          header: "",
          title: companyData.name,
          company: companyData.id,
          parent: null,
        };
      }
      sethierarchyData(data);
      setuploadType(1);
    }
  }, [companyData, result]);

  const [fileList, setFileList] = useState([]);

  const props = {
    name: "file",
    multiple: false,
    className: "mt-1",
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
      }
      setFileList(newFileList);
      return Upload.LIST_IGNORE;
    },
    customRequest: ({ onSuccess }) => {
      setTimeout(() => onSuccess("ok"), 0); // Prevents unwanted API calls
    },
  };

  // const handleDownload = (e) => {
  //   e.preventDefault();
  //   const fileUrl = "/data/hierarchyTemplate.xlsx";
  //   const link = document.createElement("a");
  //   link.href = fileUrl;
  //   link.setAttribute("download", "HierarchyTemplate.xlsx"); // Suggested file name
  //   document.body.appendChild(link);
  //   link.click();
  //   document.body.removeChild(link);
  // };

  return (
    <Modal
      title={companyData !== null ? companyData.name : ""}
      visible={visible}
      centered
      footer={null}
      width={800}
      destroyOnClose={true}
      onCancel={(e) => {
        setuploadType(0);
        cancel(false);
        setFileList([]);
      }}
    >
      {/* {uploadType !== 0 && (
        <p
          style={{
            textAlign: "right",
            marginTop: "-10px",
            position: "relative",
          }}
          className="mb-0 text-primary"
        >
          <span
            style={{
              cursor: "pointer",
              visibility: allowEdit ? "visible" : "hidden",
            }}
            onClick={() => setuploadType(0)}
          >
            <ArrowLeftOutlined /> Go Back
          </span>
          {uploadType === 1 && (
            <Popconfirm
              placement="topRight"
              wi
              title={
                <>
                  <h5>Are you sure?</h5>
                  <div
                    style={{ fontSize: "14px", color: "#888", width: "300px" }}
                  >
                    This will reset the current hirarchy structure and mapping
                    with compliance will be lost?
                  </div>
                </>
              }
              okText="Yes"
              cancelText="No"
              onConfirm={() => saveHierarchy(true)}
            >
              <span
                style={{
                  cursor: "pointer",
                  textAlign: "left",
                  marginTop: "-30px",
                  top: "30px",
                  left: "5px",
                  position: "absolute",
                  zIndex: 9,
                }}
                className="mb-0 text-primary"
              >
                <SyncOutlined style={{ marginRight: "5px" }} /> Reset Hierarchy
              </span>
            </Popconfirm>
          )}
        </p>
      )} */}
      {result?.invalidRows?.length > 0 && uploadType === 1 && (
        <Alert
          type="error"
          message="Invalid Data"
          className="mt-1 mb-2"
          description={
            <div>
              {`${result.invalidRows.length} rows have invalid data and will not be uploaded.`}
              <Popover
                title="Invalid Rows Details"
                content={
                  <div
                    style={{
                      maxHeight: "200px",
                      overflowY: "auto",
                      width: "350px",
                    }}
                  >
                    {result.invalidRows.map((row, index) => (
                      <div
                        key={index}
                        style={{ marginBottom: "10px", fontSize: "12px" }}
                      >
                        <b>Row {row.rowIndex}:</b> {row.reason}
                        <span style={{ color: "gray" }}>
                          Data: {JSON.stringify(row.data)}
                        </span>
                      </div>
                    ))}
                  </div>
                }
                trigger="click"
              >
                <Button type="link" size="small" style={{ marginLeft: "0px" }}>
                  View Details
                </Button>
              </Popover>
            </div>
          }
        />
      )}
      {uploadType === 1 && (
        <HierarchyBuilder
          companyData={companyData}
          allowEdit={allowEdit}
          hierarchyData={hierarchyData}
          sethierarchyReturnData={sethierarchyReturnData}
        />
      )}
      {uploadType === 2 && (
        <div style={{ position: "relative" }}>
          {hierarchyData && (
            <ExportHierarchyExcel
              hierarchyData={hierarchyData}
              isCompany={true}
            />
          )}
          <div>
            <Dragger {...props} showUploadList={false} disabled={loading}>
              <p className="ant-upload-drag-icon">
                {loading ? <LoadingOutlined /> : <InboxOutlined />}
              </p>
              {loading ? (
                <p className="ant-upload-text mb-0">
                  Uploading, please wait...
                </p>
              ) : (
                <>
                  <p className="text-danger mb-0" style={{ fontSize: "14px" }}>
                    Note: Values are treated as case-sensitive in the template
                  </p>
                  <p className="ant-upload-text mb-0 mt-0">
                    Click or drag file to this area to upload
                  </p>
                  <p className="ant-upload-hint">
                    Support only .xls, .xlsx files only
                  </p>
                  {fileList.length > 0 && (
                    <p>
                      Selected File: <strong>{fileList[0].name}</strong>
                    </p>
                  )}
                </>
              )}
            </Dragger>
          </div>
        </div>
      )}
      {uploadType === 0 && (
        <div>
          <Row gutter={16}>
            <Col span={12}>
              {/* middlealign data */}
              <Card
                onClick={() => setuploadType(1)}
                className="card-hover-effect"
                style={{
                  cursor: "pointer",
                  border: "1px solid rgba(62, 121, 247, 1)",
                }}
                bodyStyle={{
                  display: "flex",
                  height: "140px",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <h4 className="text-primary">
                  <PlusCircleOutlined className="mr-1" />{" "}
                  {hierarchyData.length > 1 ? "Edit" : "Create"} Hierarchy
                </h4>
              </Card>
            </Col>
            <Col span={12}>
              <Card
                onClick={() => setuploadType(2)}
                className="card-hover-effect"
                style={{
                  cursor: "pointer",
                  border: "1px solid rgba(62, 121, 247, 1)",
                }}
                bodyStyle={{
                  display: "flex",
                  height: "140px",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <h4 className="text-primary">
                  <UploadOutlined className="mr-1" /> Upload Hierarchy
                </h4>
              </Card>
            </Col>
          </Row>
        </div>
      )}
      {uploadType !== 0 && (
        <div className="w-100 text-right border-top">
          {errType !== null && (
            <Alert
              type={errType}
              showIcon
              message={errMessage}
              className="text-left mt-2"
            ></Alert>
          )}
          <Button
            type="primary"
            htmlType="submit"
            className="mt-2"
            disabled={showLoader}
            onClick={() => saveHierarchy()}
          >
            {showLoader ? <SyncOutlined spin /> : "Save"}
          </Button>
        </div>
      )}
      <style>
        {`
                  .card-hover-effect:hover {
                    box-shadow: 0px 4px 12px rgba(0, 0, 0, 0.2);
                    transform: scale(1.02); /* Slight zoom effect */
                  }
                `}
      </style>
    </Modal>
  );
};

AddCompany.propTypes = {
  checkUserByEmail: PropTypes.func.isRequired,
  createNewUser: PropTypes.func.isRequired,
  createCompanyAPI: PropTypes.func.isRequired,
  isError: PropTypes.bool,
  errMessage: PropTypes.string,
  isErrorType: PropTypes.string,
  emailUserId: PropTypes.number,
  cisError: PropTypes.bool,
  cerrMessage: PropTypes.string,
  cisErrorType: PropTypes.string,
  isOpen: PropTypes.bool,
};
const mapStateToProps = (state) => ({
  isError: state.user.isError,
  errMessage: state.user.errMessage,
  isErrorType: state.user.isErrorType,
  isUser: state.user.isUser,
  emailUserId: state.user.emailUserId,
  cisError: state.company.isError,
  cerrMessage: state.company.errMessage,
  cisErrorType: state.company.isErrorType,
  isOpen: state.company.isOpen,
});
export default connect(mapStateToProps, {
  checkUserByEmail,
  createNewUser,
  createCompanyAPI,
  listCompany,
})(AddCompany);
