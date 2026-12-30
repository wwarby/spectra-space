import React from "react";
import { Home, FolderOpen, HardDrive, Copy } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import LanguagePicker from "../../molecules/LanguagePicker/LanguagePicker";
import logoSquare from "../../../assets/logo_square.jpg";
import styles from "./WelcomeScreen.module.css";

/** Start screen: disk space and a choice of what to scan. */
export default function WelcomeScreen() {
  const {
    errorMsg,
    diskStats,
    previousScanState,
    scanResult,
    setScanState,
    handle: ctxHandle
  } = useAppStateContext();

  const onCancel = (scanResult && previousScanState)
    ? () => setScanState(previousScanState)
    : null;

  const handle = {
    backdropClick: (e) => {
      if (e.target === e.currentTarget && onCancel) {
        onCancel();
      }
    }
  };

  // Disk space calculations
  const totalDisk = diskStats ? diskStats.total : 0;
  const freeDisk = diskStats ? diskStats.available : 0;
  const usedDisk = totalDisk - freeDisk;
  const percentFree = totalDisk ? Math.round((freeDisk / totalDisk) * 100) : 0;
  const percentUsed = 100 - percentFree;

  return (
    <div className={styles.welcomeScreen} onClick={handle.backdropClick}>
      <LanguagePicker />
      <div className={styles.welcomeCard}>
        {/* Header section with Logo and Title */}
        <div className={styles.welcomeHeaderRow}>
          <div className={styles.welcomeLogoBox}>
            <img src={logoSquare} className={styles.welcomeLogo} alt={t("logo_alt")} />
          </div>
          <div className={styles.welcomeTitleBlock}>
            <h1 className={styles.welcomeTitle}>SpectraSpace</h1>
            <p className={styles.welcomeDesc}>{t("welcome_tagline")}</p>
          </div>
        </div>

        {/* System Diagnostics Panel */}
        <div className={styles.diagnosticsPanel}>
          {/* Disk Space Progress Bar */}
          <div className={styles.diagnosticWidget}>
            <div className={styles.widgetHeader}>
              <span className={styles.widgetTitle}>{t("disk_free")}</span>
              <span className={styles.widgetVal}>
                {diskStats
                  ? t("free_percent", { percent: percentFree })
                  : t("loading")}
              </span>
            </div>
            <div className={styles.diskBarTrack}>
              <div
                className={styles.diskBarFill}
                style={{ width: diskStats ? `${percentUsed}%` : "0%" }}
              />
            </div>
            <div className={styles.diskStatsRow}>
              {diskStats ? (
                <span>{formatBytes(usedDisk)} / {formatBytes(totalDisk)}</span>
              ) : (
                <span>{t("loading_storage_info")}</span>
              )}
            </div>
          </div>
        </div>

        {/* Dashboard Grid Options */}
        <div className={styles.dashboardGrid}>
          <button className={styles.selectBtn} onClick={ctxHandle.scanHome}>
            <Home size={16} style={{ color: "var(--accent-cyan)" }} aria-hidden="true" />
            <span>{t("scan_home")}</span>
          </button>

          <button
            className={`${styles.selectBtn} ${styles.selectBtnMediumDark}`}
            onClick={ctxHandle.selectDirectory}
          >
            <FolderOpen size={16} aria-hidden="true" />
            <span>{t("select_folder")}</span>
          </button>

          <button
            className={`${styles.selectBtn} ${styles.selectBtnWholeDisk}`}
            onClick={ctxHandle.scanWholeDisk}
          >
            <HardDrive size={16} aria-hidden="true" />
            <span>{t("scan_disk")}</span>
          </button>

          <button
            className={`${styles.selectBtn} ${styles.cleanupBtn}`}
            onClick={() => ctxHandle.selectCleanup("duplicate-finder")}
            title={t("duplicate_finder_desc")}
          >
            <Copy size={16} style={{ color: "var(--accent-cyan)" }} aria-hidden="true" />
            <span>{t("duplicate_finder")}</span>
          </button>
        </div>

        {errorMsg && (
          <div className={styles.errorMessage}>
            {errorMsg}
          </div>
        )}
      </div>
    </div>
  );
}
