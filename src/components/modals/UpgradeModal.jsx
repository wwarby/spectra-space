import React from "react";
import { HardDrive } from "lucide-react";
import Modal from "../Modal/Modal";
import styles from "../Modal/Modal.module.css";
import { t } from "../../i18n";

export default function UpgradeModal({
  isOpen,
  onClose,
  isRestoring,
  onPurchase,
  onRestore
}) {
  const handle = {
    purchase: () => {
      if (onPurchase) onPurchase();
    },
    restore: () => {
      if (onRestore) onRestore();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(168, 85, 247, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <HardDrive size={36} color="var(--accent-purple)" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>{t("upgrade_to_pro")}</h2>
      </div>
      <div className={styles.body} style={{ textAlign: "center" }}>
        <p style={{ fontSize: "0.95rem", lineHeight: "1.5" }}>
          {t("upgrade_desc")}
        </p>
      </div>
      <div className={styles.actionRow} style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
        <button 
          className={styles.confirmBtn} 
          style={{ 
            background: "linear-gradient(135deg, var(--accent-indigo), var(--accent-purple))", 
            width: "100%", 
            padding: "12px", 
            fontSize: "1rem",
            opacity: isRestoring ? 0.5 : 1,
            cursor: isRestoring ? "not-allowed" : "pointer"
          }} 
          disabled={isRestoring}
          onClick={handle.purchase}
        >
          {t("upgrade_button")}
        </button>
        <button 
          className={styles.cancelBtn} 
          style={{ 
            width: "100%", 
            border: "1px solid rgba(255, 255, 255, 0.1)", 
            background: "rgba(255, 255, 255, 0.02)", 
            color: "var(--text-secondary)",
            padding: "10px",
            fontSize: "0.9rem",
            opacity: isRestoring ? 0.5 : 1,
            cursor: isRestoring ? "not-allowed" : "pointer"
          }} 
          disabled={isRestoring}
          onClick={handle.restore}
        >
          {isRestoring ? t("restoring") : t("restore_purchases")}
        </button>
        <button 
          className={styles.cancelBtn} 
          style={{ 
            width: "100%", 
            border: "none", 
            background: "transparent",
            opacity: isRestoring ? 0.5 : 1,
            cursor: isRestoring ? "not-allowed" : "pointer"
          }} 
          disabled={isRestoring}
          onClick={onClose}
        >
          {t("cancel")}
        </button>
      </div>
    </Modal>
  );
}
