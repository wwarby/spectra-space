import React from "react";
import { t } from "../../../i18n";
import { formatBytes } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import styles from "./Header.module.css";

/** Logo and scan summary, hidden on the welcome screen. */
export default function Header() {
  const { scanState, scanResult } = useAppStateContext();

  if (scanState === "welcome") return null;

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
        </div>
      )}
    </header>
  );
}
