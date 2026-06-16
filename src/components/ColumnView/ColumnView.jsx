import React, { useEffect, useRef, useState } from "react";
import { Folder, File, ChevronRight, FolderOpen, ExternalLink, Eye, Trash2, Copy } from "lucide-react";
import { t } from "../../i18n";
import { formatBytes, invoke } from "../../utils";
import styles from "./ColumnView.module.css";

export default function ColumnView({ path, checkedItems, onSelect, onCheckedChange, onTriggerTrash }) {
  const containerRef = useRef(null);
  const [columnWidths, setColumnWidths] = useState({}); // path -> width (px)
  
  // Custom context menu state
  const [contextMenu, setContextMenu] = useState(null); // { x, y, item, colIdx }

  // Auto-scroll to the rightmost column when navigation depth changes
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        left: containerRef.current.scrollWidth,
        behavior: "smooth"
      });
    }
  }, [path.length]);

  // Handle document click to close context menu
  useEffect(() => {
    const handleDocumentClick = () => {
      setContextMenu(null);
    };
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, []);

  const handle = {
    itemClick: (colIdx, item, index, e) => {
      e.preventDefault();
      let newChecked = [];
      let isMultiSelect = false;
      
      if (e.metaKey || e.ctrlKey) {
        isMultiSelect = true;
        // Toggle item in checked list (Cmd/Ctrl click)
        const exists = checkedItems.some(x => x.path === item.path);
        if (exists) {
          newChecked = checkedItems.filter(x => x.path !== item.path);
        } else {
          newChecked = [...checkedItems, item];
        }
      } else if (e.shiftKey && checkedItems.length > 0) {
        isMultiSelect = true;
        // Shift-select range in this column
        const columnNode = path[colIdx];
        const children = columnNode.children || [];
        
        const lastCheckedIdx = children.findIndex(c => checkedItems.some(x => x.path === c.path));
        const start = Math.min(lastCheckedIdx >= 0 ? lastCheckedIdx : 0, index);
        const end = Math.max(lastCheckedIdx >= 0 ? lastCheckedIdx : 0, index);
        
        newChecked = children.slice(start, end + 1);
      } else {
        // Standard selection: sets only this item as active, opens column
        newChecked = [item];
        onSelect(colIdx, item);
      }
      
      if (isMultiSelect) {
        if (newChecked.length === 1) {
          onSelect(colIdx, newChecked[0]);
        } else {
          onSelect(colIdx, null);
        }
      }
      
      onCheckedChange(newChecked);
    },

    itemContextMenu: (colIdx, item, index, e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const isAlreadyChecked = checkedItems.some(x => x.path === item.path);
      if (!isAlreadyChecked) {
        // Set clicked item as the primary active selection
        onSelect(colIdx, item);
        onCheckedChange([item]);
      }

      if (item.path === "/[System Overhead]") {
        return;
      }

      // Position menu near cursor
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        item,
        colIdx
      });
    },

    columnClick: (colIdx, e) => {
      // Only scroll into view if clicking on the column backdrop / whitespace
      if (e.target.classList.contains(styles.finderColumn) || e.target.classList.contains(styles.columnList)) {
        const columnElement = e.currentTarget;
        if (columnElement && containerRef.current) {
          const container = containerRef.current;
          const left = columnElement.offsetLeft - container.offsetLeft - 12; // align with padding
          container.scrollTo({
            left,
            behavior: "smooth"
          });
        }
      }
    },

    resizeStart: (nodePath, startWidth, e) => {
      e.preventDefault();
      const startX = e.clientX;
      
      const handleMouseMove = (moveEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const newWidth = Math.max(280, startWidth + deltaX); // min-width: 280px
        setColumnWidths(prev => ({
          ...prev,
          [nodePath]: newWidth
        }));
      };
      
      const handleMouseUp = () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
      
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },

    executeOpen: () => {
      if (!contextMenu) return;
      invoke("open_item", { path: contextMenu.item.path }).catch((err) => {
        console.error("Failed to open item:", err);
      });
      setContextMenu(null);
    },

    executeReveal: () => {
      if (!contextMenu) return;
      const isPart = checkedItems.some(x => x.path === contextMenu.item.path);
      const paths = isPart ? checkedItems.map(x => x.path) : [contextMenu.item.path];
      invoke("quicklook_item", { paths }).catch((err) => {
        console.error("Failed to reveal items in Finder:", err);
      });
      setContextMenu(null);
    },

    executeQuickView: () => {
      if (!contextMenu) return;
      invoke("quicklook_preview", { path: contextMenu.item.path }).catch((err) => {
        console.error("Failed to open QuickLook:", err);
      });
      setContextMenu(null);
    },

    executeCopyPath: () => {
      if (!contextMenu) return;
      navigator.clipboard.writeText(contextMenu.item.path)
        .catch((err) => {
          console.error("Failed to copy path to clipboard:", err);
        });
      setContextMenu(null);
    },

    executeTrash: () => {
      if (!contextMenu) return;
      if (onTriggerTrash) {
        onTriggerTrash();
      }
      setContextMenu(null);
    },
    itemKeyDown: (colIdx, item, index, e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handle.itemClick(colIdx, item, index, e);
      }
    }
  };

  return (
    <div className={styles.columnViewContainer} ref={containerRef}>
      {path.map((node, colIdx) => {
        if (!node.is_dir) return null;

        const children = node.children || [];
        const currentWidth = columnWidths[node.path] || 280;

        return (
          <div 
            key={node.path + "-" + colIdx} 
            className={styles.finderColumn}
            style={{ width: currentWidth, minWidth: 280 }}
            onClick={(e) => handle.columnClick(colIdx, e)}
          >
            <div className={styles.columnHeader} onClick={(e) => {
              // Click on header also scrolls it back into view
              const left = e.currentTarget.parentElement.offsetLeft - containerRef.current.offsetLeft - 12;
              containerRef.current.scrollTo({ left, behavior: "smooth" });
            }}>
              <span className={styles.columnHeaderTitle}>{node.name}</span>
              <span>
                {children.length === 1 
                  ? t("item_count") 
                  : t("items_count", { count: children.length })}
              </span>
              {/* Resize Handle */}
              <div 
                className={styles.columnResizeHandle} 
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => handle.resizeStart(node.path, currentWidth, e)}
              />
            </div>
            
            <ul className={styles.columnList} role="listbox" aria-label={node.name}>
              {children.map((child, index) => {
                const isSelected = path[colIdx + 1]?.path === child.path;
                const isChecked = checkedItems.some(item => item.path === child.path);
                const isHighlighted = isSelected || isChecked;
                const isHidden = child.name.startsWith('.');

                return (
                  <li
                    key={child.path}
                    className={`${styles.columnItem} ${isHighlighted ? styles.selected : ""} ${isHidden ? styles.hiddenFile : ""}`}
                    onClick={(e) => handle.itemClick(colIdx, child, index, e)}
                    onContextMenu={(e) => handle.itemContextMenu(colIdx, child, index, e)}
                    tabIndex={0}
                    role="option"
                    aria-selected={isHighlighted}
                    onKeyDown={(e) => handle.itemKeyDown(colIdx, child, index, e)}
                  >
                    <div className={styles.itemLeft}>
                      {child.is_dir ? (
                        <Folder className={`${styles.itemIcon} ${styles.folder}`} size={16} aria-hidden="true" />
                      ) : (
                        <File className={`${styles.itemIcon} ${styles.file}`} size={16} aria-hidden="true" />
                      )}
                      
                      <span className={styles.itemName} title={child.path === "/[System Overhead]" ? t("unscanned_space") : child.path.endsWith("/[Other]") ? t("other") : child.name}>
                        {child.path === "/[System Overhead]" ? t("unscanned_space") : child.path.endsWith("/[Other]") ? t("other") : child.name}
                      </span>
                    </div>
                    
                    <div className={styles.itemRight}>
                      <span className={styles.itemSize}>{formatBytes(child.size)}</span>
                      {child.is_dir && <ChevronRight className={styles.chevronIcon} size={12} aria-hidden="true" />}
                    </div>
                  </li>
                );
              })}
              
              {children.length === 0 && (
                <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.8rem" }}>
                  {t("folder_empty")}
                </div>
              )}
            </ul>
          </div>
        );
      })}

      {/* Cosmic Context Menu */}
      {contextMenu && (
        <div 
          className={styles.customContextMenu}
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={`${styles.contextMenuItem} ${checkedItems.length > 1 ? styles.disabledMenuItem : ""}`} onClick={handle.executeOpen}>
            <FolderOpen size={14} className={styles.menuItemIcon} aria-hidden="true" />
            <span>{t("open")}</span>
          </div>
          <div className={styles.contextMenuItem} onClick={handle.executeReveal}>
            <ExternalLink size={14} className={styles.menuItemIcon} aria-hidden="true" />
            <span>{t("reveal_in_finder")}</span>
          </div>
          <div className={`${styles.contextMenuItem} ${checkedItems.length > 1 ? styles.disabledMenuItem : ""}`} onClick={handle.executeQuickView}>
            <Eye size={14} className={styles.menuItemIcon} aria-hidden="true" />
            <span>{t("quick_view")}</span>
          </div>
          <div className={`${styles.contextMenuItem} ${checkedItems.length > 1 ? styles.disabledMenuItem : ""}`} onClick={handle.executeCopyPath}>
            <Copy size={14} className={styles.menuItemIcon} aria-hidden="true" />
            <span>{t("copy_full_path")}</span>
          </div>
          <div className={styles.contextMenuDivider} />
          <div className={`${styles.contextMenuItem} ${styles.deleteOption}`} onClick={handle.executeTrash}>
            <Trash2 size={14} className={styles.menuItemIcon} aria-hidden="true" />
            <span>{t("move_to_trash")}</span>
          </div>
        </div>
      )}
    </div>
  );
}
