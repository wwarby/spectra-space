import React from "react";
import { RefreshCw, Check, Info, FolderOpen, Plus, Sparkles, Square, Trash2 } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import useDemoData from "../../../hooks/useDemoData";
import useDuplicateFinder from "../../../hooks/useDuplicateFinder";
import DuplicateGroupList from "../../organisms/DuplicateGroupList/DuplicateGroupList";
import DuplicateActionBar from "../../molecules/DuplicateActionBar/DuplicateActionBar";
import Modal from "../../atoms/Modal/Modal";
import modalStyles from "../../atoms/Modal/Modal.module.css";
import styles from "./DuplicateFinderScreen.module.css";


export default function DuplicateFinderScreen() {
  const {
    scanPath: defaultPath,
    duplicateResults,
    setDuplicateResults,
    setScanState,
    handle: appHandle
  } = useAppStateContext();
  const { useDemoData: isDemoMode, getDemoDuplicates } = useDemoData();

  const {
    scanPath,
    groups,
    totalMatches,
    loading,
    progress,
    selectedPaths,
    successMsg,
    warningMsg,
    showConfirmModal,
    setShowConfirmModal,
    totalSelectedSize,
    totalWastedSpace,
    handle
  } = useDuplicateFinder({
    scanPath: defaultPath,
    duplicateResults,
    onSaveDuplicateResults: setDuplicateResults,
    onTrashPaths: appHandle.trashPaths,
    getDemoDuplicates,
    useDemoData: isDemoMode
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerTop}>
          <div className={styles.pathSelectorContainer}>
            <span className={styles.pathLabel}>{t("in_folder")}:</span>
            <div className={styles.pathSelector}>
              <span className={styles.pathValue} title={scanPath}>
                {scanPath || t("whole_scanned_area_default")}
              </span>
              <button className={styles.selectFolderBtn} onClick={handle.selectFolder}>
                <FolderOpen size={14} />
                <span>{t("select_folder_btn")}</span>
              </button>
            </div>
          </div>
          <div className={styles.headerControls}>
            <button
              className={styles.rescanBtn}
              onClick={handle.rescan}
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
        </div>
        <h1 className={styles.title}>{t("duplicate_finder")}</h1>
        <p className={styles.desc}>{t("duplicate_finder_desc")}</p>
      </div>

      {loading ? (
        <div className={styles.loadingContainer}>
          <RefreshCw size={36} className={styles.spinner} />
          <p className={styles.loadingText}>{t("scanning_disk")}</p>
          <div className={styles.progressTrack}>
            <div 
              className={styles.progressFill} 
              style={{ width: `${Math.round(progress)}%` }} 
            />
          </div>
          <span className={styles.progressPercent}>{Math.round(progress)}%</span>
        </div>
      ) : groups.length === 0 ? (
        <div className={styles.emptyState}>
          <Info size={48} className={styles.emptyIcon} />
          <p>{t("no_duplicates_found")}</p>
        </div>
      ) : (
        <div className={styles.workspace}>
          {successMsg && <div className={styles.successAlert}>{successMsg}</div>}
          {warningMsg && <div className={styles.errorAlert}>{warningMsg}</div>}
          
          <div className={styles.listHeader}>
            <div className={styles.headerControls}>
              <button className={styles.autoSelectBtn} onClick={handle.autoSelect}>
                <Check size={14} />
                <span>{t("smart_select_duplicates")}</span>
              </button>
              <button 
                className={styles.unselectBtn} 
                onClick={handle.unselectAll}
                disabled={selectedPaths.size === 0}
              >
                <Square size={14} />
                <span>{t("unselect_all")}</span>
              </button>
            </div>
            <div className={styles.wastedSpaceBadge}>
              <Sparkles size={14} className={styles.badgeIcon} />
              <span>
                {t("potential_savings")}: <strong>{formatBytes(totalWastedSpace)}</strong>
              </span>
            </div>
          </div>

          <DuplicateGroupList
            groups={groups}
            selectedPaths={selectedPaths}
            onToggleFile={handle.toggleFile}
            onToggleGroup={handle.toggleGroup}
          />

          <DuplicateActionBar
            selectedCount={selectedPaths.size}
            totalSelectedSize={totalSelectedSize}
            totalMatches={totalMatches}
            onClean={handle.requestClean}
          />

          <Modal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)}>
            <div className={modalStyles.header}>
              <div className={modalStyles.logoBox} style={{ background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Trash2 size={36} color="#ef4444" aria-hidden="true" />
              </div>
              <h2 className={modalStyles.title}>{t("confirm_trash_title")}</h2>
            </div>
            <div className={modalStyles.body}>
              <p>
                {t("confirm_delete_duplicates")}
              </p>
            </div>
            <div className={modalStyles.actionRow}>
              <button className={modalStyles.cancelBtn} onClick={() => setShowConfirmModal(false)}>
                {t("cancel")}
              </button>
              <button className={modalStyles.confirmBtn} onClick={handle.executeClean}>
                {t("confirm")}
              </button>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
