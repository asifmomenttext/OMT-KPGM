import React from "react";
import LoginForm from "../../components/LoginForm";
import { Card, Row, Col } from "antd";
import { useSelector } from "react-redux";

const LoginOne = (props) => {
  const theme = useSelector((state) => state.theme.currentTheme);

  return (
    <div className="h-100 background_csp5">
      <div className="container d-flex flex-column justify-content-center h-100">
        <Row justify="center">
          <Col xs={20} sm={20} md={20} lg={9}>
            <Card className="shadow background_csp4">
              <div className="my-0">
                <div className="text-center">
                  <img
                    className="img-fluid height_70px_csp3"
                    src={`/img/${
                      theme === "light" ? "logo-white.png" : "logo-white.png"
                    }`}
                    alt=""
                  />
                  <h4 className="text-white mb-0 pb-0 mt-2 ">
                    KPMG Obligations Management Tool
                  </h4>
                  {/* <p>
                    Don't have an account yet?{' '}
                    <a href='/auth/register-1'>Sign Up</a>
                  </p> */}
                </div>
                <Row justify="center">
                  <Col xs={24} sm={24} md={20} lg={20}>
                    <LoginForm {...props} />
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

export default LoginOne;
