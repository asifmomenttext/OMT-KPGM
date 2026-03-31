import React, { useEffect, useState } from "react";
import { Modal, Table } from "antd";
import { connect } from "react-redux";
import PropTypes from "prop-types";

const ProjectUser = ({ visible, cancel, companyList }) => {
  const columns = [
    {
      title: "Sr no",
      dataIndex: "srno",
      innerWidth: "24px",
      key: "srno",
    },
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
    },
  ];
  const [companyData, setcompanyData] = useState([]);

  useEffect(() => {
    if (companyList.length > 0) {
      var result = [];
      companyList.forEach((element, index) => {
        result.push({
          key: index + 1,
          srno: index + 1,
          name: element.name,
          role:
            element.role === "PROJECT-ADMIN" ? "DIVISION-ADMIN" : element.role,
        });
      });
      setcompanyData(result);
    } else {
      setcompanyData([]);
    }
  }, [companyList]);
  return (
    <Modal
      title="Team List"
      visible={visible}
      centered
      footer={null}
      width={700}
      destroyOnClose={true}
      onCancel={(e) => cancel(false)}
    >
      <Table className="border" columns={columns} dataSource={companyData ?? []} />
    </Modal>
  );
};

ProjectUser.propTypes = {
  companyList: PropTypes.array,
};
const mapStateToProps = (state) => ({
  companyList: state.userManagement.userProject,
});
export default connect(mapStateToProps, {})(ProjectUser);
