import React, { useState } from "react";
import { HardDrive } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";
import useProStatus from "../../../providers/useProStatus";
import useBuyProLabel from "../../../hooks/useBuyProLabel";
import LicenseKeyInput from "../../atoms/LicenseKeyInput/LicenseKeyInput";
import useAppStateContext from "../../../providers/useAppStateContext";

export default function UpgradeModal({ isOpen, onClose }) {
  const {
    isPro,
    isRestoring,
    errorMsg,
    setErrorMsg,
    purchasePro,
    restorePurchases,
    isSandboxed,
    licenseKey,
    enterLicenseKey,
    removeLicenseKey
  } = useProStatus();

  const { nudgeTriggerSourceRef } = useAppStateContext();

  const [inputKey, setInputKey] = useState("");
  const [activating, setActivating] = useState(false);

  const handleActivate = async () => {
    const raw = inputKey.replace(/-/g, "");
    if (raw.length < 25) return;
    setActivating(true);
    const success = await enterLicenseKey(inputKey); // pass with dashes
    setActivating(false);
    if (success) {
      setInputKey("");
    }
  };

  const handleDeactivate = async () => {
    setActivating(true);
    await removeLicenseKey();
    setActivating(false);
  };

  const maskKey = (key) => {
    if (key.length <= 8) return "****";
    if (key.startsWith("SPECTRA-")) {
      return `SPECTRA-****-${key.slice(-4)}`;
    }
    return `${key.slice(0, 4)}-****-${key.slice(-4)}`;
  };

  const handleClose = () => {
    setErrorMsg("");
    onClose();
  };

  const buyButtonText = useBuyProLabel();

  return (
    <Modal isOpen={isOpen} onClose={handleClose} className={styles.proCard}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(168, 85, 247, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <HardDrive size={36} color="var(--accent-purple)" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>{t("upgrade_to_pro")}</h2>
      </div>
      
      <div className={styles.body} style={{ textAlign: "left", padding: "0 10px" }}>
        <p style={{ fontSize: "0.95rem", lineHeight: "1.5", textAlign: "center", marginBottom: "16px" }}>
          {nudgeTriggerSourceRef?.current === "free_sandbox_home_bypass"
            ? t("upgrade_desc_sandbox_bypass")
            : t("upgrade_desc")}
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

        {errorMsg && (
          <div style={{ color: "#ef4444", fontSize: "0.85rem", textAlign: "center", marginBottom: "12px" }}>
            {errorMsg}
          </div>
        )}
      </div>

      <div className={styles.actionRow} style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
        {isSandboxed ? (
          <>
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
              onClick={purchasePro}
            >
              {buyButtonText}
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
              onClick={restorePurchases}
            >
              {isRestoring ? t("restoring") : t("restore_purchases")}
            </button>
          </>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%" }}>
            {isPro && licenseKey ? (
              <div style={{ textAlign: "center", padding: "8px", background: "rgba(34, 197, 94, 0.1)", borderRadius: "8px", border: "1px solid rgba(34, 197, 94, 0.2)" }}>
                <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)", display: "block" }}>
                  {t("license_activated")}
                </span>
                <strong style={{ fontSize: "0.9rem", color: "#22c55e", display: "block", marginTop: "4px" }}>
                  {maskKey(licenseKey)}
                </strong>
                <button
                  className={styles.cancelBtn}
                  style={{
                    marginTop: "8px",
                    width: "auto",
                    padding: "4px 12px",
                    fontSize: "0.8rem",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    background: "rgba(239, 68, 68, 0.05)",
                    color: "#ef4444",
                    borderRadius: "6px",
                    cursor: activating ? "not-allowed" : "pointer"
                  }}
                  disabled={activating}
                  onClick={handleDeactivate}
                >
                  {t("deactivate_license")}
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", gap: "8px", width: "100%" }}>
                  <LicenseKeyInput
                    value={inputKey}
                    onChange={setInputKey}
                    disabled={activating}
                  />
                  <button
                    className={styles.confirmBtn}
                    onClick={handleActivate}
                    disabled={activating || inputKey.replace(/-/g, "").length < 25}
                    style={{
                      padding: "10px 16px",
                      background: "var(--accent-purple)",
                      borderRadius: "8px",
                      cursor: (activating || inputKey.replace(/-/g, "").length < 25) ? "not-allowed" : "pointer",
                      opacity: (activating || inputKey.replace(/-/g, "").length < 25) ? 0.6 : 1
                    }}
                  >
                    {activating ? "…" : t("activate_license")}
                  </button>
                </div>
                
                <button
                  className={styles.confirmBtn}
                  style={{
                    background: "linear-gradient(135deg, var(--accent-indigo), var(--accent-purple))",
                    width: "100%",
                    padding: "12px",
                    fontSize: "1rem",
                    cursor: "pointer"
                  }}
                  onClick={purchasePro}
                >
                  {t("buy_license")}
                </button>
              </>
            )}
          </div>
        )}

        <button 
          className={styles.cancelBtn} 
          style={{ 
            width: "100%", 
            border: "none", 
            background: "transparent",
            opacity: isRestoring || activating ? 0.5 : 1,
            cursor: isRestoring || activating ? "not-allowed" : "pointer"
          }} 
          disabled={isRestoring || activating}
          onClick={handleClose}
        >
          {t("cancel")}
        </button>
      </div>
    </Modal>
  );
}
