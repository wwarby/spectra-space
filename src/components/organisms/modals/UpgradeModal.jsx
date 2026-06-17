import React from "react";
import { HardDrive } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";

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
    <Modal isOpen={isOpen} onClose={onClose} className={styles.proCard}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(168, 85, 247, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <HardDrive size={36} color="var(--accent-purple)" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>{t("upgrade_to_pro")}</h2>
      </div>
      <div className={styles.body} style={{ textAlign: "left", padding: "0 10px" }}>
        <p style={{ fontSize: "0.95rem", lineHeight: "1.5", textAlign: "center", marginBottom: "16px" }}>
          {t("upgrade_desc")}
        </p>
        <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", borderRadius: "12px", padding: "16px", marginBottom: "20px" }}>
          <h4 style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--accent-purple)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "12px" }}>
            {t("pro_features_list_title")}
          </h4>
          <ul style={{ margin: 0, paddingLeft: "20px", fontSize: "0.9rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "8px" }}>
            <li>{t("pro_feature_1")}</li>
            <li>{t("pro_feature_2")}</li>
            <li>{t("pro_feature_3")}</li>
          </ul>
        </div>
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
