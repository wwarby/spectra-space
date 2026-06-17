import React from "react";
import { Lock } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";

export default function PermissionDeniedModal({ isOpen, onClose, onConfirm }) {
  const handle = {
    confirm: () => {
      if (onConfirm) onConfirm();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(245, 158, 11, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Lock size={36} color="#f59e0b" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>{t("err_permission_denied_title")}</h2>
      </div>
      <div className={styles.body}>
        <p>
          {t("err_permission_denied_desc")}
        </p>
      </div>
      <div className={styles.actionRow}>
        <button className={styles.cancelBtn} onClick={onClose}>
          {t("cancel")}
        </button>
        <button className={styles.confirmBtn} style={{ background: "var(--accent-purple)" }} onClick={handle.confirm}>
          {t("select_folder_btn")}
        </button>
      </div>
    </Modal>
  );
}
