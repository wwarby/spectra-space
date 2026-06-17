import React from "react";
import { CheckSquare, Square } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes, formatDateShort } from "../../../utils";
import styles from "../../screens/DuplicateFinderScreen/DuplicateFinderScreen.module.css";

export default function DuplicateGroupCard({
  group,
  selectedPaths,
  onToggleFile,
  onToggleGroup,
  style
}) {
  const representative = group.files[0];
  const allChecked = group.files.every(f => selectedPaths.has(f.path));
  const groupWasted = group.size * (group.files.length - 1);

  const handle = {
    groupClick() {
      onToggleGroup(group);
    },
    fileClick(path) {
      onToggleFile(path);
    }
  };

  const fileRows = group.files.map((file, fIdx) => {
    const isSelected = selectedPaths.has(file.path);
    const isOriginal = fIdx === 0 && !isSelected;
    const rowClass = `${styles.fileRow} ${isSelected ? styles.fileRowSelected : ""} ${isOriginal ? styles.originalRow : ""}`;

    return (
      <div
        key={file.path}
        className={rowClass}
        onClick={() => handle.fileClick(file.path)}
      >
        <div className={styles.fileCheckbox}>
          {isSelected ? (
            <CheckSquare size={16} className={styles.checkboxIconChecked} />
          ) : (
            <Square size={16} className={styles.checkboxIcon} />
          )}
        </div>
        <div className={styles.fileDetails}>
          <span className={styles.filePath}>{file.path}</span>
          <span className={styles.fileDate}>{formatDateShort(file.modified)}</span>
        </div>
        {isOriginal && (
          <span className={styles.originalBadge}>{t("keep_original")}</span>
        )}
      </div>
    );
  });

  return (
    <div className={styles.groupCard} style={style}>
      <div className={styles.groupHeader} onClick={handle.groupClick}>
        <div className={styles.groupHeaderCheckbox}>
          {allChecked ? (
            <CheckSquare size={16} className={styles.checkboxIconChecked} />
          ) : (
            <Square size={16} className={styles.checkboxIcon} />
          )}
        </div>
        <div className={styles.groupMetaInfo}>
          <span className={styles.fileName}>{representative.name}</span>
          <span className={styles.groupStats}>
            {group.files.length} {t("copies")} • {formatBytes(group.size)} {t("each")}
          </span>
        </div>
        <div className={styles.groupSavings}>
          {formatBytes(groupWasted)} {t("wasted")}
        </div>
      </div>
      <div className={styles.filesList}>
        {fileRows}
      </div>
    </div>
  );
}
