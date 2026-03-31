import { SssoLoginValidate } from 'apis/login/auth';
import React from 'react';
import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { SyncOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';

const CallbackPage = ({
  SssoLoginValidate,
  isAuthenticated,
  errMessage,
  isError,
  isErrorType,
}) => {
  useEffect(() => {
    let paramString = window.location.href.split('?')[1];
    let queryString = new URLSearchParams(paramString);
    var parameters = { custom_receivedUrl: window.location.href };
    for (let pair of queryString.entries()) {
      parameters[pair[0]] = pair[1];
    }
    SssoLoginValidate(parameters);
    // history.push('/');
  }, [SssoLoginValidate]);
  const history = useHistory();

  useEffect(() => {
    if (isError && isErrorType === 'LOGIN') {
      history.push('/auth/login');
    }
  }, [isError, isErrorType, history]);

  if (isAuthenticated) {
    return (window.location.href = '/app');
  }

  return (
    <div style={{ width: '100%', textAlign: 'center', marginTop: '200px' }}>
      <SyncOutlined
        spin
        className='text-primary '
        style={{ fontSize: '40px' }}
      />{' '}
      <h4 className='mt-3'>Logging you in, please wait...</h4>
    </div>
  );
};

CallbackPage.propTypes = {
  isAuthenticated: PropTypes.bool,
  isError: PropTypes.bool,
  errMessage: PropTypes.string,
  isErrorType: PropTypes.string,
};
const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  isError: state.auth.isError,
  errMessage: state.auth.errMessage,
  isErrorType: state.auth.isErrorType,
});
export default connect(mapStateToProps, { SssoLoginValidate })(CallbackPage);
