import React from "react";
import { Card, Row, Col, Button } from "antd";
import { useSelector } from "react-redux";
import { useHistory } from "react-router-dom";
import { AppstoreOutlined, LinkOutlined } from "@ant-design/icons";
import { AUTH_PREFIX_PATH } from "../../configs/AppConfig";
import { KCRA_URL } from "actions/types";


const Landing = () => {
  const theme = useSelector((state) => state.theme.currentTheme);
  const history = useHistory();

  const handleKCRA = () => {
    if (KCRA_URL && KCRA_URL !== "#") {
      window.location.href = KCRA_URL;
    } else {
      window.open(KCRA_URL, "_blank");
    }
  };

  const handleOMT = () => {
    history.push(`${AUTH_PREFIX_PATH}/login`);
  };

  return (
    <div className="background_csp5" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="container d-flex flex-column align-items-center justify-content-center py-4">
        <Row justify="center" style={{ width: "100%" }}>
          <Col xs={20} sm={20} md={20} lg={9}>
            <Card className="shadow background_csp4 py-4">
              <div className="my-0">
                <div className="text-center">
                  <img
                    className="img-fluid height_70px_csp3"
                    src={`/img/${theme === "light" ? "logo-white.png" : "logo-white.png"}`}
                    alt=""
                  />
                  <h4 className="text-white mb-0 pb-0 mt-2">
                    KPMG Compliance Reporting Assessor
                  </h4>
                  <p className="text-white mt-3 mb-4" style={{ opacity: 0.9 }}>
                    Choose an application to continue
                  </p>
                </div>
                <Row justify="center" gutter={[16, 16]}>
                  <Col xs={24} sm={24} md={12}>
                    <Button
                      type="primary"
                      size="large"
                      block
                      icon={<LinkOutlined />}
                      onClick={handleKCRA}
                      className="d-flex align-items-center justify-content-center"
                      style={{ height: 48 }}
                    >
                      KCRA
                    </Button>
                  </Col>
                  <Col xs={24} sm={24} md={12}>
                    <Button
                      type="primary"
                      size="large"
                      block
                      icon={<AppstoreOutlined />}
                      onClick={handleOMT}
                      className="d-flex align-items-center justify-content-center"
                      style={{ height: 48 }}
                    >
                      OMT 
                    </Button>
                  </Col>
                </Row>
              </div>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
};

export default Landing;
