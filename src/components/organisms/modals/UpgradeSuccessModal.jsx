import React, { useState, useEffect, useCallback } from "react";
import { Copy, Check } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";
import useProStatus from "../../../providers/useProStatus";
import useModal from "../../../providers/useModal";
import { invoke } from "../../../utils";

export default function UpgradeSuccessModal({ isOpen, onClose }) {
  const { isSandboxed, transactionId } = useProStatus();
  const modal = useModal();

  const [claimCode, setClaimCode] = useState("");
  const [claimCodeCopied, setClaimCodeCopied] = useState(false);
  const [claimCodeLoading, setClaimCodeLoading] = useState(false);

  const fetchClaimCode = useCallback(() => {
    if (!transactionId || claimCode) return;
    setClaimCodeLoading(true);
    invoke("get_claim_code", { transactionId })
      .then((code) => setClaimCode(code))
      .catch((err) => console.error("Failed to get claim code:", err))
      .finally(() => setClaimCodeLoading(false));
  }, [transactionId, claimCode]);

  useEffect(() => {
    if (isOpen && isSandboxed && transactionId) {
      fetchClaimCode();
    }
  }, [isOpen, isSandboxed, transactionId, fetchClaimCode]);

  const handleCopyClaimCode = () => {
    if (!claimCode) return;
    navigator.clipboard.writeText(claimCode).then(() => {
      setClaimCodeCopied(true);
      setTimeout(() => setClaimCodeCopied(false), 2000);
    });
  };

  const handleOpenSettings = () => {
    onClose();
    modal.open("settings");
  };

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
        style={{ background: "#22c55e", width: "100%", marginBottom: isSandboxed ? "16px" : "0" }}
        onClick={onClose}
      >
        {t("confirm")}
      </button>

      {isSandboxed && (
        <div style={{
          borderTop: "1px solid rgba(255, 255, 255, 0.08)",
          paddingTop: "14px",
          marginTop: "8px",
          textAlign: "left"
        }}>
          <h4 style={{ fontSize: "0.82rem", fontWeight: "700", color: "var(--text-primary)", marginBottom: "4px" }}>
            {t("migration_hint_title")}
          </h4>
          <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: "1.45", margin: "0 0 10px 0" }}>
            {t("migration_hint_body")}
          </p>

          {transactionId ? (
            <>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "8px" }}>
                <div style={{
                  flex: 1,
                  padding: "9px 12px",
                  background: "rgba(0,0,0,0.25)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "8px",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.88rem",
                  fontWeight: "700",
                  color: "var(--accent-cyan, #22d3ee)",
                  letterSpacing: "1.5px",
                  userSelect: "all",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}>
                  {claimCodeLoading ? "…" : (claimCode || "—")}
                </div>
                <button
                  onClick={handleCopyClaimCode}
                  disabled={!claimCode || claimCodeLoading}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "8px 12px",
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "8px",
                    color: claimCodeCopied ? "#22c55e" : "var(--text-secondary)",
                    fontSize: "0.78rem",
                    fontWeight: "600",
                    cursor: (!claimCode || claimCodeLoading) ? "not-allowed" : "pointer",
                    opacity: (!claimCode || claimCodeLoading) ? 0.5 : 1,
                    flexShrink: 0,
                    transition: "all 0.15s ease"
                  }}
                >
                  {claimCodeCopied
                    ? <><Check size={13} aria-hidden="true" /> {t("settings_copied")}</>
                    : <><Copy size={13} aria-hidden="true" /> {t("settings_copy_code")}</>
                  }
                </button>
              </div>
              <p style={{ fontSize: "0.73rem", color: "var(--text-secondary)", margin: "0 0 8px 0" }}>
                {t("migration_code_instructions")}
              </p>
            </>
          ) : null}

          <button
            onClick={handleOpenSettings}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              color: "var(--accent-purple)",
              fontSize: "0.75rem",
              textDecoration: "underline",
              cursor: "pointer"
            }}
          >
            {t("migration_hint_link")}
          </button>
        </div>
      )}
    </Modal>
  );
}
