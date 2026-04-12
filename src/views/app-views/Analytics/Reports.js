import React from "react";
import { Card, Col, Row } from "antd";
import {
  CheckCircleOutlined,
  FlagOutlined,
  CalendarOutlined,
  FileTextOutlined,
  UserOutlined,
  AuditOutlined,
} from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import { connect } from "react-redux";
import { APP_PREFIX_PATH } from "../../../configs/AppConfig";
import { normalizeRoleString } from "../../../utils/roleUtils";

const REPORT_CARDS = [
  {
    key: "status",
    title: "Obligation Status Report",
    icon: <CheckCircleOutlined style={{ fontSize: 28, color: "#52c41a" }} />,
  },
  {
    key: "priority",
    title: "Obligation Priority Report",
    icon: <FlagOutlined style={{ fontSize: 28, color: "#1890ff" }} />,
  },
  {
    key: "frequency",
    title: "Obligation Frequency Report",
    icon: <CalendarOutlined style={{ fontSize: 28, color: "#722ed1" }} />,
  },
  {
    key: "comprehensive",
    title: "Comprehensive Obligation Report",
    icon: <FileTextOutlined style={{ fontSize: 28, color: "#1890ff" }} />,
  },
  {
    key: "user-login",
    title: "User Login Report",
    icon: <UserOutlined style={{ fontSize: 28, color: "#13c2c2" }} />,
  },
  {
    key: "audit",
    title: "Audit Report",
    icon: <AuditOutlined style={{ fontSize: 28, color: "#eb2f96" }} />,
  },
];

const AnalyticsReports = ({ isAuthenticated, authLoading }) => {
  const history = useHistory();
  const roleRaw = localStorage.getItem("role") || "";
  const normalizedRole = normalizeRoleString(roleRaw);
  const isSuperUser = normalizedRole === "SUPER USER";
  /** Plain USER (check-token) must not see Audit Report — not CUSTOM USER unless same token. */
  const isUserRole = normalizedRole === "USER";
  const visibleCards = REPORT_CARDS.filter((card) => {
    if (card.key === "user-login" && !isSuperUser) return false;
    if (card.key === "audit" && isUserRole) return false;
    return true;
  });

  if (!isAuthenticated && !authLoading) return null;

  return (
    <div style={{ padding: "24px", backgroundColor: "#fff" }}>
      <Row gutter={[16, 16]}>
        {visibleCards.map((card) => (
          <Col xs={24} sm={12} lg={6} key={card.key}>
            <Card
              hoverable
              bordered
              style={{ borderRadius: 8, cursor: "pointer", marginBottom: 0 }}
              bodyStyle={{ display: "flex", alignItems: "center", gap: 16, minHeight: 80 }}
              onClick={() =>
                history.push(`${APP_PREFIX_PATH}/analytics/reports/${card.key}`)
              }
            >
              <div style={{ flexShrink: 0 }}>{card.icon}</div>
              <span style={{ fontSize: 15, fontWeight: 500 }}>{card.title}</span>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  authLoading: state.auth.loading,
});

export default connect(mapStateToProps)(AnalyticsReports);
