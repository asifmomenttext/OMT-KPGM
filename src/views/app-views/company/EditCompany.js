import React, { useEffect, useState } from 'react';
import {
  Row,
  Col,
  Modal,
  Form,
  Input,
  Button,
  Select,
  Alert,
  message,
} from 'antd';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { checkUserByEmail, createNewUser } from '../../../apis/login/user';
import {
  createCompanyAPI,
  editCompanyAPI,
} from '../../../apis/dashboard/company';
import { motion } from 'framer-motion';
import { SyncOutlined } from '@ant-design/icons';
import validator from 'validator';

const { Option } = Select;

const EditCompany = ({
  visible,
  cancel,
  checkUserByEmail,
  createCompanyAPI,
  createNewUser,
  isError,
  isErrorType,
  cisError,
  cisErrorType,
  cerrMessage,
  isUser,
  isOpen,
  editCompanyAPI,
  companyData,
}) => {
  const [form] = Form.useForm();
  const [showLoader, setshowLoader] = useState(false);

  const onSubmit = (values) => {
    setshowLoader(true);
    editCompanyAPI(
      form.getFieldValue('cname'),
      form.getFieldValue('city'),
      form.getFieldValue('state'),
      form.getFieldValue('country'),
      form.getFieldValue('state_pin_code'),
      form.getFieldValue('address1'),
      form.getFieldValue('address2'),
      form.getFieldValue('email') === companyData.email ? false : true
    );
  };

  const countryList = [
    'Afghanistan',
    'Albania',
    'Algeria',
    'American Samoa',
    'Andorra',
    'Angola',
    'Anguilla',
    'Antarctica',
    'Antigua and Barbuda',
    'Argentina',
    'Armenia',
    'Aruba',
    'Australia',
    'Austria',
    'Azerbaijan',
    'Bahamas (the)',
    'Bahrain',
    'Bangladesh',
    'Barbados',
    'Belarus',
    'Belgium',
    'Belize',
    'Benin',
    'Bermuda',
    'Bhutan',
    'Bolivia (Plurinational State of)',
    'Bonaire, Sint Eustatius and Saba',
    'Bosnia and Herzegovina',
    'Botswana',
    'Bouvet Island',
    'Brazil',
    'British Indian Ocean Territory (the)',
    'Brunei Darussalam',
    'Bulgaria',
    'Burkina Faso',
    'Burundi',
    'Cabo Verde',
    'Cambodia',
    'Cameroon',
    'Canada',
    'Cayman Islands (the)',
    'Central African Republic (the)',
    'Chad',
    'Chile',
    'China',
    'Christmas Island',
    'Cocos (Keeling) Islands (the)',
    'Colombia',
    'Comoros (the)',
    'Congo (the Democratic Republic of the)',
    'Congo (the)',
    'Cook Islands (the)',
    'Costa Rica',
    'Croatia',
    'Cuba',
    'Curaçao',
    'Cyprus',
    'Czechia',
    "Côte d'Ivoire",
    'Denmark',
    'Djibouti',
    'Dominica',
    'Dominican Republic (the)',
    'Ecuador',
    'Egypt',
    'El Salvador',
    'Equatorial Guinea',
    'Eritrea',
    'Estonia',
    'Eswatini',
    'Ethiopia',
    'Falkland Islands (the) [Malvinas]',
    'Faroe Islands (the)',
    'Fiji',
    'Finland',
    'France',
    'French Guiana',
    'French Polynesia',
    'French Southern Territories (the)',
    'Gabon',
    'Gambia (the)',
    'Georgia',
    'Germany',
    'Ghana',
    'Gibraltar',
    'Greece',
    'Greenland',
    'Grenada',
    'Guadeloupe',
    'Guam',
    'Guatemala',
    'Guernsey',
    'Guinea',
    'Guinea-Bissau',
    'Guyana',
    'Haiti',
    'Heard Island and McDonald Islands',
    'Holy See (the)',
    'Honduras',
    'Hong Kong',
    'Hungary',
    'Iceland',
    'India',
    'Indonesia',
    'Iran (Islamic Republic of)',
    'Iraq',
    'Ireland',
    'Isle of Man',
    'Israel',
    'Italy',
    'Jamaica',
    'Japan',
    'Jersey',
    'Jordan',
    'Kazakhstan',
    'Kenya',
    'Kiribati',
    "Korea (the Democratic People's Republic of)",
    'Korea (the Republic of)',
    'Kuwait',
    'Kyrgyzstan',
    "Lao People's Democratic Republic (the)",
    'Latvia',
    'Lebanon',
    'Lesotho',
    'Liberia',
    'Libya',
    'Liechtenstein',
    'Lithuania',
    'Luxembourg',
    'Macao',
    'Madagascar',
    'Malawi',
    'Malaysia',
    'Maldives',
    'Mali',
    'Malta',
    'Marshall Islands (the)',
    'Martinique',
    'Mauritania',
    'Mauritius',
    'Mayotte',
    'Mexico',
    'Micronesia (Federated States of)',
    'Moldova (the Republic of)',
    'Monaco',
    'Mongolia',
    'Montenegro',
    'Montserrat',
    'Morocco',
    'Mozambique',
    'Myanmar',
    'Namibia',
    'Nauru',
    'Nepal',
    'Netherlands (the)',
    'New Caledonia',
    'New Zealand',
    'Nicaragua',
    'Niger (the)',
    'Nigeria',
    'Niue',
    'Norfolk Island',
    'Northern Mariana Islands (the)',
    'Norway',
    'Oman',
    'Pakistan',
    'Palau',
    'Palestine, State of',
    'Panama',
    'Papua New Guinea',
    'Paraguay',
    'Peru',
    'Philippines (the)',
    'Pitcairn',
    'Poland',
    'Portugal',
    'Puerto Rico',
    'Qatar',
    'Republic of North Macedonia',
    'Romania',
    'Russian Federation (the)',
    'Rwanda',
    'Réunion',
    'Saint Barthélemy',
    'Saint Helena, Ascension and Tristan da Cunha',
    'Saint Kitts and Nevis',
    'Saint Lucia',
    'Saint Martin (French part)',
    'Saint Pierre and Miquelon',
    'Saint Vincent and the Grenadines',
    'Samoa',
    'San Marino',
    'Sao Tome and Principe',
    'Saudi Arabia',
    'Senegal',
    'Serbia',
    'Seychelles',
    'Sierra Leone',
    'Singapore',
    'Sint Maarten (Dutch part)',
    'Slovakia',
    'Slovenia',
    'Solomon Islands',
    'Somalia',
    'South Africa',
    'South Georgia and the South Sandwich Islands',
    'South Sudan',
    'Spain',
    'Sri Lanka',
    'Sudan (the)',
    'Suriname',
    'Svalbard and Jan Mayen',
    'Sweden',
    'Switzerland',
    'Syrian Arab Republic',
    'Taiwan',
    'Tajikistan',
    'Tanzania, United Republic of',
    'Thailand',
    'Timor-Leste',
    'Togo',
    'Tokelau',
    'Tonga',
    'Trinidad and Tobago',
    'Tunisia',
    'Turkey',
    'Turkmenistan',
    'Turks and Caicos Islands (the)',
    'Tuvalu',
    'Uganda',
    'Ukraine',
    'United Arab Emirates (the)',
    'United Kingdom of Great Britain and Northern Ireland (the)',
    'United States Minor Outlying Islands (the)',
    'United States of America (the)',
    'Uruguay',
    'Uzbekistan',
    'Vanuatu',
    'Venezuela (Bolivarian Republic of)',
    'Viet Nam',
    'Virgin Islands (British)',
    'Virgin Islands (U.S.)',
    'Wallis and Futuna',
    'Western Sahara',
    'Yemen',
    'Zambia',
    'Zimbabwe',
    'Åland Islands',
  ];

  useEffect(() => {
    if (Object.keys(companyData).length > 0) {
      form.setFieldsValue({
        email: companyData.email,
        cname: companyData.name,
        city: companyData.city,
        country: companyData.country,
        state: companyData.state,
        state_pin_code: companyData.state_pin_code,
        first_name: '',
        last_name: '',
        address1: companyData.address1,
        address2: companyData.address2,
      });
    }
  }, [companyData, form]);

  //form code
  const [createUser, setCreateUser] = useState(false);
  const [showmsg, setShowmsg] = useState(true);
  const [showEmsg, setShowEmsg] = useState(true);
  useEffect(() => {
    if (isError && isErrorType === 'COMPANY_MANAGEMENT') {
      setCreateUser(true);
    } else if (!isError && isErrorType === 'COMPANY_MANAGEMENT' && isUser) {
      setCreateUser(false);
    } else {
      setCreateUser(false);
    }
    if (cisError) {
      setShowmsg(false);
      setShowEmsg(true);
      setshowLoader(false);
    } else if (!cisError && cisErrorType === 'COMPANY_CREATED') {
      setShowmsg(true);
      setShowEmsg(false);
    } else {
      setShowEmsg(false);
      setShowmsg(false);
      setshowLoader(false);
    }
  }, [isError, isErrorType, isUser, cisError, cisErrorType]);

  const onClickCreateUser = async () => {
    if (
      form.getFieldValue('first_name') !== '' &&
      form.getFieldValue('last_name') !== '' &&
      typeof form.getFieldValue('first_name') !== 'undefined' &&
      typeof form.getFieldValue('last_name') !== 'undefined'
    ) {
      createNewUser(
        form.getFieldValue('first_name'),
        form.getFieldValue('last_name'),
        form.getFieldValue('email')
      );
    } else {
      message.error('Please provide user details');
    }
  };
  useEffect(() => {
    if (isOpen) {
      setshowLoader(false);
      cancel();
    }
  }, [cancel, isOpen]);

  return (
    <Modal
      title='Edit Company'
      visible={visible}
      centered
      footer={null}
      width={700}
      destroyOnClose={true}
      onCancel={(e) => cancel(false)}
    >
      <Form
        form={form}
        layout='vertical'
        name='new-company'
        preserve={false}
        onFinish={onSubmit}
      >
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              name='cname'
              label={<span>Company Name</span>}
              rules={[
                {
                  required: true,
                  message: `Please input Company Name`,
                },
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                        );
                      }
                      return Promise.resolve();
                    } else {
                      return Promise.resolve();
                    }
                  },
                }),
              ]}
            >
              <Input placeholder='Company Name' />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name='email'
          label={<span>Company Admin</span>}
          className='mb-2'
          rules={[
            {
              required: true,
              message: `Please input company admin's email`,
            },
            {
              type: 'email',
              message: 'Please enter a validate email!',
            },
            ({ getFieldValue }) => ({
              validator(rule, value) {
                if (value) {
                  if (validator.isEmail(getFieldValue('email'))) {
                    checkUserByEmail(getFieldValue('email'));
                  }
                  if (!createUser) {
                    return Promise.resolve();
                  }
                  return Promise.resolve();
                }
              },
            }),
            ({ getFieldValue }) => ({
              validator(rule, value) {
                if (value) {
                  var format =
                    /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                  if (format.test(value)) {
                    return Promise.reject(
                      'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                    );
                  }
                  return Promise.resolve();
                } else {
                  return Promise.resolve();
                }
              },
            }),
          ]}
        >
          <Input placeholder='Email Id' />
        </Form.Item>
        <Col
          span={24}
          className={'border mb-4 ' + (createUser ? '' : 'd-none')}
        >
          <Form.Item className='pl-3 pt-3 pr-3 mb-0 pb-0'>
            <p className='border-bottom text-danger'>
              Please Enter User details to create a new user
            </p>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name='first_name'
                  label={<span>First Name</span>}
                  className='mb-2'
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(rule, value) {
                        if (value) {
                          var format =
                            /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                          if (format.test(value)) {
                            return Promise.reject(
                              'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                            );
                          }
                          return Promise.resolve();
                        } else {
                          return Promise.resolve();
                        }
                      },
                    }),
                  ]}
                >
                  <Input placeholder='First Name' />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name='last_name'
                  label={<span>Last Name</span>}
                  className='mb-2'
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(rule, value) {
                        if (value) {
                          var format =
                            /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                          if (format.test(value)) {
                            return Promise.reject(
                              'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                            );
                          }
                          return Promise.resolve();
                        } else {
                          return Promise.resolve();
                        }
                      },
                    }),
                  ]}
                >
                  <Input placeholder='Last Name' />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item className='text-right mb-3 mt-0'>
              <Button
                type='primary'
                htmlType='button'
                onClick={(e) => {
                  e.preventDefault();
                  onClickCreateUser();
                }}
              >
                Create
              </Button>
            </Form.Item>
          </Form.Item>
        </Col>

        <Row gutter={16} className='mt-4'>
          <Col span={12}>
            <Form.Item
              name='address1'
              label={<span>Address 1</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                        );
                      }
                      return Promise.resolve();
                    } else {
                      return Promise.resolve();
                    }
                  },
                }),
              ]}
            >
              <Input placeholder='Address 1' />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name='address2'
              label={<span>Address 2</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                        );
                      }
                      return Promise.resolve();
                    } else {
                      return Promise.resolve();
                    }
                  },
                }),
              ]}
            >
              <Input placeholder='Address 2' />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name='city'
              label={<span>City</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                        );
                      }
                      return Promise.resolve();
                    } else {
                      return Promise.resolve();
                    }
                  },
                }),
              ]}
            >
              <Input placeholder='City' />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name='state'
              label={<span>State</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                        );
                      }
                      return Promise.resolve();
                    } else {
                      return Promise.resolve();
                    }
                  },
                }),
              ]}
            >
              <Input placeholder='State' />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name='country'
              label={<span>Country</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                        );
                      }
                      return Promise.resolve();
                    } else {
                      return Promise.resolve();
                    }
                  },
                }),
              ]}
            >
              <Select size={'default'} style={{ width: '100%' }}>
                {countryList.map((item, index) => (
                  <Option key={index} value={item}>
                    {item}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name='state_pin_code'
              label={<span>Zipcode</span>}
              rules={[
                ({ getFieldValue }) => ({
                  validator(rule, value) {
                    if (value) {
                      var format =
                        /(\W*(<script)\W*)|(\W*(javascript)\W*)|(\W*(jquery)\W*)|(\W*(console.)\W*)|(\W*(<)\W*)|(\W*(>)\W*)/;
                      if (format.test(value)) {
                        return Promise.reject(
                          'Restricted character/word(s) detected. Following characters are not allowed - <, >, javascript, jquery, console., <script'
                        );
                      }
                      return Promise.resolve();
                    } else {
                      return Promise.resolve();
                    }
                  },
                }),
              ]}
            >
              <Input placeholder='Zipcode' />
            </Form.Item>
          </Col>
        </Row>
        <motion.div
          initial={{ opacity: 0, marginBottom: 0 }}
          animate={{
            opacity: 1,
            marginBottom: 10,
          }}
          className=''
        >
          {showEmsg && (
            <Alert type='error' showIcon message={cerrMessage}></Alert>
          )}
          {showmsg && (
            <Alert type='success' showIcon message={cerrMessage}></Alert>
          )}
        </motion.div>
        <Form.Item className='text-right mb-0'>
          <Button type='primary' htmlType='submit' disabled={showLoader}>
            {showLoader ? <SyncOutlined spin /> : 'Save'}
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

EditCompany.propTypes = {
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
  companyData: PropTypes.object,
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
  companyData: state.company.editCompany,
});
export default connect(mapStateToProps, {
  checkUserByEmail,
  createNewUser,
  createCompanyAPI,
  editCompanyAPI,
})(EditCompany);
