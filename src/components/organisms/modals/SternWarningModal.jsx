import React from "react";
import { ShieldAlert } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";

/** Second confirmation for items that macOS or apps may depend on. */
export default function SternWarningModal({
  isOpen,
  onClose,
  skipSternWarning,
  onSkipChange,
  onConfirm
}) {
  const handle = {
    checkboxChange: (e) => {
      const checked = e.target.checked;
      if (onSkipChange) onSkipChange(checked);
    },
    confirm: () => {
      if (onConfirm) onConfirm();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(245, 158, 11, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <ShieldAlert size={36} color="#f59e0b" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>{t("stern_warning_title")}</h2>
      </div>
      <div className={styles.body}>
        <p>
          {t("stern_warning_desc1")}
        </p>
        <p style={{ marginTop: "10px", fontWeight: "bold", color: "#f87171" }}>
          {t("stern_warning_desc2")}
        </p>
        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={skipSternWarning}
            onChange={handle.checkboxChange}
          />
          {t("dont_show_again")}
        </label>
      </div>
      <div className={`${styles.actionRow} ${styles.verticalActions}`}>
        <button className={styles.confirmBtn} onClick={handle.confirm}>
          {t("stern_confirm")}
        </button>
        <button className={styles.cancelBtn} onClick={onClose}>
          {t("stern_cancel")}
        </button>
      </div>
    </Modal>
  );
}
