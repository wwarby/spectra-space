import React, { useEffect, useState } from "react";
import { Folder, File, ChevronRight, ChevronDown, FolderOpen, ExternalLink, Eye, Trash2, Copy, RefreshCw } from "lucide-react";
import { t } from "../../i18n";
import { formatBytes, invoke } from "../../utils";
import styles from "./ListView.module.css";

const TYPE_COLORS = {
  Audio: "var(--accent-indigo)",
  Video: "var(--accent-cyan)",
  Image: "var(--accent-pink)",
  Document: "var(--accent-purple)",
  Archive: "#f97316", // Orange
  Code: "#10b981", // Green
  System: "var(--text-muted)",
  Other: "#6b7280"
};

const kindCache = new Map();
kindCache.set("", "Document");

export default function ListView({
  currentNode,
  navigationPath,
  checkedItems,
  onSelect,
  onCheckedChange,
  onNavigateToDepth,
  onTriggerTrash
}) {
  const [expandedPaths, setExpandedPaths] = useState(new Set());
  const [loadingPaths, setLoadingPaths] = useState(new Set());
  const [, setLocalTrigger] = useState(0);
  const [contextMenu, setContextMenu] = useState(null); // { x, y, item }
  const [, setRenderTrigger] = useState(0);

  // Construct flat list of items that are visible based on expanded paths
  const getFlatVisibleItems = () => {
    const list = [];
    
    const flatten = (node, depth) => {
      if (!node || !node.children) return;
      
      node.children.forEach(child => {
        list.push({
          item: child,
          depth
        });
        
        if (child.is_dir && expandedPaths.has(child.path)) {
          flatten(child, depth + 1);
        }
      });
    };
    
    flatten(currentNode, 0);
    return list;
  };

  const flatVisibleItems = getFlatVisibleItems();

  // Resolve kind descriptions from macOS in the background
  useEffect(() => {
    let hasNew = false;
    const unresolved = [];

    flatVisibleItems.forEach(flat => {
      if (!flat.item.is_dir) {
        const ext = flat.item.name.includes(".") ? flat.item.name.split(".").pop().toLowerCase() : "";
        if (ext && !kindCache.has(ext)) {
          unresolved.push(ext);
          kindCache.set(ext, "..."); // Mark as loading to prevent duplicate requests
          hasNew = true;
        }
      }
    });

    if (hasNew) {
      unresolved.forEach(async (ext) => {
        try {
          const kind = await invoke("get_extension_kind", { ext });
          kindCache.set(ext, kind);
          setRenderTrigger(prev => prev + 1);
        } catch (err) {
          console.error(`Failed to resolve extension kind for .${ext}:`, err);
          kindCache.set(ext, `${ext.toUpperCase()} ${t("file")}`);
          setRenderTrigger(prev => prev + 1);
        }
      });
    }
  }, [flatVisibleItems]);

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

  const getKindString = (item) => {
    if (item.is_dir) {
      return t("folder");
    }
    const ext = item.name.includes(".") ? item.name.split(".").pop().toLowerCase() : "";
    if (!ext) {
      return t("file");
    }
    const cached = kindCache.get(ext);
    return cached && cached !== "..." ? cached : `${ext.toUpperCase()} ${t("file")}`;
  };

  const handle = {
    toggleExpand: async (item, e) => {
      e.stopPropagation();
      e.preventDefault();
      
      const pathStr = item.path;
      const newExpanded = new Set(expandedPaths);
      
      if (newExpanded.has(pathStr)) {
        newExpanded.delete(pathStr);
        setExpandedPaths(newExpanded);
      } else {
        newExpanded.add(pathStr);
        setExpandedPaths(newExpanded);
        
        if (item.is_dir && item.children === null) {
          setLoadingPaths(prev => {
            const next = new Set(prev);
            next.add(pathStr);
            return next;
          });
          
          try {
            const loaded = await invoke("get_directory_children", { path: pathStr });
            item.children = loaded;
            setLocalTrigger(prev => prev + 1);
          } catch (err) {
            console.error("Failed to load directory children in list view:", err);
          } finally {
            setLoadingPaths(prev => {
              const next = new Set(prev);
              next.delete(pathStr);
              return next;
            });
          }
        }
      }
    },

    rowClick: (item, index, e) => {
      e.preventDefault();
      let newChecked = [];
      
      if (e.metaKey || e.ctrlKey) {
        const exists = checkedItems.some(x => x.path === item.path);
        if (exists) {
          newChecked = checkedItems.filter(x => x.path !== item.path);
        } else {
          newChecked = [...checkedItems, item];
        }
      } else if (e.shiftKey && checkedItems.length > 0) {
        const lastCheckedIdx = flatVisibleItems.findIndex(f => checkedItems.some(x => x.path === f.item.path));
        const start = Math.min(lastCheckedIdx >= 0 ? lastCheckedIdx : 0, index);
        const end = Math.max(lastCheckedIdx >= 0 ? lastCheckedIdx : 0, index);
        
        newChecked = flatVisibleItems.slice(start, end + 1).map(f => f.item);
      } else {
        newChecked = [item];
      }
      
      onCheckedChange(newChecked);
    },

    rowDoubleClick: (item) => {
      if (item.is_dir) {
        const colIdx = navigationPath.length - 1;
        onSelect(colIdx, item);
      } else {
        // Double-click to open files
        invoke("open_item", { path: item.path }).catch((err) => {
          console.error("Failed to open file on double click:", err);
        });
      }
    },

    rowContextMenu: (item, e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const isAlreadyChecked = checkedItems.some(x => x.path === item.path);
      if (!isAlreadyChecked) {
        onCheckedChange([item]);
      }
      
      if (item.path === "/[System Overhead]") return;
      
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        item
      });
    },

    breadcrumbClick: (depth) => {
      onNavigateToDepth(depth);
    },

    executeOpen: () => {
      if (!contextMenu) return;
      if (contextMenu.item.is_dir) {
        const colIdx = navigationPath.length - 1;
        onSelect(colIdx, contextMenu.item);
      } else {
        invoke("open_item", { path: contextMenu.item.path }).catch((err) => {
          console.error("Failed to open item:", err);
        });
      }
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
      navigator.clipboard.writeText(contextMenu.item.path).catch((err) => {
        console.error("Failed to copy path:", err);
      });
      setContextMenu(null);
    },

    executeTrash: () => {
      if (!contextMenu) return;
      if (onTriggerTrash) onTriggerTrash();
      setContextMenu(null);
    }
  };

  // Build breadcrumb navigation elements
  const breadcrumbElements = [];
  for (let i = 0; i < navigationPath.length; i++) {
    const node = navigationPath[i];
    const isLast = i === navigationPath.length - 1;
    
    breadcrumbElements.push(
      <button
        key={node.path}
        className={`${styles.breadcrumbItem} ${isLast ? styles.breadcrumbActive : ""}`}
        onClick={() => handle.breadcrumbClick(i)}
        disabled={isLast}
      >
        {node.path === "/" ? t("whole_disk") || "Whole Disk" : node.name}
      </button>
    );
    
    if (!isLast) {
      breadcrumbElements.push(
        <ChevronRight key={`sep-${i}`} size={12} className={styles.breadcrumbSep} aria-hidden="true" />
      );
    }
  }

  return (
    <div className={styles.listWrapper}>
      {/* Breadcrumb path navigation bar */}
      <div className={styles.breadcrumbBar} role="navigation" aria-label={t("aria_list_view_breadcrumbs")}>
        {breadcrumbElements}
      </div>

      <div className={styles.listContainer}>
        {/* Header Row */}
        <div className={styles.listHeader} role="row">
          <div className={`${styles.listHeaderCell} ${styles.nameHeader}`} role="columnheader">
            {t("column_name")}
          </div>
          <div className={`${styles.listHeaderCell} ${styles.sizeHeader}`} role="columnheader">
            {t("column_size")}
          </div>
          <div className={`${styles.listHeaderCell} ${styles.kindHeader}`} role="columnheader">
            {t("column_kind")}
          </div>
        </div>

        {/* Flat list of visible tree rows */}
        <div className={styles.listBody} role="rowgroup">
          {flatVisibleItems.map((flat, index) => {
            const { item, depth } = flat;
            const isChecked = checkedItems.some(x => x.path === item.path);
            const isExpanded = expandedPaths.has(item.path);
            const isLoading = loadingPaths.has(item.path);
            const isHidden = item.name.startsWith(".");

            return (
              <div
                key={item.path}
                className={`${styles.listRow} ${isChecked ? styles.rowSelected : ""} ${isHidden ? styles.hiddenFile : ""}`}
                onClick={(e) => handle.rowClick(item, index, e)}
                onDoubleClick={(e) => handle.rowDoubleClick(item, e)}
                onContextMenu={(e) => handle.rowContextMenu(item, e)}
                role="row"
                aria-selected={isChecked}
              >
                {/* Name column with nesting indentation */}
                <div 
                  className={styles.nameCell} 
                  style={{ paddingLeft: `${depth * 20 + 8}px` }}
                  role="gridcell"
                >
                  <div className={styles.expansionToggleArea}>
                    {item.is_dir ? (
                      <button
                        className={styles.disclosureBtn}
                        onClick={(e) => handle.toggleExpand(item, e)}
                        aria-label={isExpanded ? t("collapse_folder") : t("expand_folder")}
                      >
                        {isLoading ? (
                          <RefreshCw size={12} className={styles.spinning} />
                        ) : isExpanded ? (
                          <ChevronDown size={14} />
                        ) : (
                          <ChevronRight size={14} />
                        )}
                      </button>
                    ) : (
                      <div className={styles.fileSpacer} />
                    )}
                  </div>
                  
                  {item.is_dir ? (
                    <Folder className={`${styles.itemIcon} ${styles.folderIcon}`} size={16} aria-hidden="true" />
                  ) : (
                    <File 
                      className={styles.itemIcon} 
                      style={{ color: TYPE_COLORS[item.file_type] || "#6b7280" }}
                      size={16} 
                      aria-hidden="true" 
                    />
                  )}

                  <span 
                    className={styles.itemName}
                    title={item.path === "/[System Overhead]" ? t("unscanned_space") : item.path.endsWith("/[Other]") ? t("other") : item.name}
                  >
                    {item.path === "/[System Overhead]" ? t("unscanned_space") : item.path.endsWith("/[Other]") ? t("other") : item.name}
                  </span>
                </div>

                {/* Size column */}
                <div className={styles.sizeCell} role="gridcell">
                  {formatBytes(item.size)}
                </div>

                {/* Kind column */}
                <div className={styles.kindCell} role="gridcell">
                  {getKindString(item)}
                </div>
              </div>
            );
          })}

          {flatVisibleItems.length === 0 && (
            <div className={styles.emptyFolderMessage}>
              {t("folder_empty")}
            </div>
          )}
        </div>
      </div>

      {/* Right Click Context Menu */}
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
