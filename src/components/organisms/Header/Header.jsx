import React from "react";
import { t, getSupportedLanguages } from "../../../i18n";
import { formatBytes } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import styles from "./Header.module.css";

export default function Header() {
  const { scanState, scanResult, activeLanguage, handle } = useAppStateContext();

  const getLanguageName = (code) => {
    try {
      const displayNames = new Intl.DisplayNames([code], { type: "language" });
      const name = displayNames.of(code);
      return name.charAt(0).toUpperCase() + name.slice(1);
    } catch {
      return code.toUpperCase();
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

      <div className={styles.rightSection}>
        {scanState === "results" && scanResult && (
          <div className={styles.scanSummary}>
            <span>{t("scanned_folder")}</span>
            <span className={styles.path} title={scanResult.path}>{scanResult.path}</span>
            <span>{t("total_size")}:</span>
            <strong>{formatBytes(scanResult.size)}</strong>
          </div>
        )}

        <div className={styles.languagePicker}>
          <select
            value={activeLanguage}
            onChange={(e) => handle.changeLanguage(e.target.value)}
            className={styles.languageSelect}
            aria-label="Select Language"
          >
            {getSupportedLanguages().map((lang) => (
              <option key={lang} value={lang}>
                {getLanguageName(lang)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
