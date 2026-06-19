import React, { useEffect, useState, useRef } from "react";
import { FolderOpen, ExternalLink, Eye, Copy, Trash2, Info } from "lucide-react";
import { t } from "../../../i18n";
import useAppStateContext from "../../../providers/useAppStateContext";
import { isPathUndeletable } from "../../../utils";
import styles from "./ContextMenu.module.css";
import tooltipStyles from "../../atoms/Tooltip/Tooltip.module.css";

function ContextMenuItem({
  icon: Icon,
  label,
  disabled,
  onClick,
  className = "",
  tooltipContent
}) {
  const [tooltipDir, setTooltipDir] = useState("right");
  const itemRef = useRef(null);

  const handleMouseEnter = () => {
    if (itemRef.current) {
      const rect = itemRef.current.getBoundingClientRect();
      const spaceOnRight = window.innerWidth - rect.right;
      if (spaceOnRight < 260) {
        setTooltipDir("left");
      } else {
        setTooltipDir("right");
      }
    }
  };

  return (
    <div
      ref={itemRef}
      className={`${styles.contextMenuItem} ${className} ${disabled ? styles.disabledMenuItem : ""}`}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={handleMouseEnter}
    >
      {Icon && <Icon size={14} className={styles.menuItemIcon} aria-hidden="true" />}
      <span>{label}</span>
      {tooltipContent && (
        <div 
          className={`${styles.menuItemTooltip} ${tooltipDir === "left" ? styles.tooltipLeft : styles.tooltipRight}`}
          role="tooltip"
        >
          {tooltipContent}
        </div>
      )}
    </div>
  );
}

export default function ContextMenu({
  x,
  y,
  item,
  onClose,
  onOpen,
  onReveal,
  onQuickView,
  onCopyPath,
  onTrash,
  disabledOptions = {},
  checkedItems: propCheckedItems
}) {
  const { isSandboxed, checkedItems: contextCheckedItems } = useAppStateContext();
  const checkedItems = propCheckedItems && propCheckedItems.length > 0 ? propCheckedItems : (contextCheckedItems || []);

  // Handle document click or right click elsewhere to close context menu
  useEffect(() => {
    const handleDocumentClick = () => {
      onClose();
    };
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [onClose]);

  if (!item) return null;

  // Clamping logic to keep the menu inside the viewport boundaries
  const menuWidth = 190;
  const menuHeight = 175;
  const padding = 12;
  let clampedX = x;
  let clampedY = y;

  if (clampedX + menuWidth > window.innerWidth - padding) {
    clampedX = window.innerWidth - menuWidth - padding;
  }
  if (clampedY + menuHeight > window.innerHeight - padding) {
    clampedY = window.innerHeight - menuHeight - padding;
  }
  clampedX = Math.max(padding, clampedX);
  clampedY = Math.max(padding, clampedY);

  const activeSelection = checkedItems && checkedItems.length > 0 ? checkedItems : [item];
  const isMulti = activeSelection.length > 1;
  const hasUndeletable = activeSelection.some(x => isPathUndeletable(x.path, isSandboxed));
  const isSingleUndeletable = !isMulti && isPathUndeletable(item.path, isSandboxed);

  const thisItem = item.is_dir ? t("this_folder_tooltip") : t("this_file_tooltip");

  // Determine delete label, icon, and disabled state
  let deleteLabel = t("move_to_trash");
  let deleteIcon = Trash2;
  let isDeleteDisabled = disabledOptions.trash || hasUndeletable;
  let deleteAction = () => { onTrash(item); onClose(); };
  let deleteTooltip = null;

  if (isSingleUndeletable) {
    deleteLabel = t("reveal_in_finder_to_delete");
    isDeleteDisabled = false;
    deleteAction = () => { onReveal(item); onClose(); };
    deleteTooltip = (
      <div className={tooltipStyles.tooltipContentWithIcon}>
        <Info size={18} aria-hidden="true" />
        <span>{t("tooltip_undeletable_single", { thisItem })}</span>
      </div>
    );
  } else if (isMulti && hasUndeletable) {
    deleteLabel = t("move_items_to_trash", { count: activeSelection.length });
    deleteTooltip = (
      <div className={tooltipStyles.tooltipContentWithIcon}>
        <Info size={18} aria-hidden="true" />
        <span>{t("tooltip_undeletable_multiple")}</span>
      </div>
    );
  } else if (isMulti) {
    deleteLabel = t("move_items_to_trash", { count: activeSelection.length });
  }

  return (
    <div
      className={styles.customContextMenu}
      style={{ top: clampedY, left: clampedX }}
      onClick={(e) => e.stopPropagation()}
    >
      <ContextMenuItem
        icon={FolderOpen}
        label={t("open")}
        disabled={disabledOptions.open}
        onClick={() => { onOpen(item); onClose(); }}
      />
      <ContextMenuItem
        icon={ExternalLink}
        label={t("reveal_in_finder")}
        disabled={disabledOptions.reveal}
        onClick={() => { onReveal(item); onClose(); }}
      />
      <ContextMenuItem
        icon={Eye}
        label={t("quick_view")}
        disabled={disabledOptions.quickView}
        onClick={() => { onQuickView(item); onClose(); }}
      />
      <ContextMenuItem
        icon={Copy}
        label={t("copy_full_path")}
        disabled={disabledOptions.copyPath}
        onClick={() => { onCopyPath(item); onClose(); }}
      />
      <div className={styles.contextMenuDivider} />
      <ContextMenuItem
        icon={deleteIcon}
        label={deleteLabel}
        disabled={isDeleteDisabled}
        onClick={deleteAction}
        className={styles.deleteOption}
        tooltipContent={deleteTooltip}
      />
    </div>
  );
}
