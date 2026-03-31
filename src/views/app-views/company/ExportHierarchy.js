import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { Link } from "react-router-dom/cjs/react-router-dom.min";
import { DownloadOutlined } from "@ant-design/icons";

const ExportHierarchyExcel = ({ hierarchyData, isCompany = false }) => {
  const headers = isCompany
    ? [
        "Subsidiary",
        "Division",
        "Sub Division",
        "Location",
        "Sub Location",
        "Function",
        "Sub Function",
      ]
    : [
        "ID", // Added UUID as the first column
        "Subsidiary",
        "Division",
        "Sub Division",
        "Location",
        "Sub Location",
        "Function",
        "Sub Function",
        "Legal Admin Email",
        "First Name",
        "Last Name",
      ];

  let dataMap = new Map();

  // Store items by ID for easy lookup
  hierarchyData.forEach((item) => {
    dataMap.set(item.id, item);
  });

  let rows = [];

  // Iterate over hierarchyData to structure it properly
  for (let i = 1; i < hierarchyData.length; i++) {
    let rowData = Array(headers.length).fill("");

    let current = hierarchyData[i];
    let parent = dataMap.get(current.parent);

    // Insert UUID in the first column
    rowData[0] = current.uuid;

    if (parent) {
      if (!parent.header || parent.header === "") {
        rowData[headers.indexOf("Subsidiary")] = current.title;
      } else {
        let parentIndex = headers.indexOf(parent.header);
        if (parentIndex !== -1) {
          rowData[parentIndex] = current.title;
        }
      }

      while (parent) {
        let grandParent = dataMap.get(parent.parent);
        if (grandParent) {
          let grandParentIndex = headers.indexOf(grandParent.header);
          if (grandParentIndex !== -1) {
            rowData[grandParentIndex] = parent.title;
          } else if (!grandParent.header || grandParent.header === "") {
            rowData[headers.indexOf("Subsidiary")] = parent.title;
          }
        }
        parent = grandParent;
      }
    }

    rows.push(rowData);
  }

  const generateExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Hierarchy Data");

    // Apply styles to header
    worksheet.columns = headers.map((header) => ({
      header,
      key: header,
      width: 20, // Adjusted width for readability
    }));

    // Style Headers
    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } }; // White text
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "305496" },
      }; // Dark Blue background
      cell.alignment = { horizontal: "left", vertical: "middle" };
    });

    // Add rows
    worksheet.addRows(rows);

    // Create buffer and trigger download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(blob, "Hierarchy_Data.xlsx");
  };

  return (
    <Link
      to="#!"
      type="primary"
      className="text-primary mb-2 mr-2 float-right"
      style={{ marginTop: "-10px" }}
      onClick={generateExcel}
    >
      <DownloadOutlined /> Template
    </Link>
  );
};

export default ExportHierarchyExcel;
