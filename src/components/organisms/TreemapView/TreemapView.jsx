import React, { useState, useRef, useEffect } from "react";
import { Folder, File, ChevronRight } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes, formatDate, invoke } from "../../../utils";
import { getNodeColor } from "../../../fileTypeColors";
import ContextMenu from "../../molecules/ContextMenu/ContextMenu";
import styles from "./TreemapView.module.css";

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

/** Treemap of the current folder, with tiles sized by disk use. */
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

  // A click outside the menu closes it and restores the earlier selection
  useEffect(() => {
    const handleDocumentClick = () => {
      if (!contextMenu) return;
      if (previousCheckedItemsRef.current) onCheckedChange(previousCheckedItemsRef.current);
      setContextMenu(null);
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

  let displayItems;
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

    executeOpen: (item) => {
      onSelect(navigationPath.length - 1, item);
    },

    executeReveal: (item) => {
      invoke("quicklook_item", { paths: [item.path] }).catch((err) => {
        console.error("Failed to reveal item in Finder:", err);
      });
    },

    executeQuickView: (item) => {
      invoke("quicklook_preview", { path: item.path }).catch((err) => {
        console.error("Failed to open QuickLook:", err);
      });
    },

    executeCopyPath: (item) => {
      navigator.clipboard.writeText(item.path).catch((err) => {
        console.error("Failed to copy path to clipboard:", err);
      });
    },

    executeTrash: () => {
      if (onTriggerTrash) onTriggerTrash();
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

        {contextMenu && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            item={contextMenu.item}
            checkedItems={[contextMenu.item]}
            onClose={() => setContextMenu(null)}
            onOpen={handle.executeOpen}
            onReveal={handle.executeReveal}
            onQuickView={handle.executeQuickView}
            onCopyPath={handle.executeCopyPath}
            onTrash={handle.executeTrash}
            disabledOptions={{
              open: !contextMenu.item.is_dir,
              reveal: !contextMenu.item.is_dir,
              quickView: !contextMenu.item.is_dir,
              copyPath: !contextMenu.item.is_dir
            }}
          />
        )}
      </div>
    </div>
  );
}
