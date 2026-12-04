import React from "react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";
import logoSquare from "../../../assets/logo_square.jpg";
import { invoke } from "../../../utils";

/** App version and a link to the source. */
export default function AboutModal({ isOpen, onClose }) {
  const handle = {
    githubLinkClick: (e) => {
      e.preventDefault();
      invoke("open_url", { url: "https://github.com/wwarby/spectra-space" });
    }
  };

  return (
    <Modal isOpen={isOpen}>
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
        <p className={styles.disclaimer}>{t("about_disclaimer")}</p>
        
        <div style={{ marginTop: "15px", textAlign: "center" }}>
          <a
            href="#"
            onClick={handle.githubLinkClick}
            style={{ color: "#818cf8", fontSize: "0.8rem", textDecoration: "underline", fontWeight: "600", cursor: "pointer" }}
          >
            GitHub
          </a>
        </div>
      </div>
      <button className={styles.closeBtn} onClick={onClose}>
        {t("close")}
      </button>
    </Modal>
  );
}
