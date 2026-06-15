import React, { useState, useEffect } from "react";
import { Home, FolderOpen, HardDrive, Trash2, Copy, RefreshCw } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { t } from "../../../i18n";
import logoSquare from "../../../assets/logo_square.jpg";
import styles from "./WelcomeScreen.module.css";
import Modal from "../../Modal/Modal";
import modalStyles from "../../Modal/Modal.module.css";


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
  const [trashSize, setTrashSize] = useState(0);
  const [emptyingTrash, setEmptyingTrash] = useState(false);
  const [trashError, setTrashError] = useState(null);
  const [showConfirmEmptyModal, setShowConfirmEmptyModal] = useState(false);
  const [localError, setLocalError] = useState("");

  const fetchTrashSize = async () => {
    try {
      const size = await invoke("get_trash_size");
      setTrashSize(size || 0);
      setTrashError(null);
    } catch (err) {
      console.error("Failed to get trash size:", err);
      const errMsg = err.toString().toLowerCase();
      if (errMsg.includes("permission") || errMsg.includes("denied")) {
        setTrashError("permission");
      } else {
        setTrashError("error");
      }
    }
  };

  useEffect(() => {
    // Only fetch and poll if the user has already granted permission.
    // This prevents triggering the OS Files & Folders permission prompt on startup.
    if (localStorage.getItem("spectra-space-trash-permission-granted") === "true") {
      fetchTrashSize();
      const interval = setInterval(fetchTrashSize, 5000);
      return () => clearInterval(interval);
    } else {
      setTrashError("permission");
    }
  }, []);

  const handleCleanupClick = (type) => {
    onSelectCleanup(type);
  };

  const handleEmptyTrash = (e) => {
    e.stopPropagation();
    setLocalError("");
    setShowConfirmEmptyModal(true);
  };

  const executeEmptyTrash = async () => {
    setShowConfirmEmptyModal(false);
    setEmptyingTrash(true);
    setLocalError("");
    try {
      await invoke("empty_trash");
      setTrashSize(0);
    } catch (err) {
      console.error("Failed to empty trash:", err);
      setLocalError("Failed to empty trash: " + err.toString());
    } finally {
      setEmptyingTrash(false);
    }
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
            <img src={logoSquare} className={styles.welcomeLogo} alt="SpectraSpace Logo" />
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

          {/* Trash Manager Widget */}
          {trashError !== "permission" && (
            <div className={styles.diagnosticWidget}>
              <div className={styles.widgetHeader}>
                <span className={styles.widgetTitle}>{t("trash")}</span>
                <span className={`${styles.widgetVal} ${trashError === "permission" ? styles.errorText : ""}`}>
                  {trashError === "permission"
                    ? t("trash_permission_required")
                    : trashSize > 0
                    ? formatSize(trashSize)
                    : t("trash_empty")}
                </span>
              </div>
              <button
                className={styles.emptyTrashBtn}
                onClick={handleEmptyTrash}
                disabled={trashSize === 0 || emptyingTrash || trashError === "permission"}
                title={t("empty_trash")}
              >
                {emptyingTrash ? (
                  <RefreshCw size={14} className={styles.spinner} />
                ) : (
                  <Trash2 size={14} />
                )}
                <span>{t("empty_trash")}</span>
              </button>
            </div>
          )}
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
            <h2 className={styles.gridSectionTitle}>{t("cleanup_tools")}</h2>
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

        {(errorMsg || localError) && (
          <div className={styles.errorMessage}>
            {localError || errorMsg}
          </div>
        )}

        <Modal isOpen={showConfirmEmptyModal} onClose={() => setShowConfirmEmptyModal(false)}>
          <div className={modalStyles.header}>
            <div className={modalStyles.logoBox} style={{ background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Trash2 size={36} color="#ef4444" aria-hidden="true" />
            </div>
            <h2 className={modalStyles.title}>{t("empty_trash")}</h2>
          </div>
          <div className={modalStyles.body}>
            <p>{t("empty_trash_confirm")}</p>
          </div>
          <div className={modalStyles.actionRow}>
            <button className={modalStyles.cancelBtn} onClick={() => setShowConfirmEmptyModal(false)}>
              {t("cancel")}
            </button>
            <button className={modalStyles.confirmBtn} onClick={executeEmptyTrash}>
              {t("confirm")}
            </button>
          </div>
        </Modal>
      </div>
    </div>
  );
}
