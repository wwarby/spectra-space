import React from "react";
import { Info } from "lucide-react";
import Modal from "../Modal/Modal";
import styles from "../Modal/Modal.module.css";
import { t } from "../../i18n";

export default function SandboxModal({ isOpen, onClose, onConfirm }) {
  const handle = {
    confirm: () => {
      if (onConfirm) onConfirm();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(245, 158, 11, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Info size={36} color="#f59e0b" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>macOS Sandbox</h2>
      </div>
      <div className={styles.body}>
        <p>
          App Store Sandboxing restricts direct access to the root drive. To scan your disk, please click below to select a folder or drive.
        </p>
      </div>
      <div className={styles.actionRow}>
        <button className={styles.cancelBtn} onClick={onClose}>
          {t("cancel")}
        </button>
        <button className={styles.confirmBtn} style={{ background: "var(--accent-purple)" }} onClick={handle.confirm}>
          {t("select_folder")}
        </button>
      </div>
    </Modal>
  );
}
