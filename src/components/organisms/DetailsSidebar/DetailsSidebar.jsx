import React from "react";
import { Folder, File, Trash2, HardDrive, Info } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes, formatDate, deduplicateCheckedItems, invoke } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import DistributionChart from "../../molecules/DistributionChart/DistributionChart";
import Tooltip from "../../atoms/Tooltip/Tooltip";
import styles from "./DetailsSidebar.module.css";


function isPathUndeletable(path, isSandboxed) {
  if (!isSandboxed || !path) return false;
  const lower = path.toLowerCase();
  return lower.startsWith("/system") ||
         lower.startsWith("/library") ||
         lower.startsWith("/usr") ||
         lower.startsWith("/opt/homebrew") ||
         lower.startsWith("/bin") ||
         lower.startsWith("/sbin");
}

export default function DetailsSidebar({ checkedItems, scanResult, onTriggerTrash, hideDeleteBtn }) {
  const { isSandboxed } = useAppStateContext();

  if (!checkedItems || checkedItems.length === 0) return null;

  const handle = {
    triggerTrash: () => {
      if (onTriggerTrash) onTriggerTrash(checkedItems);
    },
    revealInFinder: (path) => {
      invoke("quicklook_item", { paths: [path] }).catch((err) => {
        console.error("Failed to reveal item in Finder:", err);
      });
    }
  };

  const isMultiSelect = checkedItems.length > 1;
  const topLevelItems = deduplicateCheckedItems(checkedItems);
  const totalSize = isMultiSelect 
    ? topLevelItems.reduce((acc, item) => acc + item.size, 0)
    : checkedItems[0].size;

  const isOverhead = !isMultiSelect && checkedItems[0].path === "/[System Overhead]";

  const hasUndeletable = checkedItems.some(item => isPathUndeletable(item.path, isSandboxed));
  const isSingleUndeletable = !isMultiSelect && isPathUndeletable(checkedItems[0].path, isSandboxed);

  const thisItem = !isMultiSelect && checkedItems[0]
    ? (checkedItems[0].is_dir ? t("this_folder_tooltip") : t("this_file_tooltip"))
    : "";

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
          {isSingleUndeletable ? (
            <Tooltip
              content={
                <div className={styles.tooltipContentWithIcon}>
                  <Info size={14} aria-hidden="true" />
                  <span>{t("tooltip_undeletable_single", { thisItem })}</span>
                </div>
              }
            >
              <button
                className={styles.trashBtn}
                onClick={() => handle.revealInFinder(checkedItems[0].path)}
              >
                <Trash2 size={16} aria-hidden="true" />
                {t("reveal_in_finder_to_delete")}
              </button>
            </Tooltip>
          ) : (
            <Tooltip
              content={
                hasUndeletable ? (
                  <div className={styles.tooltipContentWithIcon}>
                    <Info size={14} aria-hidden="true" />
                    <span>{t("tooltip_undeletable_multiple")}</span>
                  </div>
                ) : null
              }
            >
              <button
                className={styles.trashBtn}
                onClick={handle.triggerTrash}
                disabled={hasUndeletable}
              >
                <Trash2 size={16} aria-hidden="true" />
                {isMultiSelect 
                  ? t("move_items_to_trash", { count: checkedItems.length }) 
                  : t("move_to_trash")}
              </button>
            </Tooltip>
          )}
        </div>
      )}
    </div>
  );
}
