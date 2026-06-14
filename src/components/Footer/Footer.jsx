import React from "react";
import { t } from "../../i18n";
import styles from "./Footer.module.css";

// Helper to format bytes
function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export default function Footer({ scanState, diskStats }) {
  if (scanState !== "results" || !diskStats) return null;

  const freePercent = diskStats.total > 0
    ? (diskStats.available / diskStats.total) * 100
    : 0;

  return (
    <footer className={styles.appFooter}>
      <div className={styles.diskFreeIndicator}>
        <span className={styles.diskFreeText}>{t("disk_free")}</span>
        <div 
          className={styles.diskFreeBarTrack}
          role="progressbar"
          aria-valuenow={Math.round(freePercent)}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label={t("disk_free")}
        >
          <div className={styles.diskFreeBarFill} style={{ width: `${freePercent}%` }} />
        </div>
        <span className={styles.diskFreeBytes}>
          {t("disk_free_bytes", {
            free: formatBytes(diskStats.available),
            percent: freePercent.toFixed(0),
            total: formatBytes(diskStats.total)
          })}
        </span>
      </div>
      <div className={styles.version}>
        SpectraSpace v0.1.7
      </div>
    </footer>
  );
}
