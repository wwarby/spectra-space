import React from "react";
import { ArrowLeft } from "lucide-react";
import { t } from "../../i18n";
import { formatBytes } from "../../utils";
import styles from "./Header.module.css";

export default function Header({ scanState, scanResult, onReset }) {
  if (scanState === "welcome") return null;

  const handle = {
    reset: () => {
      if (onReset) onReset();
    }
  };

  return (
    <header className={styles.appHeader}>
      <div className={styles.logoSection}>
        <div className={styles.appLogo} aria-hidden="true">
          <div className={`${styles.ring} ${styles.ringOuter}`} />
          <div className={`${styles.ring} ${styles.ringInner}`} />
        </div>
        <span className={styles.logoText}>SpectraSpace</span>
      </div>

      {scanState === "results" && scanResult && (
        <div className={styles.scanSummary}>
          <span>{t("scanned_folder")}</span>
          <span className={styles.path} title={scanResult.path}>{scanResult.path}</span>
          <span>{t("total_size")}:</span>
          <strong>{formatBytes(scanResult.size)}</strong>
          <button className={styles.backBtn} onClick={handle.reset}>
            <ArrowLeft size={14} aria-hidden="true" /> {t("back")}
          </button>
        </div>
      )}
    </header>
  );
}
