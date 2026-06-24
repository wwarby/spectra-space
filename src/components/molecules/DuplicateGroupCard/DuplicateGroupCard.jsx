import React, { useState, useRef, useLayoutEffect } from "react";
import { CheckSquare, Square, Info, ExternalLink } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes, formatDate, isPathUndeletable, invoke } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import Tooltip from "../../atoms/Tooltip/Tooltip";
import tooltipStyles from "../../atoms/Tooltip/Tooltip.module.css";
import styles from "../../screens/DuplicateFinderScreen/DuplicateFinderScreen.module.css";

function PathRenderer({ path, isExpanded, onToggleExpandPath }) {
  const containerRef = useRef(null);
  const measureRef = useRef(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useLayoutEffect(() => {
    if (isExpanded) return;

    const checkOverflow = () => {
      const container = containerRef.current;
      const measure = measureRef.current;
      if (!container || !measure) return;

      setIsOverflowing(measure.offsetWidth > container.clientWidth);
    };

    checkOverflow();

    const resizeObserver = new ResizeObserver(checkOverflow);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [path, isExpanded]);

  if (isExpanded) {
    return (
      <span className={`${styles.filePath} ${styles.filePathExpanded}`}>
        {path}
      </span>
    );
  }

  const half = Math.ceil(path.length / 2);
  const leftPart = path.substring(0, half);
  const rightPart = path.substring(half);

  return (
    <div ref={containerRef} style={{ position: "relative", width: "100%", minWidth: 0, overflow: "hidden" }}>
      {/* Hidden helper to measure the full un-truncated width of the path */}
      <span
        ref={measureRef}
        style={{
          position: "absolute",
          visibility: "hidden",
          pointerEvents: "none",
          whiteSpace: "nowrap",
          fontFamily: "var(--font-mono)",
          fontSize: "0.8rem",
          left: 0,
          top: 0
        }}
      >
        {path}
      </span>

      {isOverflowing ? (
        <div className={styles.pathGrid} title={path}>
          <span className={styles.pathLeft}>{leftPart}</span>
          <button
            className={styles.expandLink}
            onClick={(e) => onToggleExpandPath(path, e)}
            title={t("duplicate_click_show_path")}
          >
            ...
          </button>
          <span className={styles.pathRight}>{rightPart}</span>
        </div>
      ) : (
        <span className={styles.filePath} title={path}>
          {path}
        </span>
      )}
    </div>
  );
}

export default function DuplicateGroupCard({
  group,
  selectedPaths,
  onToggleFile,
  onToggleGroup: _onToggleGroup,
  expandedPaths,
  onToggleExpandPath,
  onContextMenu,
  style
}) {
  const { isSandboxed } = useAppStateContext();
  const representative = group.files[0];
  const allChecked = group.files.every(f => selectedPaths.has(f.path) || isPathUndeletable(f.path, isSandboxed));
  const groupWasted = group.size * (group.files.length - 1);

  const handle = {
    groupClick() {
      // Toggle only files in group that are deletable
      const deletableFiles = group.files.filter(f => !isPathUndeletable(f.path, isSandboxed));
      if (deletableFiles.length === 0) return;
      const allDeletableChecked = deletableFiles.every(f => selectedPaths.has(f.path));
      deletableFiles.forEach(f => {
        if (allDeletableChecked && selectedPaths.has(f.path)) {
          onToggleFile(f.path);
        } else if (!allDeletableChecked && !selectedPaths.has(f.path)) {
          onToggleFile(f.path);
        }
      });
    },
    fileClick(path) {
      if (isPathUndeletable(path, isSandboxed)) return;
      onToggleFile(path);
    }
  };



  const fileRows = group.files.map((file, fIdx) => {
    const isSelected = selectedPaths.has(file.path);
    const isOriginal = fIdx === 0 && !isSelected;
    const isExpanded = expandedPaths && expandedPaths.has(file.path);
    const undeletable = isPathUndeletable(file.path, isSandboxed);
    const rowClass = `${styles.fileRow} ${isSelected ? styles.fileRowSelected : ""} ${isOriginal ? styles.originalRow : ""} ${isExpanded ? styles.fileRowExpanded : ""}`;

    return (
      <div
        key={file.path}
        className={rowClass}
        onClick={() => handle.fileClick(file.path)}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onContextMenu && onContextMenu(file, group, e);
        }}
      >
        <div className={`${styles.fileCheckbox} ${undeletable ? styles.disabledCheckbox : ""}`}>
          {isSelected ? (
            <CheckSquare size={16} className={styles.checkboxIconChecked} />
          ) : (
            <Square size={16} className={styles.checkboxIcon} />
          )}
        </div>
        <div className={styles.fileDetails}>
          <PathRenderer
            path={file.path}
            isExpanded={isExpanded}
            onToggleExpandPath={onToggleExpandPath}
          />
        </div>
        <div className={styles.fileMeta}>
          {isOriginal && (
            <span className={styles.originalBadge}>{t("keep_original")}</span>
          )}
          {undeletable && (
            <Tooltip
              content={
                <div className={tooltipStyles.tooltipContentWithIcon}>
                  <Info size={18} aria-hidden="true" />
                  <span>{t("tooltip_undeletable_single", { thisItem: t("this_file_tooltip") })}</span>
                </div>
              }
            >
              <button
                className={styles.revealDeleteBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  invoke("quicklook_item", { paths: [file.path] }).catch(err => {
                    console.error("Failed to reveal item:", err);
                  });
                }}
              >
                <ExternalLink size={12} aria-hidden="true" />
                <span>{t("reveal_in_finder_to_delete")}</span>
              </button>
            </Tooltip>
          )}
          <span className={styles.fileDate}>{formatDate(file.modified * 1000)}</span>
        </div>
      </div>
    );
  });

  return (
    <div className={styles.groupCard} style={style}>
      <div className={styles.groupHeader} onClick={handle.groupClick}>
        <div className={styles.groupHeaderCheckbox}>
          {allChecked ? (
            <CheckSquare size={16} className={styles.checkboxIconChecked} />
          ) : (
            <Square size={16} className={styles.checkboxIcon} />
          )}
        </div>
        <div className={styles.groupMetaInfo}>
          <span className={styles.fileName}>{representative.name}</span>
          <span className={styles.groupStats}>
            {group.files.length} {t("copies")} • {formatBytes(group.size)} {t("each")}
          </span>
        </div>
        <div className={styles.groupSavings}>
          {formatBytes(groupWasted)} {t("wasted")}
        </div>
      </div>
      <div className={styles.filesList}>
        {fileRows}
      </div>
    </div>
  );
}
