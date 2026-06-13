import React, { useEffect, useRef, useState } from "react";
import { Folder, File, ChevronRight, FolderOpen, ExternalLink, Eye, Trash2 } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { t } from "../i18n";

// Helper to format bytes
function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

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

  const handleItemClick = (colIdx, item, index, e) => {
    e.preventDefault();
    let newChecked = [];
    
    if (e.metaKey || e.ctrlKey) {
      // Toggle item in checked list (Cmd/Ctrl click)
      const exists = checkedItems.some(x => x.path === item.path);
      if (exists) {
        newChecked = checkedItems.filter(x => x.path !== item.path);
      } else {
        newChecked = [...checkedItems, item];
      }
    } else if (e.shiftKey && checkedItems.length > 0) {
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
    
    onCheckedChange(newChecked);
  };

  const handleItemContextMenu = (colIdx, item, index, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Set clicked item as the primary active selection
    onSelect(colIdx, item);
    onCheckedChange([item]);

    // Position menu near cursor
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      item,
      colIdx
    });
  };

  const handleColumnClick = (colIdx, e) => {
    // Only scroll into view if clicking on the column backdrop / whitespace (not on list items or header text)
    if (e.target.classList.contains("finder-column") || e.target.classList.contains("column-list")) {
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
  };

  // Resizable column handlers
  const handleResizeStart = (nodePath, startWidth, e) => {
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
  };

  const executeOpen = () => {
    if (!contextMenu) return;
    invoke("open_item", { path: contextMenu.item.path }).catch((err) => {
      console.error("Failed to open item:", err);
    });
    setContextMenu(null);
  };

  const executeReveal = () => {
    if (!contextMenu) return;
    invoke("quicklook_item", { path: contextMenu.item.path }).catch((err) => {
      console.error("Failed to reveal item in Finder:", err);
    });
    setContextMenu(null);
  };

  const executeQuickView = () => {
    if (!contextMenu) return;
    // Spawns native macOS QuickLook utility qlmanage -p for the file
    invoke("quicklook_preview", { path: contextMenu.item.path }).catch((err) => {
      console.error("Failed to open QuickLook:", err);
    });
    setContextMenu(null);
  };

  const executeTrash = () => {
    if (!contextMenu) return;
    if (onTriggerTrash) {
      onTriggerTrash();
    }
    setContextMenu(null);
  };

  return (
    <div className="column-view-container" ref={containerRef}>
      {path.map((node, colIdx) => {
        if (!node.is_dir) return null;

        const children = node.children || [];
        const currentWidth = columnWidths[node.path] || 280;

        return (
          <div 
            key={node.path + "-" + colIdx} 
            className="finder-column"
            style={{ width: currentWidth, minWidth: 280 }}
            onClick={(e) => handleColumnClick(colIdx, e)}
          >
            <div className="column-header" onClick={(e) => {
              // Click on header also scrolls it back into view
              const left = e.currentTarget.parentElement.offsetLeft - containerRef.current.offsetLeft - 12;
              containerRef.current.scrollTo({ left, behavior: "smooth" });
            }}>
              <span className="column-header-title">{node.name}</span>
              <span>
                {children.length === 1 
                  ? t("item_count") 
                  : t("items_count", { count: children.length })}
              </span>
              {/* Resize Handle */}
              <div 
                className="column-resize-handle" 
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => handleResizeStart(node.path, currentWidth, e)}
              />
            </div>
            
            <ul className="column-list">
              {children.map((child, index) => {
                const isSelected = path[colIdx + 1]?.path === child.path;
                const isChecked = checkedItems.some(item => item.path === child.path);
                const isHighlighted = isSelected || isChecked;
                const isHidden = child.name.startsWith('.');

                return (
                  <li
                    key={child.path}
                    className={`column-item ${isHighlighted ? "selected" : ""} ${isHidden ? "hidden-file" : ""}`}
                    onClick={(e) => handleItemClick(colIdx, child, index, e)}
                    onContextMenu={(e) => handleItemContextMenu(colIdx, child, index, e)}
                  >
                    <div className="item-left">
                      {child.is_dir ? (
                        <Folder className="item-icon folder" size={16} />
                      ) : (
                        <File className="item-icon file" size={16} />
                      )}
                      
                      <span className="item-name" title={child.name}>
                        {child.name}
                      </span>
                    </div>
                    
                    <div className="item-right">
                      <span className="item-size">{formatBytes(child.size)}</span>
                      {child.is_dir && <ChevronRight className="chevron-icon" size={12} />}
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
          className="custom-context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="context-menu-item" onClick={executeOpen}>
            <FolderOpen size={14} className="menu-item-icon" />
            <span>{t("open")}</span>
          </div>
          <div className="context-menu-item" onClick={executeReveal}>
            <ExternalLink size={14} className="menu-item-icon" />
            <span>{t("reveal_in_finder")}</span>
          </div>
          <div className="context-menu-item" onClick={executeQuickView}>
            <Eye size={14} className="menu-item-icon" />
            <span>{t("quick_view")}</span>
          </div>
          <div className="context-menu-divider" />
          <div className="context-menu-item delete-option" onClick={executeTrash}>
            <Trash2 size={14} className="menu-item-icon" />
            <span>{t("move_to_trash")}</span>
          </div>
        </div>
      )}
    </div>
  );
}
