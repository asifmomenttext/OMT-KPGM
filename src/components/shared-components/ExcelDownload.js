import React from "react";
import { Button } from "antd";
import { FileExcelOutlined } from "@ant-design/icons";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

const ExcelDownload = ({ columns, dataSet1, filename }) => {
  const handleDownload = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Sheet 1");

    // Add header row
    worksheet.addRow(columns);

    // Add data rows
    dataSet1.forEach((data) => {
      const row = columns.map((col) => data[col]);
      worksheet.addRow(row);
    });

    // Apply styling to header
    columns.forEach((_, index) => {
      const cell = worksheet.getRow(1).getCell(index + 1);
      cell.font = { bold: true, size: 12 };
    });

    // Write to buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Save as file
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(blob, `${filename}__${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <Button
      type="primary"
      icon={<FileExcelOutlined />}
      onClick={handleDownload}
      disabled={dataSet1.length === 0}
    >
      Download Excel
    </Button>
  );
};

export default ExcelDownload;

