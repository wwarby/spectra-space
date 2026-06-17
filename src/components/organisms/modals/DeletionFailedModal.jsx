import React from "react";
import { ShieldAlert } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";

export default function DeletionFailedModal({ isOpen, onClose }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <ShieldAlert size={36} color="#ef4444" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>{t("err_retry_failed_title")}</h2>
      </div>
      <div className={styles.body}>
        <p>
          {t("err_retry_failed_desc")}
        </p>
      </div>
      <div className={styles.actionRow}>
        <button className={styles.closeBtn} onClick={onClose}>
          {t("ok")}
        </button>
      </div>
    </Modal>
  );
}
