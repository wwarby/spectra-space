import React, { useEffect, useState, useRef } from "react";
import { Folder, File, ChevronRight, ChevronDown, RefreshCw } from "lucide-react";
import { t } from "../../i18n";
import { formatBytes, invoke, calculateMultiSelection } from "../../utils";
import ContextMenu from "../ContextMenu/ContextMenu";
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
  const containerRef = useRef(null);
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

  // Reset expanded folders and scroll to top when current directory level changes
  useEffect(() => {
    setExpandedPaths(new Set());
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [currentNode]);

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
      setContextMenu(null);
      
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
      const allItems = flatVisibleItems.map(f => f.item);
      const newChecked = calculateMultiSelection(item, index, e, checkedItems, allItems);
      onCheckedChange(newChecked);
      if (containerRef.current) {
        containerRef.current.focus();
      }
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

    keyDown: (e) => {
      const allItems = flatVisibleItems.map(f => f.item);
      if (allItems.length === 0) return;

      const selectedIndices = checkedItems
        .map(item => allItems.findIndex(x => x.path === item.path))
        .filter(idx => idx >= 0)
        .sort((a, b) => a - b);

      const isFolderSelected = checkedItems.length === 1 && checkedItems[0].is_dir;

      // cmd+A or ctrl+A selects all top level files and folders
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        if (currentNode && currentNode.children) {
          onCheckedChange(currentNode.children);
        }
        return;
      }

      switch (e.key) {
        case "ArrowDown": {
          e.preventDefault();
          if (selectedIndices.length === 0) {
            onCheckedChange([allItems[0]]);
          } else {
            const lastIdx = selectedIndices[selectedIndices.length - 1];
            if (lastIdx < allItems.length - 1) {
              onCheckedChange([allItems[lastIdx + 1]]);
            }
          }
          break;
        }
        case "ArrowUp": {
          e.preventDefault();
          if (selectedIndices.length === 0) {
            onCheckedChange([allItems[allItems.length - 1]]);
          } else {
            const firstIdx = selectedIndices[0];
            if (firstIdx > 0) {
              onCheckedChange([allItems[firstIdx - 1]]);
            }
          }
          break;
        }
        case "ArrowRight": {
          if (isFolderSelected) {
            e.preventDefault();
            const folder = checkedItems[0];
            if (!expandedPaths.has(folder.path)) {
              handle.toggleExpand(folder, e);
            }
          }
          break;
        }
        case "ArrowLeft": {
          if (checkedItems.length === 1) {
            e.preventDefault();
            const item = checkedItems[0];
            if (item.is_dir && expandedPaths.has(item.path)) {
              handle.toggleExpand(item, e);
            } else {
              const selectedItemIdx = selectedIndices[0];
              const selectedFlatItem = flatVisibleItems[selectedItemIdx];
              if (selectedFlatItem) {
                if (selectedFlatItem.depth > 0) {
                  // Find parent row in the flat list
                  for (let i = selectedItemIdx - 1; i >= 0; i--) {
                    if (flatVisibleItems[i].depth === selectedFlatItem.depth - 1) {
                      onCheckedChange([flatVisibleItems[i].item]);
                      break;
                    }
                  }
                } else if (navigationPath.length > 1 && selectedItemIdx === 0) {
                  // Top folder in view is selected: move back to parent folder
                  onNavigateToDepth(navigationPath.length - 2);
                }
              }
            }
          }
          break;
        }
        case "Enter": {
          if (isFolderSelected) {
            e.preventDefault();
            const folder = checkedItems[0];
            handle.toggleExpand(folder, e);
          }
          break;
        }
      }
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

      <div 
        className={styles.listContainer}
        tabIndex={0}
        onKeyDown={handle.keyDown}
        ref={containerRef}
        style={{ outline: "none" }}
      >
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
            const isHidden = item.name.startsWith(".") || item.is_hidden;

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
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          item={contextMenu.item}
          onClose={() => setContextMenu(null)}
          onOpen={(item) => {
            if (item.is_dir) {
              const colIdx = navigationPath.length - 1;
              onSelect(colIdx, item);
            } else {
              invoke("open_item", { path: item.path }).catch((err) => {
                console.error("Failed to open item:", err);
              });
            }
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
