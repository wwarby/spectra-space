import React from "react";
import { Home, FolderOpen, HardDrive, Copy } from "lucide-react";
import { t } from "../../../i18n";
import logoSquare from "../../../assets/logo_square.jpg";
import styles from "./WelcomeScreen.module.css";


export default function WelcomeScreen({
  isPro,
  errorMsg,
  diskStats,
  onScanHome,
  onSelectFolder,
  onScanWholeDisk,
  onShowUpgradeModal,
  onSelectCleanup,
  scanTriggerSourceRef,
  nudgeTriggerSourceRef,
  onCancel
}) {
  const handleCleanupClick = (type) => {
    onSelectCleanup(type);
  };

  const handle = {
    scanHome: () => {
      if (scanTriggerSourceRef) scanTriggerSourceRef.current = "button";
      onScanHome();
    },
    selectFolder: () => {
      if (scanTriggerSourceRef) scanTriggerSourceRef.current = "button";
      onSelectFolder();
    },
    scanWholeDisk: () => {
      if (scanTriggerSourceRef) scanTriggerSourceRef.current = "button";
      onScanWholeDisk();
    },
    upgradeNudge: () => {
      if (nudgeTriggerSourceRef) nudgeTriggerSourceRef.current = "banner_nudge";
      onShowUpgradeModal(true);
    },
    upgradeNudgeKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handle.upgradeNudge();
      }
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  // Disk space calculations
  const totalDisk = diskStats ? diskStats.total : 0;
  const freeDisk = diskStats ? diskStats.available : 0;
  const usedDisk = totalDisk - freeDisk;
  const percentFree = totalDisk ? Math.round((freeDisk / totalDisk) * 100) : 0;
  const percentUsed = 100 - percentFree;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && onCancel) {
      onCancel();
    }
  };

  return (
    <div className={styles.welcomeScreen} onClick={handleBackdropClick}>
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
                  ? `${percentFree}% ${t("free").toLowerCase()}`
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
                <>
                  <span>{formatSize(usedDisk)} {t("selected_items").toLowerCase().replace("selected items", "used")}</span>
                  <span>{formatSize(totalDisk)} {t("total_size").toLowerCase().replace("total size", "total")}</span>
                </>
              ) : (
                <span>{t("loading_storage_info")}</span>
              )}
            </div>
          </div>
        </div>

        {/* Dashboard Grid Options */}
        <div className={styles.dashboardGrid}>
          {/* Panel 1: Scan Locations */}
          <div className={styles.gridColumn}>
            <h2 className={styles.gridSectionTitle}>{t("scan_locations")}</h2>
            <div className={styles.btnList}>
              {/* Scan Home Directory (Free Option) */}
              <button className={styles.selectBtn} onClick={handle.scanHome}>
                <Home size={16} style={{ color: "var(--accent-cyan)" }} aria-hidden="true" />
                <span>{t("scan_home")}</span>
              </button>

              {/* Select Folder (Pro Option) */}
              <button
                className={`${styles.selectBtn} ${styles.selectBtnMediumDark} ${!isPro ? styles.proLockedBtn : ""}`}
                onClick={handle.selectFolder}
              >
                <FolderOpen size={16} aria-hidden="true" />
                <span>{t("select_folder")}</span>
                {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
              </button>

              {/* Scan Whole Disk (Pro Option) */}
              <button
                className={`${styles.selectBtn} ${styles.selectBtnWholeDisk} ${!isPro ? styles.proLockedBtn : ""}`}
                onClick={handle.scanWholeDisk}
              >
                <HardDrive size={16} aria-hidden="true" />
                <span>{t("scan_disk")}</span>
                {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
              </button>
            </div>
          </div>

          {/* Panel 2: Quick Cleanups */}
          <div className={styles.gridColumn}>
            <h2 className={styles.gridSectionTitle}>{t("tools")}</h2>
            <div className={styles.btnList}>
              {/* Duplicate Finder */}
              <button
                className={`${styles.selectBtn} ${styles.cleanupBtn} ${!isPro ? styles.proLockedBtn : ""}`}
                onClick={() => handleCleanupClick("duplicate-finder")}
                title={t("duplicate_finder_desc")}
              >
                <Copy size={16} style={{ color: isPro ? "var(--accent-cyan)" : "inherit" }} aria-hidden="true" />
                <span>{t("duplicate_finder")}</span>
                {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
              </button>
            </div>
          </div>
        </div>



        {/* Freemium Upgrade Nudge Banner */}
        {!isPro && (
          <div
            className={styles.proUpgradeNudgeBanner}
            onClick={handle.upgradeNudge}
            role="button"
            tabIndex={0}
            onKeyDown={handle.upgradeNudgeKeyDown}
          >
            <div className={styles.proUpgradeTitle}>{t("upgrade_to_pro")}</div>
            <div className={styles.proUpgradeDesc}>{t("upgrade_desc")}</div>
          </div>
        )}

        {errorMsg && (
          <div className={styles.errorMessage}>
            {errorMsg}
          </div>
        )}
      </div>
    </div>
  );
}
