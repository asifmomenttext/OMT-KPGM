import { message } from "antd";
import { approveByEmailFunc } from "apis/dashboard/hierarchy";
import React, { useEffect, useState } from "react";
import { useHistory } from "react-router-dom/cjs/react-router-dom.min";

const Index = () => {
  const history = useHistory();
  const [textMessage, settextMessage] = useState("");

  useEffect(() => {
    settextMessage("Aproving data...");
    try {
      if (localStorage.getItem("token")) {
        if (localStorage.getItem("paramsListData")) {
          let params = JSON.parse(localStorage.getItem("paramsListData"));
          if (Object.keys(params).length > 0) {
            if (params.task === "approve") {
              if (localStorage.getItem("token")) {
                let values = {
                  company: params.company,
                  division: params.division,
                  types: params.types,
                  task_id: params.task_id,
                  report_number: params.report_number,
                };
                approveByEmailFunc(values).then((res) => {
                  if (res !== null) {
                    if (res.data.statuscode === 200) {
                      message.success(res?.data?.message);
                    } else if (res.data.statuscode === 403) {
                      message.error(res?.data?.message || "Server Error");
                      localStorage.removeItem("token");
                    } else {
                      message.error(res?.data?.message || "Server Error");
                      localStorage.clear("token");
                    }
                    settextMessage(
                      res?.data?.message || "Server Error. Redirecting..."
                    );
                    setTimeout(() => {
                      settextMessage("");
                      history.push("/auth/");
                      localStorage.clear("paramsListData");
                      // window.location.href = "/";
                    }, 5000);
                  }
                });
              } else {
                settextMessage("");
                localStorage.removeItem("token");
                history.push("/auth/");
              }
            } else {
              settextMessage("");
              localStorage.removeItem("token");
              history.push("/auth/");
            }
          } else {
            settextMessage("");
            localStorage.removeItem("token");
            history.push("/auth/");
          }
        } else {
          settextMessage("");
          localStorage.removeItem("token");
          history.push("/auth/");
        }
      } else {
        settextMessage("");
        localStorage.removeItem("token");
        history.push("/auth/");
      }
    } catch (error) {
      message.error(error.message || "Error");
      localStorage.clear();
      localStorage.clear();
      history.push("/auth/");
      settextMessage("");
    }
  }, [history]);

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <h1 className="text-center">{textMessage}</h1>
    </div>
  );
};

export default Index;
