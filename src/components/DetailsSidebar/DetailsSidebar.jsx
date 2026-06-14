import React from "react";
import { Folder, File, Trash2 } from "lucide-react";
import { t } from "../../i18n";
import DistributionChart from "../DistributionChart/DistributionChart";
import styles from "./DetailsSidebar.module.css";

// Helper to format bytes
function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export default function DetailsSidebar({ checkedItems, scanResult, onTriggerTrash }) {
  if (!checkedItems || checkedItems.length === 0) return null;

  const handle = {
    triggerTrash: () => {
      if (onTriggerTrash) onTriggerTrash(checkedItems);
    }
  };

  const isMultiSelect = checkedItems.length > 1;
  const totalSize = isMultiSelect 
    ? checkedItems.reduce((acc, item) => acc + item.size, 0)
    : checkedItems[0].size;

  return (
    <div className={styles.detailsSidebar}>
      <div className={styles.sidebarTitle}>
        {isMultiSelect ? t("selected_items") : t("item_details")}
      </div>

      {isMultiSelect ? (
        /* Multi-select Details */
        <div className={styles.itemDetailCardCompact}>
          <div className={styles.itemDetailLeft}>
            <Folder size={24} color="var(--accent-purple)" aria-hidden="true" />
          </div>
          <div className={styles.itemDetailRight}>
            <div className={styles.itemDetailName}>
              {t("items_count", { count: checkedItems.length })}
            </div>
            <div className={styles.itemDetailMeta}>
              <span className={styles.itemDetailSizeVal}>
                {formatBytes(totalSize)}
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Single-select Details */
        <div>
          <div className={styles.itemDetailCardCompact}>
            <div className={styles.itemDetailLeft}>
              {checkedItems[0].is_dir ? (
                <Folder size={24} color="var(--accent-indigo)" aria-hidden="true" />
              ) : (
                <File size={24} color="var(--text-secondary)" aria-hidden="true" />
              )}
            </div>
            <div className={styles.itemDetailRight}>
              <div className={styles.itemDetailName} title={checkedItems[0].name}>
                {checkedItems[0].name}
              </div>
              <div className={styles.itemDetailMeta}>
                <span>{checkedItems[0].is_dir ? t("folder") : t("file")}</span>
                <span className={styles.bullet}>•</span>
                <span className={styles.itemDetailSizeVal}>{formatBytes(totalSize)}</span>
              </div>
            </div>
          </div>
          <div className={styles.itemDetailPath} title={checkedItems[0].path}>
            {checkedItems[0].path}
          </div>
        </div>
      )}

      {/* Show breakdown chart for selected items */}
      <DistributionChart selectedItems={checkedItems} />

      {/* Delete button (block deleting root scan path) */}
      {checkedItems.every(x => x.path !== scanResult.path) && (
        <div className={styles.actionButtons}>
          <button className={styles.trashBtn} onClick={handle.triggerTrash}>
            <Trash2 size={16} aria-hidden="true" />
            {isMultiSelect 
              ? t("move_items_to_trash", { count: checkedItems.length }) 
              : t("move_to_trash")}
          </button>
        </div>
      )}
    </div>
  );
}
