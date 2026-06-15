import React, { useState, useRef, useEffect, useMemo } from "react";
import { Folder, File, ChevronRight, FolderOpen, ExternalLink, Eye, Trash2, Copy, ArrowUp } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { t } from "../../i18n";
import { formatBytes } from "../../utils";
import styles from "./SunburstView.module.css";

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
    // Folders in the sunburst display structural paths and use a uniform translucent indigo color
    return {
      bg: "rgb(99 102 241 / 12%)",
      border: "rgb(99 102 241 / 30%)",
      label: "#6366f1"
    };
  }
  return TYPE_COLORS[node.file_type] || TYPE_COLORS.Other;
}

// Generate the SVG path for an annular sector (pie slice with hole)
function getArcPath(cx, cy, innerRadius, outerRadius, startAngle, endAngle) {
  let diff = endAngle - startAngle;
  if (diff <= 0) return "";
  if (diff >= 360) {
    diff = 359.99;
  }
  const actualEndAngle = startAngle + diff;

  const radStart = (startAngle * Math.PI) / 180;
  const radEnd = (actualEndAngle * Math.PI) / 180;

  const x1_inner = cx + innerRadius * Math.cos(radStart);
  const y1_inner = cy + innerRadius * Math.sin(radStart);
  const x1_outer = cx + outerRadius * Math.cos(radStart);
  const y1_outer = cy + outerRadius * Math.sin(radStart);

  const x2_inner = cx + innerRadius * Math.cos(radEnd);
  const y2_inner = cy + innerRadius * Math.sin(radEnd);
  const x2_outer = cx + outerRadius * Math.cos(radEnd);
  const y2_outer = cy + outerRadius * Math.sin(radEnd);

  const largeArcFlag = diff > 180 ? 1 : 0;

  return `
    M ${x1_outer} ${y1_outer}
    A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2_outer} ${y2_outer}
    L ${x2_inner} ${y2_inner}
    A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x1_inner} ${y1_inner}
    Z
  `.trim();
}

export default function SunburstView({
  currentNode,
  navigationPath,
  checkedItems,
  loadTrigger,
  onSelect,
  onCheckedChange,
  onNavigateToDepth,
  onTriggerTrash
}) {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 500, height: 500 });
  const [hoveredNode, setHoveredNode] = useState(null);
  const [isCenterHovered, setIsCenterHovered] = useState(false);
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

  const canGoUp = navigationPath.length > 1;
  const parentNode = canGoUp ? navigationPath[navigationPath.length - 2] : null;

  // Process data for Sunburst (Level 1 & Level 2)
  const sunburstData = useMemo(() => {
    // Reference loadTrigger to trigger re-computation when background folder loads complete
    loadTrigger;
    if (!currentNode || !currentNode.is_dir || !currentNode.children) return { sectors: [], totalSize: 0 };

    const children = currentNode.children || [];
    const totalSize = children.reduce((sum, c) => sum + c.size, 0);
    if (totalSize === 0) return { sectors: [], totalSize: 0 };

    const sortedChildren = [...children].sort((a, b) => b.size - a.size);

    const MIN_FRACTION = 0.012; // 1.2% threshold for sliver prevention
    const minSize = totalSize * MIN_FRACTION;

    // Separate naturally large items
    const l1Large = sortedChildren.filter(c => c.size >= minSize);

    // Target displaying at least 12 items (or all items if total items < 12)
    const l1TargetCount = Math.min(sortedChildren.length, 12);

    let l1Display = [];
    if (l1Large.length >= l1TargetCount) {
      l1Display = l1Large.slice(0, 40);
    } else {
      l1Display = sortedChildren.slice(0, l1TargetCount);
    }

    const l1DisplayPaths = new Set(l1Display.map(c => c.path));
    const l1OtherChildren = sortedChildren.filter(c => !l1DisplayPaths.has(c.path));
    const l1OtherSize = l1OtherChildren.reduce((sum, c) => sum + c.size, 0);
    const l1OtherCount = l1OtherChildren.length;

    const l1Significant = [];
    l1Display.forEach(item => {
      l1Significant.push({
        ...item,
        size: Math.max(item.size, minSize),
        actualSize: item.size
      });
    });

    if (l1OtherCount > 0) {
      l1Significant.push({
        name: `${l1OtherCount} ${t("other").toLowerCase()}`,
        path: currentNode.path + "/[sunburst-other-l1]",
        is_dir: false,
        size: Math.max(l1OtherSize, minSize),
        actualSize: l1OtherSize,
        file_type: "Other",
        _isAggregate: true
      });
    }

    const l1AdjustedTotal = l1Significant.reduce((sum, c) => sum + c.size, 0);

    // Build Level 1 angles
    let currentAngle = 0;
    const sectors = [];

    l1Significant.forEach((l1Node) => {
      const angleWidth = (l1Node.size / l1AdjustedTotal) * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angleWidth;
      currentAngle = endAngle;

      const l1Sector = {
        node: l1Node,
        level: 1,
        startAngle,
        endAngle,
        children: []
      };

      // Process Level 2 (grand children) for directories
      if (l1Node.is_dir && l1Node.children && l1Node.children.length > 0 && !l1Node._isAggregate) {
        const l2Children = [...l1Node.children].sort((a, b) => b.size - a.size);
        const l2TotalSize = l2Children.reduce((sum, c) => sum + c.size, 0);

        if (l2TotalSize > 0) {
          const minL2Size = l2TotalSize * MIN_FRACTION;

          const l2Large = l2Children.filter(c => c.size >= minL2Size);
          const l2TargetCount = Math.min(l2Children.length, 8);

          let l2Display = [];
          if (l2Large.length >= l2TargetCount) {
            l2Display = l2Large.slice(0, 25);
          } else {
            l2Display = l2Children.slice(0, l2TargetCount);
          }

          const l2DisplayPaths = new Set(l2Display.map(c => c.path));
          const l2OtherChildren = l2Children.filter(c => !l2DisplayPaths.has(c.path));
          const l2OtherSize = l2OtherChildren.reduce((sum, c) => sum + c.size, 0);
          const l2OtherCount = l2OtherChildren.length;

          const l2Significant = [];
          l2Display.forEach(item => {
            l2Significant.push({
              ...item,
              size: Math.max(item.size, minL2Size),
              actualSize: item.size
            });
          });

          if (l2OtherCount > 0) {
            l2Significant.push({
              name: `${l2OtherCount} ${t("other").toLowerCase()}`,
              path: l1Node.path + "/[sunburst-other-l2]",
              is_dir: false,
              size: Math.max(l2OtherSize, minL2Size),
              actualSize: l2OtherSize,
              file_type: "Other",
              _isAggregate: true
            });
          }

          const l2AdjustedTotal = l2Significant.reduce((sum, c) => sum + c.size, 0);

          let currentL2Angle = startAngle;
          l2Significant.forEach((l2Node) => {
            const l2Width = (l2Node.size / l2AdjustedTotal) * angleWidth;
            const l2Start = currentL2Angle;
            const l2End = currentL2Angle + l2Width;
            currentL2Angle = l2End;

            l1Sector.children.push({
              node: l2Node,
              level: 2,
              startAngle: l2Start,
              endAngle: l2End
            });
          });
        }
      }

      sectors.push(l1Sector);
    });

    return { sectors, totalSize };
  }, [currentNode, loadTrigger]);

  if (!currentNode || !currentNode.is_dir) return null;

  const { sectors, totalSize } = sunburstData;

  const handle = {
    sectorClick: (item) => {
      if (item._isAggregate) return;
      if (item.is_dir) {
        const colIdx = navigationPath.length - 1;
        onSelect(colIdx, item);
      } else {
        onCheckedChange([item]);
      }
    },

    sectorContextMenu: (item, e) => {
      e.preventDefault();
      e.stopPropagation();

      if (item._isAggregate) return;

      previousCheckedItemsRef.current = checkedItems;
      onCheckedChange([item]);
      setTooltip(null);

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

    sectorMouseEnter: (item, e) => {
      if (contextMenu) return;
      if (item._isAggregate || item.path?.endsWith("/[Other]") || item.name === t("other") || item.path?.includes("-other-")) return;
      setHoveredNode(item);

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
      }, 250);
    },

    sectorMouseMove: (e) => {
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

    sectorMouseLeave: () => {
      setHoveredNode(null);
      if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
      setTooltip(null);
    },

    centerClick: () => {
      if (canGoUp) {
        onNavigateToDepth(navigationPath.length - 2);
      }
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

  // Svg Layout calculations
  const svgSize = Math.min(dimensions.width, dimensions.height);
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const rMax = Math.max(50, svgSize / 2 - 20);

  // Concentric Rings radiuses
  const rCenter = rMax * 0.35;
  const rRing1Inner = rCenter;
  const rRing1Outer = rMax * 0.68;
  const rRing2Inner = rRing1Outer;
  const rRing2Outer = rMax * 1.0;

  // Build SVG sector elements
  const svgPaths = [];

  sectors.forEach((l1) => {
    const color = getNodeColor(l1.node);
    const isSelected = checkedItems.some(c => c.path === l1.node.path);
    const pathData = getArcPath(cx, cy, rRing1Inner, rRing1Outer, l1.startAngle, l1.endAngle);

    if (pathData) {
      svgPaths.push(
        <path
          key={`l1-${l1.node.path}`}
          data-path={l1.node.path}
          d={pathData}
          fill={color.bg}
          stroke={isSelected ? "var(--accent-indigo)" : color.border}
          strokeWidth={isSelected ? 2 : 1}
          className={`${styles.sector} ${isSelected ? styles.sectorSelected : ""} ${l1.node._isAggregate ? styles.sectorAggregate : ""}`}
          onClick={() => handle.sectorClick(l1.node)}
          onContextMenu={(e) => handle.sectorContextMenu(l1.node, e)}
          onMouseEnter={(e) => handle.sectorMouseEnter(l1.node, e)}
          onMouseMove={handle.sectorMouseMove}
          onMouseLeave={handle.sectorMouseLeave}
        />
      );
    }

    // Level 2 sectors inside this Level 1 sector
    l1.children.forEach((l2) => {
      const l2Color = getNodeColor(l2.node);
      const isL2Selected = checkedItems.some(c => c.path === l2.node.path);
      const l2PathData = getArcPath(cx, cy, rRing2Inner, rRing2Outer, l2.startAngle, l2.endAngle);

      if (l2PathData) {
        svgPaths.push(
          <path
            key={`l2-${l2.node.path}`}
            data-path={l2.node.path}
            d={l2PathData}
            fill={l2Color.bg}
            stroke={isL2Selected ? "var(--accent-indigo)" : l2Color.border}
            strokeWidth={isL2Selected ? 2 : 1}
            className={`${styles.sector} ${isL2Selected ? styles.sectorSelected : ""} ${l2.node._isAggregate ? styles.sectorAggregate : ""}`}
            onClick={() => handle.sectorClick(l2.node)}
            onContextMenu={(e) => handle.sectorContextMenu(l2.node, e)}
            onMouseEnter={(e) => handle.sectorMouseEnter(l2.node, e)}
            onMouseMove={handle.sectorMouseMove}
            onMouseLeave={handle.sectorMouseLeave}
          />
        );
      }
    });
  });

  // Calculate info displayed in the center hole
  let centerLabel = "";
  let centerSize = formatBytes(currentNode.size);
  let centerPercent = "";
  let centerMeta = "";
  let isDisplayingGoUp = false;

  if (isCenterHovered && canGoUp && parentNode) {
    isDisplayingGoUp = true;
    centerLabel = t("back");
    centerSize = parentNode.path === "/[System Overhead]" ? t("unscanned_space") : parentNode.path?.endsWith("/[Other]") ? t("other") : parentNode.name;
    centerPercent = "";
    centerMeta = t("reveal_in_finder");
  } else if (hoveredNode) {
    centerLabel = hoveredNode.path === "/[System Overhead]" ? t("unscanned_space") : hoveredNode.path?.endsWith("/[Other]") ? t("other") : hoveredNode.name;
    const actualHoveredSize = hoveredNode.actualSize !== undefined ? hoveredNode.actualSize : hoveredNode.size;
    centerSize = formatBytes(actualHoveredSize);
    const percentVal = totalSize > 0 ? ((actualHoveredSize / totalSize) * 100).toFixed(1) : "0";
    centerPercent = `${percentVal}%`;
    if (hoveredNode.is_dir) {
      const fc = hoveredNode.file_count || 0;
      const dc = hoveredNode.dir_count || 0;
      centerMeta = dc > 0 || fc > 0
        ? `${dc} ${dc === 1 ? t("folder").toLowerCase() : t("folders_count", { count: "" }).trim()}, ${fc} ${fc === 1 ? t("file").toLowerCase() : t("files_count", { count: "" }).trim()}`
        : t("folder_empty");
    } else {
      centerMeta = hoveredNode.file_type || t("file");
    }
  } else {
    centerLabel = currentNode.path === "/[System Overhead]" ? t("unscanned_space") : currentNode.path?.endsWith("/[Other]") ? t("other") : currentNode.name;
    centerSize = formatBytes(currentNode.size);
    centerPercent = "100%";
    const fc = currentNode.file_count || 0;
    const dc = currentNode.dir_count || 0;
    centerMeta = `${dc} ${dc === 1 ? t("folder").toLowerCase() : t("folders_count", { count: "" }).trim()}, ${fc} ${fc === 1 ? t("file").toLowerCase() : t("files_count", { count: "" }).trim()}`;
  }

  return (
    <div className={styles.sunburstWrapper}>
      <div className={styles.breadcrumbBar} role="navigation" aria-label={t("sunburst_breadcrumb")}>
        {breadcrumbElements}
      </div>

      <div className={styles.sunburstContainer} ref={containerRef}>
        {sectors.length === 0 ? (
          <div className={styles.emptyMessage}>{t("folder_empty")}</div>
        ) : (
          <div className={styles.svgWrapper} style={{ width: svgSize, height: svgSize }}>
            <svg className={styles.sunburstSvg} width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
              <g>{svgPaths}</g>
            </svg>

            {/* Central details readout card */}
            <div
              className={styles.centerReadout}
              style={{
                width: rCenter * 2 - 8,
                height: rCenter * 2 - 8
              }}
              onMouseEnter={() => canGoUp && setIsCenterHovered(true)}
              onMouseLeave={() => setIsCenterHovered(false)}
              onClick={handle.centerClick}
            >
              {isDisplayingGoUp && (
                <div className={styles.centerGoUp}>
                  <ArrowUp size={12} style={{ display: "inline-block", marginRight: "2px", verticalAlign: "middle" }} />
                  {t("back")}
                </div>
              )}
              <div className={styles.centerTitle} title={centerLabel}>
                {centerLabel}
              </div>
              <div className={styles.centerSize}>
                {centerSize}
              </div>
              {centerPercent && (
                <div className={styles.centerPercent}>
                  {centerPercent}
                </div>
              )}
              {centerMeta && (
                <div className={styles.centerMeta} title={centerMeta}>
                  {centerMeta}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Floating Tooltip */}
        {tooltip && (
          <div
            className={styles.tooltip}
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
