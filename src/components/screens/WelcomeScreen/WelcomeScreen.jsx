import React from "react";
import { Home, FolderOpen, HardDrive } from "lucide-react";
import { t } from "../../../i18n";
import logoSquare from "../../../assets/logo_square.jpg";
import styles from "./WelcomeScreen.module.css";

export default function WelcomeScreen({
  isPro,
  errorMsg,
  onScanHome,
  onSelectFolder,
  onScanWholeDisk,
  onShowUpgradeModal,
  scanTriggerSourceRef,
  nudgeTriggerSourceRef,
  onCancel
}) {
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

  return (
    <div className={styles.welcomeScreen}>
      <div className={styles.welcomeCard}>
        <div className={styles.welcomeHeaderLogoRow}>
          <div className={styles.welcomeLogoBox}>
            <img src={logoSquare} className={styles.welcomeLogo} alt="SpectraSpace Logo" />
          </div>
          <h1 className={styles.welcomeTitle}>SpectraSpace</h1>
        </div>
        <p className={styles.welcomeDesc}>
          {t("welcome_tagline")}
        </p>
        
        <div className={styles.selectBtnContainer}>
          {/* Scan Home Directory (Free Option) */}
          <button className={styles.selectBtn} onClick={handle.scanHome}>
            <Home size={18} style={{ color: "var(--accent-cyan)" }} aria-hidden="true" />
            <span>{t("scan_home")}</span>
          </button>
 
          {/* Select Folder (Pro Option) */}
          <button 
            className={`${styles.selectBtn} ${styles.selectBtnMediumDark} ${!isPro ? styles.proLockedBtn : ""}`} 
            onClick={handle.selectFolder}
          >
            <FolderOpen size={18} aria-hidden="true" />
            <span>{t("select_folder")}</span>
            {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
          </button>
          
          {/* Scan Whole Disk (Pro Option) */}
          <button 
            className={`${styles.selectBtn} ${styles.selectBtnWholeDisk} ${!isPro ? styles.proLockedBtn : ""}`} 
            onClick={handle.scanWholeDisk}
          >
            <HardDrive size={18} aria-hidden="true" />
            <span>{t("scan_disk")}</span>
            {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
          </button>
        </div>

        {onCancel && (
          <button className={styles.cancelBtn} onClick={onCancel}>
            {t("cancel")}
          </button>
        )}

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
