import React from "react";
import { Columns, List, LayoutGrid, PieChart, RefreshCw, Plus } from "lucide-react";
import { t } from "../../../i18n";
import useAppStateContext from "../../../providers/useAppStateContext";
import useProStatus from "../../../providers/useProStatus";
import useModal from "../../../providers/useModal";
import ColumnView from "../../organisms/ColumnView/ColumnView";
import ListView from "../../organisms/ListView/ListView";
import TreemapView from "../../organisms/TreemapView/TreemapView";
import SunburstView from "../../organisms/SunburstView/SunburstView";
import DetailsSidebar from "../../organisms/DetailsSidebar/DetailsSidebar";
import styles from "./ResultsScreen.module.css";

export default function ResultsScreen() {
  const {
    navigationPath,
    checkedItems,
    scanResult,
    loadTrigger,
    scanPath,
    viewMode,
    setScanState,
    setCheckedItems,
    handle
  } = useAppStateContext();
  const { isPro } = useProStatus();
  const modal = useModal();

  if (!scanResult) return null;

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
              onClick={() => handle.handleViewModeChange("column")}
              title={t("view_columns")}
              aria-pressed={viewMode === "column"}
            >
              <Columns size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_columns")}</span>
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === "list" ? styles.viewToggleActive : ""}`}
              onClick={() => handle.handleViewModeChange("list")}
              title={t("view_list")}
              aria-pressed={viewMode === "list"}
            >
              <List size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_list")}</span>
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === "treemap" ? styles.viewToggleActive : ""} ${!isPro ? styles.proLockedBtn : ""}`}
              onClick={() => isPro ? handle.handleViewModeChange("treemap") : modal.open("upgrade")}
              title={t("view_treemap")}
              aria-pressed={viewMode === "treemap"}
            >
              <LayoutGrid size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_treemap")}</span>
              {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
            </button>
            <button
              className={`${styles.viewToggleBtn} ${viewMode === "sunburst" ? styles.viewToggleActive : ""} ${!isPro ? styles.proLockedBtn : ""}`}
              onClick={() => isPro ? handle.handleViewModeChange("sunburst") : modal.open("upgrade")}
              title={t("view_sunburst")}
              aria-pressed={viewMode === "sunburst"}
            >
              <PieChart size={14} aria-hidden="true" />
              <span className={styles.viewToggleLabel}>{t("view_sunburst")}</span>
              {!isPro && <span className={styles.proBadgeLabel}>{t("pro_badge")}</span>}
            </button>
          </div>

          <button
            className={styles.rescanBtn}
            onClick={() => handle.startScanWithPath(scanPath)}
            title={t("rescan")}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span className={styles.rescanBtnLabel}>{t("rescan")}</span>
          </button>

          <button
            className={styles.newScanBtn}
            onClick={() => setScanState("welcome")}
            title={t("new_scan")}
          >
            <Plus size={14} aria-hidden="true" />
            <span className={styles.newScanBtnLabel}>{t("new_scan")}</span>
          </button>
        </div>

        <div className={styles.viewContent}>
          {viewMode === "column" && (
            <ColumnView
              path={navigationPath}
              checkedItems={checkedItems}
              onSelect={handle.columnSelect}
              onCheckedChange={setCheckedItems}
              onTriggerTrash={handle.triggerTrash}
            />
          )}
          {viewMode === "list" && (
            <ListView
              currentNode={currentNode}
              navigationPath={navigationPath}
              checkedItems={checkedItems}
              onSelect={handle.columnSelect}
              onCheckedChange={setCheckedItems}
              onNavigateToDepth={handle.navigateToDepth}
              onTriggerTrash={handle.triggerTrash}
            />
          )}
          {viewMode === "treemap" && (
            <TreemapView
              currentNode={currentNode}
              navigationPath={navigationPath}
              checkedItems={checkedItems}
              onSelect={handle.columnSelect}
              onCheckedChange={setCheckedItems}
              onNavigateToDepth={handle.navigateToDepth}
              onTriggerTrash={handle.triggerTrash}
            />
          )}
          {viewMode === "sunburst" && (
            <SunburstView
              currentNode={currentNode}
              navigationPath={navigationPath}
              checkedItems={checkedItems}
              loadTrigger={loadTrigger}
              onSelect={handle.columnSelect}
              onCheckedChange={setCheckedItems}
              onNavigateToDepth={handle.navigateToDepth}
              onTriggerTrash={handle.triggerTrash}
            />
          )}
        </div>
      </div>

      <DetailsSidebar
        checkedItems={checkedItems}
        scanResult={scanResult}
        onTriggerTrash={handle.triggerTrash}
        hideDeleteBtn={viewMode !== "column" && viewMode !== "list"}
      />
    </div>
  );
}
