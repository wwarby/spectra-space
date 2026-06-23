import React from "react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";
import logoSquare from "../../../assets/logo_square.jpg";
import { invoke, getWebsiteUrl } from "../../../utils";

export default function AboutModal({ isOpen, onClose }) {
  const handle = {
    privacyLinkClick: (e) => {
      e.preventDefault();
      invoke("open_url", { url: "https://wwarby.github.io/spectra-space/privacy.html" });
    },
    websiteLinkClick: (e) => {
      e.preventDefault();
      invoke("open_url", { url: getWebsiteUrl() });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox}>
          <img src={logoSquare} className={styles.logo} alt={t("logo_alt")} />
        </div>
        <h2 className={styles.title}>{t("about_title")}</h2>
      </div>
      <div className={styles.body}>
        <span className={styles.version}>{t("about_version")} {import.meta.env.VITE_APP_VERSION || "0.0.0"}</span>
        <p>{t("about_description")}</p>
        <span className={styles.credits}>{t("about_credits")}</span>
        
        <div style={{ marginTop: "15px", borderTop: "1px solid rgba(255, 255, 255, 0.08)", paddingTop: "12px", textAlign: "left" }}>
          <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", lineHeight: "1.4", marginBottom: "8px" }}>
            {t("about_telemetry_desc")}
          </p>
          <div style={{ textAlign: "center", marginTop: "10px", display: "flex", justifyContent: "center", gap: "15px", alignItems: "center" }}>
            <a 
              href="#" 
              onClick={handle.websiteLinkClick}
              style={{ color: "#818cf8", fontSize: "0.8rem", textDecoration: "underline", fontWeight: "600", cursor: "pointer" }}
            >
              {t("about_website_link")}
            </a>
            <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>•</span>
            <a 
              href="#" 
              onClick={handle.privacyLinkClick}
              style={{ color: "#818cf8", fontSize: "0.8rem", textDecoration: "underline", fontWeight: "600", cursor: "pointer" }}
            >
              {t("about_privacy_link")}
            </a>
          </div>
        </div>
      </div>
      <button className={styles.closeBtn} onClick={onClose}>
        {t("close")}
      </button>
    </Modal>
  );
}
