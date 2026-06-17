import React from "react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";

export default function UpgradeSuccessModal({ isOpen, onClose }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(34, 197, 94, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: "2rem", color: "#22c55e" }} aria-hidden="true">✓</span>
        </div>
        <h2 className={styles.title}>{t("upgrade_success_title")}</h2>
      </div>
      <div className={styles.body} style={{ textAlign: "center" }}>
        <p style={{ fontSize: "0.95rem" }}>
          {t("upgrade_success_desc")}
        </p>
      </div>
      <button 
        className={styles.confirmBtn} 
        style={{ background: "#22c55e", width: "100%" }} 
        onClick={onClose}
      >
        {t("confirm")}
      </button>
    </Modal>
  );
}
