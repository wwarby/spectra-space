import React, { useState, useEffect, useCallback } from "react";
import { ExternalLink } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";
import useProStatus from "../../../providers/useProStatus";
import useModal from "../../../providers/useModal";
import { invoke, getWebsiteUrl } from "../../../utils";

export default function UpgradeSuccessModal({ isOpen, onClose }) {
  const { isSandboxed, transactionId } = useProStatus();
  const modal = useModal();

  const handleOpenClaimPage = () => {
    if (!transactionId) return;
    invoke("open_url", { url: getWebsiteUrl(`/claim?txn=${transactionId}`) }).catch(console.error);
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
            <button
              onClick={handleOpenClaimPage}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                width: "100%",
                padding: "10px 16px",
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "8px",
                color: "var(--text-primary)",
                fontSize: "0.85rem",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.15s ease",
                marginTop: "10px",
                marginBottom: "12px"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.09)";
                e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.18)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)";
                e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.12)";
              }}
            >
              {t("settings_claim_license_btn")}
              <ExternalLink size={13} aria-hidden="true" />
            </button>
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
