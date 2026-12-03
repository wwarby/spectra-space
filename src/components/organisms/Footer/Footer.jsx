import React from "react";
import { t } from "../../../i18n";
import { formatBytes } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import styles from "./Footer.module.css";

/** Free disk space and app version, shown with scan results. */
export default function Footer() {
  const { scanState, diskStats } = useAppStateContext();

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
        SpectraSpace v{import.meta.env.VITE_APP_VERSION || "0.0.0"}
      </div>
    </footer>
  );
}
