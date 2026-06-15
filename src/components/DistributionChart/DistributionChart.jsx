import React from "react";
import { t } from "../../i18n";
import { formatBytes } from "../../utils";
import styles from "./DistributionChart.module.css";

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

export default function DistributionChart({ selectedItems }) {
  if (!selectedItems || selectedItems.length === 0) return null;

  // Aggregate sizes by file type
  const typeSizes = { Audio: 0, Video: 0, Image: 0, Document: 0, Archive: 0, Code: 0, System: 0, Other: 0 };
  
  function scan(node) {
    if (!node) return;
    if (!node.is_dir) {
      const type = node.file_type;
      if (typeSizes[type] !== undefined) {
        typeSizes[type] += node.size;
      } else {
        typeSizes.Other += node.size;
      }
    } else if (node.children) {
      for (const child of node.children) {
        scan(child);
      }
    }
  }
  
  // Aggregate across all selected items
  for (const item of selectedItems) {
    if (item.is_dir) {
      if (item.type_sizes) {
        for (const [type, size] of Object.entries(item.type_sizes)) {
          if (typeSizes[type] !== undefined) {
            typeSizes[type] += size;
          } else {
            typeSizes.Other += size;
          }
        }
      } else {
        // Fallback for safety/mocks
        scan(item);
      }
    } else {
      const type = item.file_type;
      if (typeSizes[type] !== undefined) {
        typeSizes[type] += item.size;
      } else {
        typeSizes.Other += item.size;
      }
    }
  }

  const totalBytes = Object.values(typeSizes).reduce((a, b) => a + b, 0);

  // Compute percentages
  const segments = Object.entries(typeSizes)
    .map(([type, bytes]) => {
      const percent = totalBytes > 0 ? (bytes / totalBytes) * 100 : 0;
      return { type, bytes, percent, color: TYPE_COLORS[type] };
    })
    .filter(seg => seg.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes);

  return (
    <div className={styles.chartContainer}>
      <div className={styles.chartTitle}>{t("storage_breakdown")}</div>
      
      {totalBytes > 0 ? (
        <>
          <div className={styles.stackedBar} role="img" aria-label={t("storage_breakdown")}>
            {segments.map(seg => (
              <div
                key={seg.type}
                className={styles.barSegment}
                style={{
                  width: `${seg.percent}%`,
                  backgroundColor: seg.color
                }}
                title={`${t(seg.type.toLowerCase())}: ${formatBytes(seg.bytes)} (${seg.percent.toFixed(1)}%)`}
                aria-hidden="true"
              />
            ))}
          </div>
          
          <div className={styles.chartLegend}>
            {segments.map(seg => (
              <div key={seg.type} className={styles.legendItem}>
                <div className={styles.legendLeft}>
                  <span className={styles.legendDot} style={{ backgroundColor: seg.color }} />
                  <span className={styles.legendName}>{t(seg.type.toLowerCase())}</span>
                </div>
                <div className={styles.legendRight}>
                  <span className={styles.legendSize}>{formatBytes(seg.bytes)}</span>
                  <span className={styles.legendPercent}>{seg.percent.toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{t("no_files")}</div>
      )}
    </div>
  );
}
