import React from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes, formatNumber } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import styles from "./ScanningScreen.module.css";

// Name of the cloud service that syncs a path, or null
export const getCloudProviderName = (path) => {
  if (!path) return null;
  const pathLower = path.toLowerCase();
  
  // File Provider root matches
  const isCloudStorage = pathLower.includes("/library/cloudstorage/");
  
  if (isCloudStorage) {
    if (pathLower.includes("/google")) return "Google Drive";
    if (pathLower.includes("/dropbox")) return "Dropbox";
    if (pathLower.includes("/onedrive")) return "OneDrive";
    if (pathLower.includes("/box")) return "Box";
    return "Cloud Storage";
  }

  // iCloud matches
  if (
    pathLower.includes("/library/mobile documents") ||
    pathLower.includes("/icloud/") ||
    pathLower.endsWith("/icloud")
  ) {
    return "iCloud";
  }

  // Legacy home-directory mount point matches (e.g. /Users/name/Dropbox)
  if (pathLower.includes("/google drive/") || pathLower.endsWith("/google drive") || pathLower.includes("googledrive")) {
    return "Google Drive";
  }
  if (pathLower.includes("/dropbox/") || pathLower.endsWith("/dropbox")) {
    return "Dropbox";
  }
  if (pathLower.includes("/onedrive/") || pathLower.endsWith("/onedrive")) {
    return "OneDrive";
  }
  if (pathLower.includes("/box/") || pathLower.endsWith("/box")) {
    return "Box";
  }
  
  return null;
};

/** Progress of the running scan. */
export default function ScanningScreen() {
  const { progress, scanPath, handle } = useAppStateContext();

  const progressPercent = progress.top_level_total > 0 
    ? (progress.top_level_done / progress.top_level_total) * 100 
    : 0;

  const cloudProvider = getCloudProviderName(scanPath);

  return (
    <div className={styles.scanningScreen}>
      <div className={styles.scanProgressBox}>
        <div className={styles.scanStatus}>
          <RefreshCw size={20} className={`${styles.scanningPulse} ${styles.spinningAnimation}`} aria-hidden="true" />
          {t("scanning_disk")}
        </div>
        
        {scanPath && (
          <div className={styles.scanTarget}>
            <span className={styles.scanTargetLabel}>{t("scanned_folder")}</span>
            <span className={styles.scanTargetPath} title={scanPath}>{scanPath}</span>
          </div>
        )}

        {cloudProvider && (
          <div className={styles.cloudWarning} role="alert">
            <AlertTriangle size={16} className={styles.cloudWarningIcon} aria-hidden="true" />
            <span>
              {t("cloud_storage_warning", { provider: cloudProvider })}
            </span>
          </div>
        )}
        
        {/* Progress bar */}
        <div>
          <div 
            className={styles.progressTrack}
            role="progressbar"
            aria-valuenow={Math.round(progressPercent)}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label={t("scanning_disk")}
          >
            <div 
              className={styles.progressFill} 
              style={{ width: `${progressPercent}%` }} 
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "6px" }}>
            <span>{t("items_processed")}</span>
            <span>{progress.top_level_done} / {progress.top_level_total}</span>
          </div>
        </div>

        <div className={styles.scanStatsGrid}>
          <div className={styles.scanStatCard}>
            <div className={styles.scanStatLabel}>{t("files_found")}</div>
            <div className={styles.scanStatVal}>{formatNumber(progress.files_scanned)}</div>
          </div>
          <div className={styles.scanStatCard}>
            <div className={styles.scanStatLabel}>{t("space_computed")}</div>
            <div className={styles.scanStatVal}>{formatBytes(progress.bytes_scanned)}</div>
          </div>
        </div>

        <button className={styles.cancelBtn} onClick={handle.cancelScan}>
          {t("cancel_scan")}
        </button>
      </div>
    </div>
  );
}
