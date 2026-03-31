import { Pagination } from "antd";
import React, { useEffect, useState } from "react";

const PaginationDropdown = ({ onRangeChange, totalRange, rangeSelected }) => {
  const [reset, setreset] = useState(false);
  useEffect(() => {
    return () => {
      setreset(true);
      setTimeout(() => {
        setreset(false);
      }, 200);
    };
  }, [totalRange]);

  return (
    <div>
      {!reset && (
        <Pagination
          total={totalRange}
          showTotal={(total, range) =>
            `${range[0]}-${range[1]} of ${total} items`
          }
          onChange={(e, size) => {
            onRangeChange([e * size - size, e * size]);
          }}
          defaultPageSize={rangeSelected}
          defaultCurrent={1}
        />
      )}
    </div>
  );
};

export default PaginationDropdown;
