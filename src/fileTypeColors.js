/**
 * Shared file-type colour palette.
 *
 * Two shapes are exported:
 * - FLAT_TYPE_COLORS  — single CSS colour string per type (ListView, DistributionChart)
 * - RICH_TYPE_COLORS  — { bg, border, label } per type (TreemapView, SunburstView)
 *
 * Both share the same underlying hues so the UI looks consistent across views.
 */

export const FLAT_TYPE_COLORS = {
  Audio: "var(--accent-indigo)",
  Video: "var(--accent-cyan)",
  Image: "var(--accent-pink)",
  Document: "var(--accent-purple)",
  Archive: "#f97316", // Orange
  Code: "#10b981", // Green
  System: "var(--text-muted)",
  Other: "#6b7280"
};

export const RICH_TYPE_COLORS = {
  Audio: { bg: "rgb(99 102 241 / 35%)", border: "rgb(99 102 241 / 55%)", label: "#6366f1" },
  Video: { bg: "rgb(6 182 212 / 35%)", border: "rgb(6 182 212 / 55%)", label: "#06b6d4" },
  Image: { bg: "rgb(236 72 153 / 30%)", border: "rgb(236 72 153 / 50%)", label: "#ec4899" },
  Document: { bg: "rgb(139 92 246 / 30%)", border: "rgb(139 92 246 / 50%)", label: "#8b5cf6" },
  Archive: { bg: "rgb(249 115 22 / 28%)", border: "rgb(249 115 22 / 48%)", label: "#f97316" },
  Code: { bg: "rgb(16 185 129 / 28%)", border: "rgb(16 185 129 / 48%)", label: "#10b981" },
  System: { bg: "rgb(100 116 139 / 25%)", border: "rgb(100 116 139 / 45%)", label: "#64748b" },
  Other: { bg: "rgb(107 114 128 / 22%)", border: "rgb(107 114 128 / 42%)", label: "#6b7280" }
};

const FOLDER_COLOR = {
  bg: "rgb(99 102 241 / 12%)",
  border: "rgb(99 102 241 / 30%)",
  label: "#6366f1"
};

/**
 * Get { bg, border, label } colour for a scan-tree node.
 * Directories always get a uniform indigo; files look up by file_type.
 */
export function getNodeColor(node) {
  if (node.is_dir) return FOLDER_COLOR;
  return RICH_TYPE_COLORS[node.file_type] || RICH_TYPE_COLORS.Other;
}
