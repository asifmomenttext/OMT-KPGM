import React from "react";
import { Menu, Dropdown } from "antd";
import { AppstoreOutlined, LinkOutlined } from "@ant-design/icons";
import { useLocation } from "react-router-dom";
import { APP_PREFIX_PATH } from "../../configs/AppConfig";
import { KCRA_URL } from "../../actions/types";

const HIDE_SWITCHER_PREFIXES = [
  `${APP_PREFIX_PATH}/company-management`,
  `${APP_PREFIX_PATH}/user-management`,
  `${APP_PREFIX_PATH}/team-management`,
  `${APP_PREFIX_PATH}/cxo-management`,
  `${APP_PREFIX_PATH}/contract-management`,
  `${APP_PREFIX_PATH}/obligation-management`,
  `${APP_PREFIX_PATH}/obligation-mapping`,
  `${APP_PREFIX_PATH}/team-obligation-user`,
];

const shouldHideAppSwitcher = (pathname) =>
  HIDE_SWITCHER_PREFIXES.some((prefix) => pathname.startsWith(prefix));

export const NavAppSwitcher = () => {
  const location = useLocation();
  const pathname = location?.pathname || "";

  if (shouldHideAppSwitcher(pathname)) {
    return null;
  }

  const handleKCRA = () => {
    if (KCRA_URL && KCRA_URL !== "#") {
      window.location.href = KCRA_URL;
    } else {
      window.open(KCRA_URL || "#", "_blank");
    }
  };

  const handleOMT = () => {
    window.location.href = `${APP_PREFIX_PATH}/company-management`;
  };

  const menu = (
    <Menu
      style={{ minWidth: 160 }}
      items={[
        {
          key: "kcra",
          icon: <LinkOutlined />,
          label: "KCRA",
          onClick: handleKCRA,
        },
        {
          key: "omt",
          icon: <AppstoreOutlined />,
          label: "OMT",
          onClick: handleOMT,
        },
      ]}
    />
  );

  return (
    <Dropdown placement="bottomRight" overlay={menu} trigger={["click"]}>
      <span
        className="nav-app-switcher text-white cursor-pointer d-flex align-items-center"
        style={{ padding: "4px 12px", marginRight: 8, borderRadius: 4 }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.click()}
      >
        <AppstoreOutlined style={{ fontSize: 18, marginRight: 6 }} />
        <span>Applications</span>
      </span>
    </Dropdown>
  );
};

export default NavAppSwitcher;
