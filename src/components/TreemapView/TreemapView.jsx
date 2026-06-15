import React, { useState, useRef, useEffect } from "react";
import { Folder, File, ChevronRight, FolderOpen, ExternalLink, Eye, Trash2, Copy } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { t } from "../../i18n";
import { formatBytes } from "../../utils";
import styles from "./TreemapView.module.css";

const formatDate = (timestamp) => {
  if (!timestamp) return null;
  try {
    return new Date(timestamp).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return null;
  }
};

const TYPE_COLORS = {
  Audio: { bg: "rgb(99 102 241 / 35%)", border: "rgb(99 102 241 / 55%)", label: "#6366f1" },
  Video: { bg: "rgb(6 182 212 / 35%)", border: "rgb(6 182 212 / 55%)", label: "#06b6d4" },
  Image: { bg: "rgb(236 72 153 / 30%)", border: "rgb(236 72 153 / 50%)", label: "#ec4899" },
  Document: { bg: "rgb(139 92 246 / 30%)", border: "rgb(139 92 246 / 50%)", label: "#8b5cf6" },
  Archive: { bg: "rgb(249 115 22 / 28%)", border: "rgb(249 115 22 / 48%)", label: "#f97316" },
  Code: { bg: "rgb(16 185 129 / 28%)", border: "rgb(16 185 129 / 48%)", label: "#10b981" },
  System: { bg: "rgb(100 116 139 / 25%)", border: "rgb(100 116 139 / 45%)", label: "#64748b" },
  Other: { bg: "rgb(107 114 128 / 22%)", border: "rgb(107 114 128 / 42%)", label: "#6b7280" }
};

function getNodeColor(node) {
  if (node.is_dir) {
    // Folders display structural paths and use a uniform translucent indigo color
    return {
      bg: "rgb(99 102 241 / 12%)",
      border: "rgb(99 102 241 / 30%)",
      label: "#6366f1"
    };
  }
  return TYPE_COLORS[node.file_type] || TYPE_COLORS.Other;
}

// Squarified treemap layout algorithm
function squarify(children, rect) {
  if (!children || children.length === 0) return [];

  const totalSize = children.reduce((sum, c) => sum + c.size, 0);
  if (totalSize === 0) return [];

  // Sort by size descending
  const sorted = [...children].sort((a, b) => b.size - a.size);

  const layouts = [];
  let remaining = [...sorted];
  let currentRect = { ...rect };

  while (remaining.length > 0) {
    const isWide = currentRect.width >= currentRect.height;
    const remainingTotal = remaining.reduce((s, c) => s + c.size, 0);
    const scale = (currentRect.width * currentRect.height) / remainingTotal;

    // Find the best row
    const row = [];
    let rowArea = 0;
    const sideLength = isWide ? currentRect.height : currentRect.width;
    let bestAspectRatio = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = [...row, remaining[i]];
      const candidateArea = rowArea + remaining[i].size * scale / (sideLength || 1);
      const rowLength = candidate.reduce((s, c) => s + c.size, 0) * scale / (sideLength || 1);

      // Check worst aspect ratio in this candidate row
      let worstRatio = 0;
      for (const item of candidate) {
        const itemArea = item.size * scale;
        const itemLength = itemArea / (rowLength || 1);
        const ratio = Math.max(rowLength / (itemLength || 1), (itemLength || 1) / (rowLength || 1));
        worstRatio = Math.max(worstRatio, ratio);
      }

      if (worstRatio <= bestAspectRatio || row.length === 0) {
        bestAspectRatio = worstRatio;
        row.push(remaining[i]);
        rowArea = candidateArea;
      } else {
        break;
      }
    }

    // Layout the row
    const rowTotal = row.reduce((s, c) => s + c.size, 0);
    const rowFraction = rowTotal / remainingTotal;
    let offset = 0;

    if (isWide) {
      const rowWidth = currentRect.width * rowFraction;
      for (const item of row) {
        const itemFraction = item.size / (rowTotal || 1);
        const itemHeight = currentRect.height * itemFraction;
        layouts.push({
          node: item,
          x: currentRect.x + offset * 0, // unused
          y: 0,
          left: currentRect.x,
          top: currentRect.y + offset,
          width: rowWidth,
          height: itemHeight
        });
        offset += itemHeight;
      }
      currentRect = {
        x: currentRect.x + rowWidth,
        y: currentRect.y,
        width: currentRect.width - rowWidth,
        height: currentRect.height
      };
    } else {
      const rowHeight = currentRect.height * rowFraction;
      for (const item of row) {
        const itemFraction = item.size / (rowTotal || 1);
        const itemWidth = currentRect.width * itemFraction;
        layouts.push({
          node: item,
          left: currentRect.x + offset,
          top: currentRect.y,
          width: itemWidth,
          height: rowHeight
        });
        offset += itemWidth;
      }
      currentRect = {
        x: currentRect.x,
        y: currentRect.y + rowHeight,
        width: currentRect.width,
        height: currentRect.height - rowHeight
      };
    }

    remaining = remaining.slice(row.length);
  }

  return layouts;
}

export default function TreemapView({
  currentNode,
  navigationPath,
  checkedItems,
  onSelect,
  onCheckedChange,
  onNavigateToDepth,
  onTriggerTrash
}) {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
  const [tooltip, setTooltip] = useState(null);
  const [contextMenu, setContextMenu] = useState(null); // { x, y, item }
  const previousCheckedItemsRef = useRef(null);
  const tooltipTimeoutRef = useRef(null);
  const mouseCoordsRef = useRef({ x: 0, y: 0 });

  // Observe container size
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({ width, height });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Handle document click to close context menu
  useEffect(() => {
    const handleDocumentClick = (e) => {
      if (contextMenu) {
        // Revert selection if clicking outside
        if (!e.target.closest(`.${styles.customContextMenu}`)) {
          if (previousCheckedItemsRef.current) {
            onCheckedChange(previousCheckedItemsRef.current);
          }
        }
        setContextMenu(null);
      }
    };
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
    };
  }, [contextMenu, onCheckedChange]);

  if (!currentNode || !currentNode.is_dir) return null;

  const children = currentNode.children || [];
  const totalSize = children.reduce((sum, c) => sum + c.size, 0);

  // Sort children by size descending
  const sortedChildren = [...children].sort((a, b) => b.size - a.size);

  const MIN_FRACTION = 0.002; // 0.2% threshold for sliver prevention
  const minSize = totalSize * MIN_FRACTION;

  // Separate naturally large items
  const largeItems = sortedChildren.filter(c => c.size >= minSize);

  // Target displaying at least 100 items (or all items if total items < 100)
  const targetCount = Math.min(sortedChildren.length, 100);

  let displayItems = [];
  if (largeItems.length >= targetCount) {
    // If we have enough large items, show them (up to 150 max)
    displayItems = largeItems.slice(0, 150);
  } else {
    // Otherwise, show the top targetCount items to ensure view is rich and interactive
    displayItems = sortedChildren.slice(0, targetCount);
  }

  const displayPaths = new Set(displayItems.map(c => c.path));
  const otherChildren = sortedChildren.filter(c => !displayPaths.has(c.path));
  const otherSize = otherChildren.reduce((sum, c) => sum + c.size, 0);
  const otherCount = otherChildren.length;

  const significantItems = [];

  // Add display items with layout size adjusted to minSize to prevent slivers
  displayItems.forEach(item => {
    significantItems.push({
      ...item,
      size: Math.max(item.size, minSize),
      actualSize: item.size
    });
  });

  // Add "Other" group if it contains items
  if (otherCount > 0) {
    significantItems.push({
      name: `${otherCount} ${t("other").toLowerCase()}`,
      path: currentNode.path + "/[treemap-other]",
      is_dir: false,
      size: Math.max(otherSize, minSize),
      actualSize: otherSize,
      file_type: "Other",
      _isAggregate: true
    });
  }

  const GAP = 2;
  const layouts = squarify(significantItems, {
    x: 0, y: 0,
    width: dimensions.width,
    height: dimensions.height
  });

  const handle = {
    rectClick: (item) => {
      if (item._isAggregate) return;
      if (item.is_dir) {
        // Drill down: find the column index for this navigation
        const colIdx = navigationPath.length - 1;
        onSelect(colIdx, item);
      } else {
        onCheckedChange([item]);
      }
    },

    itemContextMenu: (item, e) => {
      e.preventDefault();
      e.stopPropagation();

      if (item._isAggregate) return;

      // Save previous checked items before making the temporary selection
      previousCheckedItemsRef.current = checkedItems;

      // Select/check this item in the parent state so sidebar updates
      onCheckedChange([item]);

      // Hide the tooltip when the menu is showing
      setTooltip(null);

      // Position menu near cursor
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        item
      });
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
      invoke("quicklook_item", { path: contextMenu.item.path }).catch((err) => {
        console.error("Failed to reveal item in Finder:", err);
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

    rectMouseEnter: (item, layout, e) => {
      if (contextMenu) return; // Don't show tooltip if context menu is showing
      if (item._isAggregate || item.path?.endsWith("/[Other]") || item.name === t("other")) return;
      
      if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
      
      mouseCoordsRef.current = { x: e.clientX, y: e.clientY };

      tooltipTimeoutRef.current = setTimeout(() => {
        const rect = containerRef.current.getBoundingClientRect();
        const actualItemSize = item.actualSize !== undefined ? item.actualSize : item.size;
        const percent = totalSize > 0 ? ((actualItemSize / totalSize) * 100).toFixed(1) : "0";
        setTooltip({
          name: item.path === "/[System Overhead]" ? t("unscanned_space") : item.path?.endsWith("/[Other]") ? t("other") : item.name,
          size: formatBytes(actualItemSize),
          percent,
          isDir: item.is_dir,
          type: item.file_type || "Other",
          dirCount: item.dir_count,
          fileCount: item.file_count,
          created: item.created,
          modified: item.modified,
          x: mouseCoordsRef.current.x - rect.left,
          y: mouseCoordsRef.current.y - rect.top
        });
      }, 250); // 250ms short delay
    },

    rectMouseMove: (e) => {
      mouseCoordsRef.current = { x: e.clientX, y: e.clientY };
      if (contextMenu) return;
      if (tooltip) {
        const rect = containerRef.current.getBoundingClientRect();
        setTooltip(prev => prev ? {
          ...prev,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        } : null);
      }
    },

    rectMouseLeave: () => {
      if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
      setTooltip(null);
    },

    breadcrumbClick: (depth) => {
      onNavigateToDepth(depth);
    }
  };

  // Build breadcrumb elements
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
        {node.path === "/[System Overhead]" ? t("unscanned_space") : node.path?.endsWith("/[Other]") ? t("other") : node.name}
      </button>
    );
    if (!isLast) {
      breadcrumbElements.push(
        <ChevronRight key={`sep-${i}`} size={12} className={styles.breadcrumbSep} aria-hidden="true" />
      );
    }
  }

  // Build rectangle elements
  const rectElements = [];
  for (const layout of layouts) {
    const { node: item } = layout;
    const color = getNodeColor(item);
    const isSelected = checkedItems.some(c => c.path === item.path);

    const w = Math.max(4, layout.width - GAP);
    const h = Math.max(4, layout.height - GAP);
    const showLabel = w > 50 && h > 28;
    const showSize = w > 60 && h > 44;
    const showIcon = item.is_dir && w > 30 && h > 30;

    rectElements.push(
      <div
        key={item.path}
        className={`${styles.treemapRect} ${isSelected ? styles.rectSelected : ""} ${item._isAggregate ? styles.rectAggregate : ""}`}
        style={{
          left: layout.left + GAP / 2,
          top: layout.top + GAP / 2,
          width: w,
          height: h,
          backgroundColor: color.bg,
          borderColor: isSelected ? "rgb(99 102 241 / 80%)" : color.border,
          cursor: item._isAggregate ? "default" : "pointer"
        }}
        onClick={() => handle.rectClick(item)}
        onContextMenu={(e) => handle.itemContextMenu(item, e)}
        onMouseEnter={(e) => handle.rectMouseEnter(item, layout, e)}
        onMouseMove={handle.rectMouseMove}
        onMouseLeave={handle.rectMouseLeave}
      >
        {showIcon && (
          <Folder size={14} className={styles.rectFolderIcon} style={{ color: color.label }} aria-hidden="true" />
        )}
        {showLabel && (
          <span className={styles.rectLabel} title={item.path === "/[System Overhead]" ? t("unscanned_space") : item.path?.endsWith("/[Other]") ? t("other") : item.name}>
            {item.path === "/[System Overhead]" ? t("unscanned_space") : item.path?.endsWith("/[Other]") ? t("other") : item.name}
          </span>
        )}
        {showSize && (
          <span className={styles.rectSize}>
            {formatBytes(item.actualSize !== undefined ? item.actualSize : item.size)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={styles.treemapWrapper}>
      <div className={styles.breadcrumbBar} role="navigation" aria-label={t("treemap_breadcrumb")}>
        {breadcrumbElements}
      </div>
      <div className={styles.treemapContainer} ref={containerRef}>
        {rectElements}
        {tooltip && (
          <div
            className={styles.treemapTooltip}
            style={{
              left: Math.min(tooltip.x + 14, dimensions.width - 260),
              top: Math.min(tooltip.y - 10, dimensions.height - 130)
            }}
          >
            <div className={styles.tooltipHeader}>
              <div className={styles.tooltipHeaderTop}>
                {tooltip.isDir ? (
                  <Folder size={16} color="var(--accent-indigo)" aria-hidden="true" />
                ) : (
                  <File size={16} color="var(--text-secondary)" aria-hidden="true" />
                )}
                <div className={styles.tooltipTitle} title={tooltip.name}>
                  {tooltip.name}
                </div>
              </div>
              <div className={styles.tooltipSubtitle}>
                <span className={styles.tooltipSizeVal}>{tooltip.size}</span>
                <span className={styles.tooltipPercentage}>({tooltip.percent}%)</span>
                {tooltip.isDir && (tooltip.dirCount > 0 || tooltip.fileCount > 0) && (
                  <>
                    <span className={styles.tooltipDot}>•</span>
                    <span className={styles.tooltipCounts}>
                      {[
                        tooltip.dirCount > 0 && (tooltip.dirCount === 1 ? t("folder_count") : t("folders_count", { count: tooltip.dirCount.toLocaleString() })),
                        tooltip.fileCount > 0 && (tooltip.fileCount === 1 ? t("file_count_single") : t("files_count", { count: tooltip.fileCount.toLocaleString() }))
                      ].filter(Boolean).join(", ")}
                    </span>
                  </>
                )}
              </div>
            </div>
            
            {(tooltip.created || tooltip.modified) && (
              <div className={styles.tooltipDetails}>
                {tooltip.created && (
                  <div className={styles.tooltipRow}>
                    <span className={styles.tooltipLabel}>{t("created")}</span>
                    <span className={styles.tooltipValue}>{formatDate(tooltip.created)}</span>
                  </div>
                )}

                {tooltip.modified && (
                  <div className={styles.tooltipRow}>
                    <span className={styles.tooltipLabel}>{t("modified")}</span>
                    <span className={styles.tooltipValue}>{formatDate(tooltip.modified)}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Cosmic Context Menu */}
        {contextMenu && (
          <div 
            className={styles.customContextMenu}
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={(e) => e.stopPropagation()}
          >
            <div 
              className={`${styles.contextMenuItem} ${!contextMenu.item.is_dir ? styles.disabled : ""}`} 
              onClick={contextMenu.item.is_dir ? handle.executeOpen : undefined}
            >
              <FolderOpen size={14} className={styles.menuItemIcon} aria-hidden="true" />
              <span>{t("open")}</span>
            </div>
            <div 
              className={`${styles.contextMenuItem} ${!contextMenu.item.is_dir ? styles.disabled : ""}`} 
              onClick={contextMenu.item.is_dir ? handle.executeReveal : undefined}
            >
              <ExternalLink size={14} className={styles.menuItemIcon} aria-hidden="true" />
              <span>{t("reveal_in_finder")}</span>
            </div>
            <div 
              className={`${styles.contextMenuItem} ${!contextMenu.item.is_dir ? styles.disabled : ""}`} 
              onClick={contextMenu.item.is_dir ? handle.executeQuickView : undefined}
            >
              <Eye size={14} className={styles.menuItemIcon} aria-hidden="true" />
              <span>{t("quick_view")}</span>
            </div>
            <div 
              className={`${styles.contextMenuItem} ${!contextMenu.item.is_dir ? styles.disabled : ""}`} 
              onClick={contextMenu.item.is_dir ? handle.executeCopyPath : undefined}
            >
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
    </div>
  );
}
