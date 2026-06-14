import React from "react";
import { Folder, File, Trash2, HardDrive } from "lucide-react";
import { t } from "../../i18n";
import { formatBytes } from "../../utils";
import DistributionChart from "../DistributionChart/DistributionChart";
import styles from "./DetailsSidebar.module.css";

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
              <div className={styles.itemDetailName} title={checkedItems[0].name}>
                {checkedItems[0].name}
              </div>
              <div className={styles.itemDetailMeta}>
                <span>System Reserve</span>
                <span className={styles.bullet}>•</span>
                <span className={styles.itemDetailSizeVal}>{formatBytes(totalSize)}</span>
              </div>
            </div>
          </div>
          <div className={styles.itemDetailPath} style={{ fontStyle: "italic", color: "var(--text-muted)" }}>
            System Reserved Area
          </div>
          <div className={styles.overheadExplanationCard}>
            <p>
              This represents storage space used by the macOS operating system and other APFS volumes sharing the same container.
            </p>
            <p style={{ marginTop: "8px" }}>
              It includes swap space, preboot/recovery partitions, local snapshots, and files protected by macOS System Integrity Protection (SIP) or sandbox restrictions.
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

      {/* Show breakdown chart for selected items, except for system overhead */}
      {!isOverhead && <DistributionChart selectedItems={checkedItems} />}

      {/* Delete button (block deleting root scan path or system overhead) */}
      {checkedItems.every(x => x.path !== scanResult.path && x.path !== "/[System Overhead]") && (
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
