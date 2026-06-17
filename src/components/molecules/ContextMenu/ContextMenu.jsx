import React, { useEffect } from "react";
import { FolderOpen, ExternalLink, Eye, Copy, Trash2 } from "lucide-react";
import { t } from "../../../i18n";
import styles from "./ContextMenu.module.css";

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
  disabledOptions = {} // { open, reveal, quickView, copyPath, trash }
}) {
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

  return (
    <div
      className={styles.customContextMenu}
      style={{ top: clampedY, left: clampedX }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`${styles.contextMenuItem} ${disabledOptions.open ? styles.disabledMenuItem : ""}`}
        onClick={disabledOptions.open ? undefined : () => { onOpen(item); onClose(); }}
      >
        <FolderOpen size={14} className={styles.menuItemIcon} aria-hidden="true" />
        <span>{t("open")}</span>
      </div>
      <div
        className={`${styles.contextMenuItem} ${disabledOptions.reveal ? styles.disabledMenuItem : ""}`}
        onClick={disabledOptions.reveal ? undefined : () => { onReveal(item); onClose(); }}
      >
        <ExternalLink size={14} className={styles.menuItemIcon} aria-hidden="true" />
        <span>{t("reveal_in_finder")}</span>
      </div>
      <div
        className={`${styles.contextMenuItem} ${disabledOptions.quickView ? styles.disabledMenuItem : ""}`}
        onClick={disabledOptions.quickView ? undefined : () => { onQuickView(item); onClose(); }}
      >
        <Eye size={14} className={styles.menuItemIcon} aria-hidden="true" />
        <span>{t("quick_view")}</span>
      </div>
      <div
        className={`${styles.contextMenuItem} ${disabledOptions.copyPath ? styles.disabledMenuItem : ""}`}
        onClick={disabledOptions.copyPath ? undefined : () => { onCopyPath(item); onClose(); }}
      >
        <Copy size={14} className={styles.menuItemIcon} aria-hidden="true" />
        <span>{t("copy_full_path")}</span>
      </div>
      <div className={styles.contextMenuDivider} />
      <div
        className={`${styles.contextMenuItem} ${styles.deleteOption} ${disabledOptions.trash ? styles.disabledMenuItem : ""}`}
        onClick={disabledOptions.trash ? undefined : () => { onTrash(item); onClose(); }}
      >
        <Trash2 size={14} className={styles.menuItemIcon} aria-hidden="true" />
        <span>{t("move_to_trash")}</span>
      </div>
    </div>
  );
}
