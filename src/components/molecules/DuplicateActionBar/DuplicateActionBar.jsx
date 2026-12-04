import React from "react";
import { Trash2 } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes } from "../../../utils";
import styles from "../../screens/DuplicateFinderScreen/DuplicateFinderScreen.module.css";

/** Totals for the duplicate selection, and the button that moves it to the Trash. */
export default function DuplicateActionBar({
  selectedCount,
  totalSelectedSize,
  totalFilteredSize,
  filteredFilesCount,
  totalMatches,
  onClean
}) {
  return (
    <div className={styles.actionBar}>
      <div className={styles.statsContainer}>
        {totalMatches > 200 && (
          <span className={styles.limitNotice}>
            {t("viewing_top_matches", { limit: 200, total: totalMatches })}
          </span>
        )}
        <div className={styles.actionStatsRow}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>{t("selected_to_remove")}</span>
            <strong className={styles.statValue}>
              {selectedCount === 1
                ? t("file_count_single")
                : t("files_count", { count: selectedCount })}
            </strong>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>{t("reclaimable_space")}</span>
            <strong className={`${styles.statValue} ${styles.reclaimableValue}`}>
              {formatBytes(totalSelectedSize)}
            </strong>
          </div>
          {totalFilteredSize > 0 && (
            <div className={styles.statCard}>
              <span className={styles.statLabel}>
                {filteredFilesCount > 0
                  ? t("smaller_files_filtered", { count: filteredFilesCount })
                  : t("filtered_size")}
              </span>
              <strong className={styles.statValue}>
                {formatBytes(totalFilteredSize)}
              </strong>
            </div>
          )}
        </div>
      </div>
      <button
        className={styles.cleanBtn}
        onClick={onClean}
        disabled={selectedCount === 0}
      >
        <Trash2 size={16} />
        <span>{t("move_selected_to_trash")}</span>
      </button>
    </div>
  );
}
