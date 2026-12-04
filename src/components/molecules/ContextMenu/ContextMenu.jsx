import React, { useEffect } from "react";
import { FolderOpen, ExternalLink, Eye, Copy, Trash2 } from "lucide-react";
import { t } from "../../../i18n";
import useAppStateContext from "../../../providers/useAppStateContext";
import styles from "./ContextMenu.module.css";

function ContextMenuItem({
  icon: Icon,
  label,
  disabled,
  onClick,
  className = ""
}) {
  return (
    <div
      className={`${styles.contextMenuItem} ${className} ${disabled ? styles.disabledMenuItem : ""}`}
      onClick={disabled ? undefined : onClick}
    >
      {Icon && <Icon size={14} className={styles.menuItemIcon} aria-hidden="true" />}
      <span>{label}</span>
    </div>
  );
}

/** Right-click menu for a file or folder, kept inside the window. */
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
  const { checkedItems: contextCheckedItems } = useAppStateContext();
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
  const deleteLabel = isMulti
    ? t("move_items_to_trash", { count: activeSelection.length })
    : t("move_to_trash");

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
        icon={Trash2}
        label={deleteLabel}
        disabled={disabledOptions.trash}
        onClick={() => { onTrash(item); onClose(); }}
        className={styles.deleteOption}
      />
    </div>
  );
}
