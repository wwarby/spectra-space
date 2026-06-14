import React from "react";
import ColumnView from "../../ColumnView/ColumnView";
import DetailsSidebar from "../../DetailsSidebar/DetailsSidebar";
import styles from "./ResultsScreen.module.css";

export default function ResultsScreen({
  navigationPath,
  checkedItems,
  scanResult,
  onColumnSelect,
  onCheckedChange,
  onTriggerTrash
}) {
  return (
    <div className={styles.resultsWorkspace}>
      <div className={styles.workspacePanels}>
        <ColumnView 
          path={navigationPath} 
          checkedItems={checkedItems}
          onSelect={onColumnSelect} 
          onCheckedChange={onCheckedChange}
          onTriggerTrash={onTriggerTrash}
        />

        <DetailsSidebar
          checkedItems={checkedItems}
          scanResult={scanResult}
          onTriggerTrash={onTriggerTrash}
        />
      </div>
    </div>
  );
}
