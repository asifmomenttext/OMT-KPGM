import React, { useEffect, useState } from 'react';
import { Modal, Table } from 'antd';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';

const UserCompany = ({ visible, cancel, companyList, userCompanyloading }) => {
  const columns = [
    {
      title: 'Sr no',
      dataIndex: 'srno',
      innerWidth: '24px',
      key: 'srno',
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.length - b.name.length,
      sortDirections: ['descend', 'ascend'],
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      sorter: (a, b) => a.role.length - b.role.length,
      sortDirections: ['descend', 'ascend'],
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
            element.role === 'PROJECT-ADMIN' ? 'DIVISION-ADMIN' : element.role,
        });
      });
      setcompanyData(result);
    } else {
      setcompanyData([]);
    }
  }, [companyList]);
  return (
    <Modal
      title='Company List'
      visible={visible}
      centered
      footer={null}
      width={700}
      destroyOnClose={true}
      onCancel={(e) => cancel(false)}
    >
      <Table className='border' columns={columns} dataSource={companyData ?? []} />
    </Modal>
  );
};

UserCompany.propTypes = {
  companyList: PropTypes.array,
  userCompanyloading: PropTypes.bool,
};
const mapStateToProps = (state) => ({
  companyList: state.userManagement.userCompnay,
  userCompanyloading: state.userManagement.userCompanyloading,
});
export default connect(mapStateToProps, {})(UserCompany);
