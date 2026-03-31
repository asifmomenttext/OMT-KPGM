import { Button, Card, Input, Popconfirm, Select } from "antd";
import React, { useEffect, useRef, useState } from "react";
import {
  DeleteOutlined,
  EditOutlined,
  MinusOutlined,
  PlusOutlined,
} from "@ant-design/icons";

const deleteAllChildren = (list, parentId) => {
  const children = list.filter((item) => item.parent === parentId);
  children.forEach((child) => {
    list = deleteAllChildren(list, child.id);
  });
  return list.filter((item) => item.parent !== parentId);
};

const generateUUID = () => {
  return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) =>
    (
      c ^
      (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))
    ).toString(16)
  );
};

const hierarchy = [
  "Division",
  "Sub Division",
  "Location",
  "Sub Location",
  "Function",
  "Sub Function",
];

const getValuesAfter = (inputValue) => {
  if (!inputValue) return hierarchy;
  const index = hierarchy.indexOf(inputValue);
  if (index === -1) return hierarchy;
  return hierarchy.slice(index + 1);
};

const Index = ({
  companyData,
  hierarchyData,
  sethierarchyReturnData,
  allowEdit,
}) => {
  const [structureData, setstructureData] = useState([]);
  const [mainData, setmainData] = useState([]);
  const refScroll = useRef(null);

  const newUUID = (data) => {
    let uuid = generateUUID();
    if (data.length > 0) {
      let result = data.filter((item) => item.uuid === uuid);
      if (result.length > 0) {
        uuid = newUUID(data);
      }
    }
    return uuid;
  };

  const setMaindataFunc = (data, isDelete = false) => {
    let mainSet = mainData;
    if (isDelete) {
      mainSet = deleteAllChildren(mainSet, data.id);
      mainSet = mainSet.filter(
        (ele) => ele.id !== data.id && ele.parent !== data.id
      );
    } else {
      if (mainSet.filter((ele) => ele.id === data.id).length > 0) {
        mainSet = mainSet.map((ele) => {
          if (ele.id === data.id) {
            return { ...ele, header: data.header, title: data.title };
          }
          return ele;
        });
      } else {
        mainSet.push(data);
      }
    }
    setmainData(mainSet);
  };

  useEffect(() => {
    if (hierarchyData.length > 0) {
      setmainData(hierarchyData);
      let parent = hierarchyData.filter((item) => item.parent === null);
      if (parent.length > 0) {
        let children = hierarchyData.filter(
          (item) => item.parent === parent[0].id
        );
        setstructureData([
          {
            ...parent[0],
            chidren: children.map((ele, index) => {
              if (index === 0) {
                return { ...ele, isEdit: false };
              }
              return { ...ele, isEdit: false };
            }),
            isOpen: false,
          },
        ]);
      }
    } else {
      setstructureData([]);
      setmainData([]);
    }
  }, [hierarchyData]);

  useEffect(() => {
    sethierarchyReturnData(mainData);
  }, [mainData, sethierarchyReturnData]);

  return (
    <div
      className="d-flex flex-row flex-nowrap"
      style={{ overflowX: "auto", minWidth: "100%" }}
      ref={refScroll}
    >
      {structureData.length > 0 ? (
        structureData.map((ele, index) => (
          <div
            className="p-0 "
            style={{
              width: "auto",
              display: structureData.length > 0 ? "flex" : "flex",
            }}
            key={index}
          >
            <Card
              bordered={false}
              bodyStyle={{
                width: 220,
                minHeight: 260,
                padding: "10px",
              }}
              className="border mr-2"
            >
              {index > 0 &&
                (!structureData[index].isEdit &&
                structureData[index].header !== "" ? (
                  <h5 className="border-bottom">
                    {structureData[index].header}{" "}
                    <EditOutlined
                      className="text-success"
                      style={{
                        position: "absolute",
                        right: "14px",
                        top: "11px",
                        cursor: "pointer",
                      }}
                      onClick={() => {
                        let data = [...structureData];
                        data[index].isEdit = true;
                        setstructureData([...data]);
                      }}
                    />
                  </h5>
                ) : (
                  <div className="border-bottom">
                    <Select
                      size="small"
                      defaultValue=""
                      style={{
                        width: "100%",
                        fontSize: "13px",
                      }}
                      onChange={(e) => {
                        let data = [...structureData];
                        data[index].header = e;
                        data[index].isEdit = false;
                        setMaindataFunc(data[index]);
                        if (index > 0) {
                          data[index - 1].chidren = data[index - 1].chidren.map(
                            (item) => {
                              if (item.id === data[index].id) {
                                return { ...item, header: data[index].header };
                              }
                              return item;
                            }
                          );
                        }
                        setstructureData([...data]);
                      }}
                      value={structureData[index].header}
                    >
                      <Select.Option value="">Select Level</Select.Option>
                      {getValuesAfter(structureData[index - 1].header).map(
                        (it) => (
                          <Select.Option key={it} value={it}>
                            {it}
                          </Select.Option>
                        )
                      )}
                    </Select>
                  </div>
                ))}
              <Button
                size="small"
                style={{
                  height: "30px",
                  borderRadius: "5px",
                }}
                type="primary"
                className="border mb-2 p-1 w-100"
                onClick={() => {
                  let newData = [...structureData];
                  if (
                    mainData.filter((et) => et.header === "" && et.title === "")
                      .length === 0
                  ) {
                    let child = newData[index].chidren.map((item) => {
                      return { ...item, isEdit: false };
                    });
                    let uuid = newUUID(mainData);
                    let set = {
                      isEdit: true,
                      id: parseInt(mainData[mainData.length - 1].id) + 1,
                      uuid: uuid,
                      header: "",
                      title: "",
                      parent: ele.id,
                    };
                    child.push(set);
                    setMaindataFunc(set);
                    newData[index].chidren = child;
                    setstructureData([...newData]);
                  }
                }}
              >
                {
                  <PlusOutlined
                    style={{
                      opacity: "0.5",
                      width: "100%",
                    }}
                  />
                }
              </Button>
              {ele.chidren.map((item, itemDex) =>
                item.isEdit ? (
                  <div
                    key={itemDex}
                    className="p-2 w-100 border mb-1 "
                    style={{
                      background: "rgba(0,0,0,0.015)",
                      position: "relative",
                      minHeight: "60px",
                    }}
                  >
                    <Input
                      size="small"
                      value={item.title}
                      placeholder="Title"
                      onChange={(e) => {
                        let data = [...structureData];
                        data[index].chidren[itemDex].title = e.target.value;
                        setMaindataFunc(data[index].chidren[itemDex]);
                        setstructureData([...data]);
                      }}
                      style={{
                        width: "100%",
                        fontSize: "13px",
                      }}
                      className="mb-2"
                    />
                    {/* <Select
                      size="small"
                      defaultValue=""
                      style={{
                        width: "100%",
                        fontSize: "13px",
                      }}
                      onChange={(e) => {
                        let data = [...structureData];
                        data[index].chidren[itemDex].header = e;
                        setMaindataFunc(data[index].chidren[itemDex]);
                        setstructureData([...data]);
                      }}
                      value={item.header}
                    >
                      <Select.Option value="">Select Level</Select.Option>
                      {getValuesAfter(ele.header).map((it) => (
                        <Select.Option key={it} value={it}>
                          {it}
                        </Select.Option>
                      ))}
                    </Select> */}
                    <div
                      style={{
                        position: "relative",
                        height: "30px",
                      }}
                      className="text-right"
                    >
                      <Button
                        size="small"
                        style={{
                          height: "30px",
                          borderRadius: "5px",
                          fontSize: "13px",
                        }}
                        type="default"
                        className="border mb-2 mr-1 py-1 px-2 mt-1 ml-auto"
                        onClick={() => {
                          item.isEdit = false;
                          let data = [...structureData];
                          data[index].chidren[itemDex] = item;
                          if (item.title === "") {
                            data[index].chidren.splice(itemDex, 1);
                            setMaindataFunc(item, true);
                          }
                          setstructureData([...data]);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="small"
                        style={{
                          height: "30px",
                          borderRadius: "5px",
                          fontSize: "13px",
                        }}
                        onClick={() => {
                          item.isEdit = false;
                          let data = [...structureData];
                          data[index].chidren[itemDex] = item;
                          setMaindataFunc(item);
                          setstructureData([...data]);
                        }}
                        type="primary"
                        className="border mb-2 py-1 px-2 mt-1 ml-auto"
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={itemDex}
                    className="p-2 w-100 border mb-1"
                    style={{
                      background:
                        structureData.filter((el) => el.id === item.id).length >
                        0
                          ? "rgba(4, 209, 130, 0.08)"
                          : "rgba(0,0,0,0.015)",
                      position: "relative",
                      minHeight: "60px",
                      border:
                        structureData.filter((el) => el.id === item.id).length >
                        0
                          ? "1px solid rgba(4, 209, 130, 0.8)"
                          : "1px solid rgba(0,0,0,0.015)",
                    }}
                  >
                    <h5
                      className="mb-0 text-wrap "
                      style={{ paddingRight: "60px" }}
                    >
                      {item.title}
                    </h5>
                    {structureData.filter((el) => el.id === item.id).length >
                    0 ? (
                      <MinusOutlined
                        className="text-primary"
                        style={{
                          position: "absolute",
                          right: "6px",
                          top: "11px",
                          cursor: "pointer",
                        }}
                        onClick={() => {
                          let data = [...structureData];
                          let child = mainData.filter(
                            (el) => el.parent === item.id
                          );
                          if (
                            data.filter((el) => el.id === item.id).length > 0
                          ) {
                            data = data.slice(0, index + 1);
                          } else {
                            data = data.slice(0, index + 1);
                            data.push({
                              ...item,
                              chidren: child,
                            });
                          }
                          setstructureData([...data]);
                          setTimeout(() => {
                            refScroll.current.scrollLeft =
                              refScroll.current.scrollWidth;
                          }, 10);
                        }}
                      />
                    ) : (
                      <PlusOutlined
                        className="text-primary"
                        style={{
                          position: "absolute",
                          right: "6px",
                          top: "11px",
                          cursor: "pointer",
                        }}
                        onClick={() => {
                          let data = [...structureData];
                          let child = mainData.filter(
                            (el) => el.parent === item.id
                          );
                          if (
                            data.filter((el) => el.id === item.id).length > 0
                          ) {
                            data = data.filter((el) => el.id !== item.id);
                          } else {
                            data = data.slice(0, index + 1);
                            data.push({
                              ...item,
                              chidren: child.map((el) => ({
                                ...el,
                                isEdit: false,
                              })),
                            });
                          }
                          setstructureData([...data]);
                          setTimeout(() => {
                            refScroll.current.scrollLeft =
                              refScroll.current.scrollWidth;
                          }, 10);
                        }}
                      />
                    )}
                    {allowEdit && (
                      <Popconfirm
                        title="Are you sure?"
                        onConfirm={() => {
                          let data = [...structureData];
                          data[index].chidren.splice(itemDex, 1);
                          function deleteAllChildren(data, id) {
                            const children = data.filter(
                              (item) => item.parent === id
                            );
                            children.forEach((child) => {
                              data = deleteAllChildren(data, child.id);
                            });
                            return data.filter((item) => item.parent !== id);
                          }
                          data = deleteAllChildren(data, item.id);
                          data = data.filter((el) => el.id !== item.id);
                          setMaindataFunc(item, true);
                          setstructureData([...data]);
                        }}
                      >
                        <DeleteOutlined
                          className="text-danger"
                          style={{
                            position: "absolute",
                            right: "26px",
                            top: "11px",
                            cursor: "pointer",
                          }}
                          onClick={() => {}}
                        />
                      </Popconfirm>
                    )}
                    <EditOutlined
                      className="text-success"
                      style={{
                        position: "absolute",
                        right: allowEdit ? "48px" : "26px",
                        top: "11px",
                        cursor: "pointer",
                      }}
                      onClick={() => {
                        item.isEdit = true;
                        let data = [...structureData];
                        data[index].chidren[itemDex] = item;
                        setstructureData([...data]);
                      }}
                    />
                  </div>
                )
              )}
            </Card>
          </div>
        ))
      ) : (
        <div
          className="p-0 "
          style={{
            width: "auto",
            display: structureData.length > 0 ? "flex" : "flex",
          }}
        >
          <Card
            bordered={false}
            bodyStyle={{
              width: 220,
              minHeight: 260,
              padding: "14px",
            }}
            className="border mr-2"
          >
            <button
              style={{
                background: "rgba(0,0,0,0.04)",
                padding: "12px 20px",
                width: "100%",
                height: "240px",
                cursor: "pointer",
              }}
              type="button "
              className="border "
            >
              {
                <PlusOutlined
                  style={{
                    fontSize: "60px",
                    opacity: "0.5",
                    width: "100%",
                  }}
                />
              }
            </button>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Index;
