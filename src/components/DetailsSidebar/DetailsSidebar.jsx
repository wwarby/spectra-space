import React from "react";
import { Folder, File, Trash2, HardDrive } from "lucide-react";
import { t } from "../../i18n";
import { formatBytes, deduplicateCheckedItems } from "../../utils";
import DistributionChart from "../DistributionChart/DistributionChart";
import styles from "./DetailsSidebar.module.css";

const formatDate = (timestamp) => {
  if (!timestamp) return null;
  try {
    return new Date(timestamp).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return null;
  }
};

export default function DetailsSidebar({ checkedItems, scanResult, onTriggerTrash, hideDeleteBtn }) {
  if (!checkedItems || checkedItems.length === 0) return null;

  const handle = {
    triggerTrash: () => {
      if (onTriggerTrash) onTriggerTrash(checkedItems);
    }
  };

  const isMultiSelect = checkedItems.length > 1;
  const topLevelItems = deduplicateCheckedItems(checkedItems);
  const totalSize = isMultiSelect 
    ? topLevelItems.reduce((acc, item) => acc + item.size, 0)
    : checkedItems[0].size;

  const isOverhead = !isMultiSelect && checkedItems[0].path === "/[System Overhead]";

  return (
    <div className={styles.detailsSidebar}>
      <div className={styles.sidebarTitle}>
        {isMultiSelect ? t("selected_items") : t("item_details")}
      </div>

      {isOverhead ? (
        /* System Overhead Special Details */
        <div>
          <div className={styles.itemDetailCardCompact}>
            <div className={styles.itemDetailLeft}>
              <HardDrive size={24} color="var(--accent-cyan)" aria-hidden="true" />
            </div>
            <div className={styles.itemDetailRight}>
              <div className={styles.itemDetailName} title={t("unscanned_space")}>
                {t("unscanned_space")}
              </div>
              <div className={styles.itemDetailMeta}>
                <span>{t("system_reserve")}</span>
                <span className={styles.bullet}>•</span>
                <span className={styles.itemDetailSizeVal}>{formatBytes(totalSize)}</span>
              </div>
            </div>
          </div>
          <div className={styles.itemDetailPath} style={{ fontStyle: "italic", color: "var(--text-muted)" }}>
            {t("system_reserved_area")}
          </div>
          <div className={styles.overheadExplanationCard}>
            <p>
              {t("system_overhead_desc1")}
            </p>
            <p style={{ marginTop: "8px" }}>
              {t("system_overhead_desc2")}
            </p>
          </div>
        </div>
      ) : isMultiSelect ? (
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
              <div className={styles.itemDetailName} title={checkedItems[0].path.endsWith("/[Other]") ? t("other") : checkedItems[0].name}>
                {checkedItems[0].path.endsWith("/[Other]") ? t("other") : checkedItems[0].name}
              </div>
              <div className={styles.itemDetailMeta}>
                <span>{checkedItems[0].is_dir ? t("folder") : t("file")}</span>
                <span className={styles.bullet}>•</span>
                <span className={styles.itemDetailSizeVal}>{formatBytes(totalSize)}</span>
              </div>
              {checkedItems[0].is_dir && (checkedItems[0].dir_count > 0 || checkedItems[0].file_count > 0) && (
                <div className={styles.itemDetailCounts}>
                  {checkedItems[0].dir_count > 0 && (
                    <span>
                      {checkedItems[0].dir_count === 1 
                        ? t("folder_count") 
                        : t("folders_count", { count: checkedItems[0].dir_count.toLocaleString() })}
                    </span>
                  )}
                  {checkedItems[0].dir_count > 0 && checkedItems[0].file_count > 0 && (
                    <span className={styles.bullet}>•</span>
                  )}
                  {checkedItems[0].file_count > 0 && (
                    <span>
                      {checkedItems[0].file_count === 1 
                        ? t("file_count_single") 
                        : t("files_count", { count: checkedItems[0].file_count.toLocaleString() })}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          {(!!checkedItems[0].created || !!checkedItems[0].modified) && (
            <div className={styles.itemDetailDates}>
              {!!checkedItems[0].created && (
                <div className={styles.itemDetailDateRow}>
                  <span className={styles.dateLabel}>{t("created")}</span>
                  <span className={styles.dateVal}>{formatDate(checkedItems[0].created)}</span>
                </div>
              )}
              {!!checkedItems[0].modified && (
                <div className={styles.itemDetailDateRow}>
                  <span className={styles.dateLabel}>{t("modified")}</span>
                  <span className={styles.dateVal}>{formatDate(checkedItems[0].modified)}</span>
                </div>
              )}
            </div>
          )}
          <div className={styles.itemDetailPath} title={checkedItems[0].path}>
            {checkedItems[0].path}
          </div>
        </div>
      )}

      {/* Show breakdown chart for selected items, except for system overhead */}
      {!isOverhead && <DistributionChart selectedItems={topLevelItems} />}

      {/* Delete button (block deleting root scan path or system overhead) */}
      {!hideDeleteBtn && checkedItems.every(x => x.path !== scanResult.path && x.path !== "/[System Overhead]" && !x.path.endsWith("/[Other]")) && (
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
