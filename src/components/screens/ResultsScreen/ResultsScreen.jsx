import React, { useState } from "react";
import { Columns, List, LayoutGrid, PieChart } from "lucide-react";
import { t } from "../../../i18n";
import ColumnView from "../../ColumnView/ColumnView";
import ListView from "../../ListView/ListView";
import TreemapView from "../../TreemapView/TreemapView";
import SunburstView from "../../SunburstView/SunburstView";
import DetailsSidebar from "../../DetailsSidebar/DetailsSidebar";
import styles from "./ResultsScreen.module.css";

export default function ResultsScreen({
  navigationPath,
  checkedItems,
  scanResult,
  loadTrigger,
  onColumnSelect,
  onCheckedChange,
  onTriggerTrash,
  onNavigateToDepth
}) {
  const [viewMode, setViewMode] = useState("column");

  // For treemap, we need the deepest directory in the path
  // If the last item is a file, go one level up to its parent directory
  let currentNode = scanResult;
  if (navigationPath.length > 0) {
    const last = navigationPath[navigationPath.length - 1];
    if (last.is_dir) {
      currentNode = last;
    } else if (navigationPath.length > 1) {
      currentNode = navigationPath[navigationPath.length - 2];
    }
  }

  return (
    <div className={styles.resultsWorkspace}>
      <div className={styles.mainViewArea}>
        {/* View mode toggle */}
        <div className={styles.viewToggleBar}>
          <div className={styles.viewToggle}>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === "column" ? styles.viewToggleActive : ""}`}
              onClick={() => setViewMode("column")}
              title={t("view_columns")}
              aria-pressed={viewMode === "column"}
            >
              <Columns size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_columns")}</span>
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === "list" ? styles.viewToggleActive : ""}`}
              onClick={() => setViewMode("list")}
              title={t("view_list")}
              aria-pressed={viewMode === "list"}
            >
              <List size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_list")}</span>
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === "treemap" ? styles.viewToggleActive : ""}`}
              onClick={() => setViewMode("treemap")}
              title={t("view_treemap")}
              aria-pressed={viewMode === "treemap"}
            >
              <LayoutGrid size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_treemap")}</span>
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === "sunburst" ? styles.viewToggleActive : ""}`}
              onClick={() => setViewMode("sunburst")}
              title={t("view_sunburst")}
              aria-pressed={viewMode === "sunburst"}
            >
              <PieChart size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_sunburst")}</span>
            </button>
          </div>
        </div>

        <div className={styles.viewContent}>
          {viewMode === "column" && (
            <ColumnView
              path={navigationPath}
              checkedItems={checkedItems}
              onSelect={onColumnSelect}
              onCheckedChange={onCheckedChange}
              onTriggerTrash={onTriggerTrash}
            />
          )}
          {viewMode === "list" && (
            <ListView
              currentNode={currentNode}
              navigationPath={navigationPath}
              checkedItems={checkedItems}
              onSelect={onColumnSelect}
              onCheckedChange={onCheckedChange}
              onNavigateToDepth={onNavigateToDepth}
              onTriggerTrash={onTriggerTrash}
            />
          )}
          {viewMode === "treemap" && (
            <TreemapView
              currentNode={currentNode}
              navigationPath={navigationPath}
              checkedItems={checkedItems}
              onSelect={onColumnSelect}
              onCheckedChange={onCheckedChange}
              onNavigateToDepth={onNavigateToDepth}
              onTriggerTrash={onTriggerTrash}
            />
          )}
          {viewMode === "sunburst" && (
            <SunburstView
              currentNode={currentNode}
              navigationPath={navigationPath}
              checkedItems={checkedItems}
              loadTrigger={loadTrigger}
              onSelect={onColumnSelect}
              onCheckedChange={onCheckedChange}
              onNavigateToDepth={onNavigateToDepth}
              onTriggerTrash={onTriggerTrash}
            />
          )}
        </div>
      </div>

      <DetailsSidebar
        checkedItems={checkedItems}
        scanResult={scanResult}
        onTriggerTrash={onTriggerTrash}
        hideDeleteBtn={viewMode !== "column" && viewMode !== "list"}
      />
    </div>
  );
}
