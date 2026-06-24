import React from "react";
import { Home, FolderOpen, HardDrive, Copy, Sparkles, Check, Settings } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import useProStatus from "../../../providers/useProStatus";
import useModal from "../../../providers/useModal";
import logoSquare from "../../../assets/logo_square.jpg";
import styles from "./WelcomeScreen.module.css";


export default function WelcomeScreen() {
  const {
    errorMsg,
    diskStats,
    previousScanState,
    scanResult,
    setScanState,
    scanTriggerSourceRef,
    nudgeTriggerSourceRef,
    isSandboxed,
    handle: ctxHandle
  } = useAppStateContext();
  const { isPro } = useProStatus();
  const modal = useModal();

  const onCancel = (scanResult && previousScanState)
    ? () => setScanState(previousScanState)
    : null;

  const handle = {
    scanHome: () => {
      if (scanTriggerSourceRef) scanTriggerSourceRef.current = "button";
      ctxHandle.scanHome();
    },
    selectFolder: () => {
      if (scanTriggerSourceRef) scanTriggerSourceRef.current = "button";
      ctxHandle.selectDirectory();
    },
    scanWholeDisk: () => {
      if (scanTriggerSourceRef) scanTriggerSourceRef.current = "button";
      ctxHandle.scanWholeDisk();
    },
    cleanupClick: (type) => {
      ctxHandle.selectCleanup(type);
    },
    upgradeNudge: () => {
      if (nudgeTriggerSourceRef) nudgeTriggerSourceRef.current = "banner_nudge";
      modal.open("upgrade");
    },
    upgradeNudgeKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handle.upgradeNudge();
      }
    },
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
          <button
            className={styles.settingsBtn}
            onClick={() => modal.open("settings")}
            title={t("settings")}
            aria-label={t("settings")}
          >
            <Settings size={14} aria-hidden="true" />
            {t("settings")}
          </button>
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
                  <span>{formatBytes(usedDisk)} {t("selected_items").toLowerCase().replace("selected items", "used")}</span>
                  <span>{formatBytes(totalDisk)} {t("total_size").toLowerCase().replace("total size", "total")}</span>
                </>
              ) : (
                <span>{t("loading_storage_info")}</span>
              )}
            </div>
          </div>
        </div>

        {/* Dashboard Grid Options */}
        <div className={styles.dashboardGrid}>
          {isSandboxed ? (
            !isPro ? (
              /* Sandboxed Free: exactly one button to select folder */
              <button className={`${styles.selectBtn} ${styles.selectBtnSingle}`} onClick={handle.scanHome}>
                <FolderOpen size={16} style={{ color: "var(--accent-cyan)" }} aria-hidden="true" />
                <span>{t("select_folder")}</span>
              </button>
            ) : (
              /* Sandboxed Pro: two buttons - Select Folder & Duplicate Finder */
              <>
                <button
                  className={`${styles.selectBtn} ${styles.selectBtnMediumDark}`}
                  onClick={handle.selectFolder}
                >
                  <FolderOpen size={16} aria-hidden="true" />
                  <span>{t("select_folder")}</span>
                </button>
                <button
                  className={`${styles.selectBtn} ${styles.cleanupBtn}`}
                  onClick={() => handle.cleanupClick("duplicate-finder")}
                  title={t("duplicate_finder_desc")}
                >
                  <Copy size={16} style={{ color: "var(--accent-cyan)" }} aria-hidden="true" />
                  <span>{t("duplicate_finder")}</span>
                </button>
              </>
            )
          ) : (
            /* Unsandboxed (Direct) Mode: 2x2 grid */
            <>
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

              {/* Duplicate Finder */}
              <button
                className={`${styles.selectBtn} ${styles.cleanupBtn} ${!isPro ? styles.proLockedBtn : ""}`}
                onClick={() => handle.cleanupClick("duplicate-finder")}
                title={t("duplicate_finder_desc")}
              >
                <Copy size={16} style={{ color: isPro ? "var(--accent-cyan)" : "inherit" }} aria-hidden="true" />
                <span>{t("duplicate_finder")}</span>
                {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
              </button>
            </>
          )}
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
            <div className={styles.nudgeHeader}>
              <Sparkles className={styles.nudgeIcon} size={18} aria-hidden="true" />
              <span className={styles.proUpgradeTitle}>{t("upgrade_to_pro")}</span>
            </div>
            
            <ul className={styles.nudgeBulletPoints}>
              <li>
                <span className={styles.bulletCheck}>
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                </span>
                <span>{t("pro_feature_1")}</span>
              </li>
              <li>
                <span className={styles.bulletCheck}>
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                </span>
                <span>{t("pro_feature_2")}</span>
              </li>
              <li>
                <span className={styles.bulletCheck}>
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                </span>
                <span>{t("pro_feature_3")}</span>
              </li>
              <li>
                <span className={styles.bulletCheck}>
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                </span>
                <span>{t("pro_feature_4")}</span>
              </li>
            </ul>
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
