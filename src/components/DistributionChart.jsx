import React from "react";
import { t } from "../i18n";

// Helper to format bytes
function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

const TYPE_COLORS = {
  Media: "var(--accent-cyan)",
  Document: "var(--accent-purple)",
  Archive: "var(--accent-pink)",
  Code: "#f59e0b",
  System: "var(--text-muted)",
  Other: "#6b7280"
};

export default function DistributionChart({ selectedItems }) {
  if (!selectedItems || selectedItems.length === 0) return null;

  // Aggregate sizes by file type
  const typeSizes = { Media: 0, Document: 0, Archive: 0, Code: 0, System: 0, Other: 0 };
  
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
    scan(item);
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
    <div className="chart-container">
      <div className="chart-title">{t("storage_breakdown")}</div>
      
      {totalBytes > 0 ? (
        <>
          <div className="stacked-bar">
            {segments.map(seg => (
              <div
                key={seg.type}
                className="bar-segment"
                style={{
                  width: `${seg.percent}%`,
                  backgroundColor: seg.color
                }}
                title={`${t(seg.type.toLowerCase())}: ${formatBytes(seg.bytes)} (${seg.percent.toFixed(1)}%)`}
              />
            ))}
          </div>
          
          <div className="chart-legend">
            {segments.map(seg => (
              <div key={seg.type} className="legend-item">
                <div className="legend-left">
                  <span className="legend-dot" style={{ backgroundColor: seg.color }} />
                  <span className="legend-name">{t(seg.type.toLowerCase())}</span>
                </div>
                <div className="legend-right">
                  <span className="legend-size">{formatBytes(seg.bytes)}</span>
                  <span className="legend-percent">{seg.percent.toFixed(0)}%</span>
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
