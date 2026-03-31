import React, { useEffect, useState } from "react";
import {
  Button,
  Col,
  Input,
  message,
  Popover,
  Row,
  Select,
  Tooltip,
} from "antd";
import {
  FilterFilled,
  PlusOutlined,
  SearchOutlined,
  CloseCircleOutlined,
  CheckCircleFilled,
  ReloadOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom/cjs/react-router-dom.min";

const { Option } = Select;

const Index = ({
  filterStyle,
  searchText,
  onSearch,
  filterColumns,
  filterSelectedData,
  onFilter,
  placement = "bottomLeft",
  onColumnChange,
  onresetData,
  rangeValue,
  totalRange = 20,
  onRangeChange,
  buttonSize = "default",
  showSearch = true,
}) => {
  const [search, setsearch] = useState("");
  const [filterData, setfilterData] = useState([
    {
      column: "",
      value: "",
      operation: "",
      options: [],
      dropdown: false,
    },
  ]);

  const [filteredDataFlag, setfilteredDataFlag] = useState(0);

  useEffect(() => {
    setsearch(searchText);
  }, [searchText]);

  useEffect(() => {
    setfilterData((prev) =>
      filterSelectedData.length > 0
        ? filterSelectedData
        : [
            {
              column: "",
              value: "",
              operation: "",
              options: [],
              dropdown: false,
            },
          ]
    );
  }, [filterSelectedData]);

  // const [rangeDropdown, setrangeDropdown] = useState([]);

  // useEffect(() => {
  //   //write a code which make a list of object with label as 0 - rangeValue, rangeValue - rangeValue * 2 and so on
  //   if (totalRange > 0) {
  //     const tempArray = [];
  //     let index = 1;
  //     for (let i = 0; i < totalRange; i++) {
  //       let init = i;
  //       i = i + rangeValue;
  //       tempArray.push({
  //         key: index,
  //         value: `${init} - ${i}`,
  //         children: [init, i],
  //       });
  //       i--;
  //       index++;
  //     }
  //     setrangeDropdown(tempArray);
  //   }
  // }, [totalRange, rangeValue]);

  const [searchOpen, setsearchOpen] = useState(false);
  const [filterOpen, setfilterOpen] = useState(false);

  return (
    <div style={{ ...filterStyle }}>
      {showSearch && (
        <Popover
          placement={placement}
          trigger="click"
          style={{ maxWidth: "800px" }}
          visible={searchOpen}
          onVisibleChange={(visible) => {
            setsearchOpen(visible);
          }}
          title={
            <div>
              Search{" "}
              <Link
                to="#!"
                onClick={(e) => {
                  e.preventDefault();
                  setfilterData([]);
                  setsearch("");
                  onresetData();
                  setfilteredDataFlag(0);
                }}
                style={{ float: "right" }}
              >
                Reset
              </Link>
            </div>
          }
          content={
            <Row gutter={16} style={{ minWidth: "400px", width: "100%" }}>
              <Col sm={24}>
                <Input.Search
                  placeholder="Search"
                  value={search}
                  onChange={(e) => setsearch(e.target.value)}
                  size="small"
                  enterButton
                  onSearch={(e) => {
                    if (e === "") {
                      setfilterData([]);
                      setsearch("");
                      onresetData();
                      setfilteredDataFlag(0);
                    } else {
                      setfilteredDataFlag(1);
                      onSearch(e);
                    }
                    setsearchOpen(false);
                  }}
                  allowClear
                />
              </Col>
              <Col sm={24} className="text-right mt-2">
                <Button
                  type="default"
                  onClick={() => {
                    setsearchOpen(false);
                  }}
                >
                  Cancel
                </Button>
              </Col>
            </Row>
          }
        >
          <Button type="primary" icon={<SearchOutlined />} size={buttonSize}>
            Search{" "}
            {filteredDataFlag === 1 ? (
              <CheckCircleFilled
                className="ml-2 text-white"
                style={{ fontSize: "16px", float: "right", marginTop: "2px" }}
              />
            ) : (
              ""
            )}
          </Button>
        </Popover>
      )}
      <Popover
        placement={placement}
        visible={filterOpen}
        onVisibleChange={(visible) => {
          setfilterOpen(visible);
        }}
        title={
          <div>
            Filters{" "}
            <Link
              to="#!"
              onClick={(e) => {
                e.preventDefault();
                setfilterData([]);
                setsearch("");
                onresetData();
                setfilteredDataFlag(0);
              }}
              style={{ float: "right" }}
            >
              Reset
            </Link>
          </div>
        }
        content={
          <Row
            gutter={16}
            className=""
            style={{ minWidth: "600px", width: "100%" }}
          >
            <Col sm={24} className="">
              {filterData.map((ele, index) => (
                <Row gutter={8} className="mb-2" key={index}>
                  {filterData.length > 1 && (
                    <Col sm={3}>
                      {index !== 0 && (
                        <Select
                          style={{ width: "100%", maxWidth: "350px" }}
                          size="small"
                          placeholder=""
                          value={filterData[index].operation}
                          onChange={(e) => {
                            let data = [...filterData];
                            data[index].operation = e;
                            setfilterData(data);
                          }}
                        >
                          <Option value={"and"}>AND</Option>
                          <Option value={"or"}>OR</Option>
                        </Select>
                      )}
                    </Col>
                  )}
                  <Col sm={filterData.length > 1 ? 10 : 12}>
                    {index === 0 && <label>Fields</label>}
                    <Select
                      style={{ width: "100%", maxWidth: "350px" }}
                      size="small"
                      placeholder="Fields"
                      onChange={(e) => {
                        setfilterData((prev) => {
                          prev[index].column = e;
                          onColumnChange(e, index, prev);
                          return prev;
                        });
                      }}
                    >
                      {filterColumns.map((item, ind) => (
                        <Option value={item.key} key={ind}>
                          {item.value}
                        </Option>
                      ))}
                    </Select>
                  </Col>
                  <Col
                    sm={index === 0 ? (filterData.length > 1 ? 10 : 12) : 10}
                    className="pr-0"
                  >
                    {index === 0 && <label>Value</label>}
                    {ele.dropdown ? (
                      <Select
                        showSearch
                        style={{ width: "100%", maxWidth: "350px" }}
                        size="small"
                        placeholder="Value"
                        sear
                        onChange={(e) => {
                          let data = [...filterData];
                          data[index].value = e;
                          setfilterData(data);
                        }}
                      >
                        {ele.options.map((item, ind) => (
                          <Option value={item.key} key={ind}>
                            {item.value}
                          </Option>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        placeholder="Value"
                        size="small"
                        onChange={(e) => {
                          let data = [...filterData];
                          data[index].value = e.target.value;
                          setfilterData(data);
                        }}
                      />
                    )}
                  </Col>
                  {index !== 0 && (
                    <Col sm={1}>
                      <CloseCircleOutlined
                        className="text-danger "
                        style={{
                          cursor: "pointer",
                          marginTop: "14px",
                          marginLeft: "6px",
                        }}
                        onClick={() =>
                          setfilterData((prev) =>
                            prev.filter((el, i) => i !== index)
                          )
                        }
                      />
                    </Col>
                  )}
                </Row>
              ))}
              {filterData.length < filterColumns.length && (
                <Link
                  to="#!"
                  onClick={(e) => {
                    e.preventDefault();
                    if (filterData.length < filterColumns.length) {
                      setfilterData((prev) => [
                        ...prev,
                        {
                          column: "",
                          value: "",
                          operation: "and",
                          options: [],
                          dropdown: false,
                        },
                      ]);
                    }
                  }}
                >
                  <PlusOutlined /> Add Fields
                </Link>
              )}
            </Col>
            <Col sm={24} className="text-right">
              <Button
                type="default"
                onClick={() => {
                  setfilterOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button
                type="primary ml-2"
                onClick={() => {
                  if (
                    filterData.filter(
                      (ele) => ele.column === "" || ele.value === ""
                    ).length > 0
                  ) {
                    if (
                      filterData.filter((ele) => ele.column === "").length > 0
                    ) {
                      message.error("Please select fields");
                      return;
                    }
                    if (
                      filterData.filter((ele) => ele.value === "").length > 0
                    ) {
                      message.error("Please provide values");
                      return;
                    }
                  }
                  onFilter(filterData);
                  setfilteredDataFlag(2);
                  setsearchOpen(false);
                }}
              >
                Apply
              </Button>
            </Col>
          </Row>
        }
        trigger="click"
        style={{ maxWidth: "800px" }}
      >
        <Button
          type="primary"
          className="ml-2"
          icon={<FilterFilled />}
          size={buttonSize}
        >
          Filters{" "}
          {filteredDataFlag === 2 ? (
            <CheckCircleFilled
              className="ml-2 text-white"
              style={{ fontSize: "16px", float: "right", marginTop: "2px" }}
            />
          ) : (
            ""
          )}
        </Button>
      </Popover>
      {filteredDataFlag > 0 && (
        <Tooltip title="Reset Filters">
          <Button
            type="primary"
            className="ml-2"
            onClick={() => {
              setfilterData([]);
              setsearch("");
              onresetData();
              setfilteredDataFlag(0);
            }}
          >
            <ReloadOutlined />
          </Button>
        </Tooltip>
      )}
      {/* <Select
        placeholder="Select"
        style={{ width: "120px" }}
        className="ml-2"
        onChange={(e, option) => {
          onRangeChange([
            parseInt(option.children.split(" - ")[0]),
            parseInt(option.children.split(" - ")[1]),
          ]);
        }}
        defaultValue={`0 - ${rangeValue}`}
      >
        {rangeDropdown.map((item, index) => (
          <Option value={item.value} key={index}>
            {item.value}
          </Option>
        ))}
      </Select> */}
    </div>
  );
};

export default Index;
