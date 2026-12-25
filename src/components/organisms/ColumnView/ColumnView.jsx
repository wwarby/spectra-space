import React, { useEffect, useRef, useState } from "react";
import { Folder, File, ChevronRight } from "lucide-react";
import { t, getDirection } from "../../../i18n";
import { formatBytes, invoke, calculateMultiSelection } from "../../../utils";
import ContextMenu from "../../molecules/ContextMenu/ContextMenu";
import styles from "./ColumnView.module.css";

/** Finder-style columns, one for each folder in the path. */
export default function ColumnView({ path, checkedItems, onSelect, onCheckedChange, onTriggerTrash }) {
  const containerRef = useRef(null);
  const [columnWidths, setColumnWidths] = useState({}); // path -> width (px)
  
  // Custom context menu state
  const [contextMenu, setContextMenu] = useState(null); // { x, y, item, colIdx }

  // Auto-scroll to the last column when navigation depth changes
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        left: containerRef.current.scrollWidth * (getDirection() === "rtl" ? -1 : 1),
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
      const isMultiSelect = e.metaKey || e.ctrlKey || (e.shiftKey && checkedItems.length > 0);
      const columnNode = path[colIdx];
      const children = columnNode.children || [];
      
      const newChecked = calculateMultiSelection(item, index, e, checkedItems, children);
      
      if (!isMultiSelect) {
        onSelect(colIdx, item);
      } else {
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
        onSelect(colIdx, item);
        onCheckedChange([item]);
      }

      if (item.path === "/[System Overhead]") {
        return;
      }

      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        item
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
        const deltaX = (moveEvent.clientX - startX) * (getDirection() === "rtl" ? -1 : 1);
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
                const isHidden = child.name.startsWith('.') || child.is_hidden;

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
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          item={contextMenu.item}
          onClose={() => setContextMenu(null)}
          onOpen={(item) => {
            invoke("open_item", { path: item.path }).catch((err) => {
              console.error("Failed to open item:", err);
            });
          }}
          onReveal={(item) => {
            const isPart = checkedItems.some(x => x.path === item.path);
            const paths = isPart ? checkedItems.map(x => x.path) : [item.path];
            invoke("quicklook_item", { paths }).catch((err) => {
              console.error("Failed to reveal items in Finder:", err);
            });
          }}
          onQuickView={(item) => {
            invoke("quicklook_preview", { path: item.path }).catch((err) => {
              console.error("Failed to open QuickLook:", err);
            });
          }}
          onCopyPath={(item) => {
            navigator.clipboard.writeText(item.path).catch((err) => {
              console.error("Failed to copy path:", err);
            });
          }}
          onTrash={() => {
            if (onTriggerTrash) onTriggerTrash();
          }}
          disabledOptions={{
            open: checkedItems.length > 1,
            reveal: checkedItems.length > 1,
            quickView: checkedItems.length > 1,
            copyPath: checkedItems.length > 1
          }}
        />
      )}
    </div>
  );
}
