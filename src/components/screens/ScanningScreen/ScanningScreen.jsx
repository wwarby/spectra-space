import React from "react";
import { RefreshCw } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import styles from "./ScanningScreen.module.css";

export default function ScanningScreen() {
  const { progress, scanPath, handle } = useAppStateContext();

  const progressPercent = progress.top_level_total > 0 
    ? (progress.top_level_done / progress.top_level_total) * 100 
    : 0;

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
            <div className={styles.scanStatVal}>{progress.files_scanned.toLocaleString()}</div>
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
