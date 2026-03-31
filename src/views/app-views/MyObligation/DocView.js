import { Modal } from "antd";
import React from "react";

const DocView = ({ visible, cancel, docUrl, docType, setdocType, setdocUrl }) => {
  return (
    <Modal
      title="Document"
      visible={visible}
      centered
      footer={null}
      width={900}
      destroyOnClose
      onCancel={() => {
        setdocType("");
        setdocUrl("");
        cancel(false);
      }}
    >
      {docType.toLowerCase().includes("image") ? (
        <img
          src={docUrl}
          style={{ maxWidth: "100%", maxHeight: "80vh", width: "auto", height: "auto" }}
          alt="document"
        />
      ) : docType.toLowerCase().includes("pdf") || docType.toLowerCase().includes("text") ? (
        <iframe
          src={docUrl}
          style={{ width: "100%", height: "80vh" }}
          title="document"
          allowFullScreen={false}
          frameBorder="0"
          loading="lazy"
          className="w-100"
        />
      ) : (
        <>
          <p style={{ textAlign: "center", fontSize: "16px", fontStyle: "italic" }}>
            Please check downloads to review the file
          </p>
          <iframe src={docUrl} title="document" style={{ display: "none" }} />
        </>
      )}
    </Modal>
  );
};

export default DocView;
