import React from "react";
import { RefreshCw, Check, Info, FolderOpen, Plus, Sparkles, Square, Trash2 } from "lucide-react";
import { t } from "../../../i18n";
import { formatBytes, invoke } from "../../../utils";
import useAppStateContext from "../../../providers/useAppStateContext";
import useDuplicateFinder, { SIZE_STEPS } from "../../../hooks/useDuplicateFinder";
import DuplicateGroupList from "../../organisms/DuplicateGroupList/DuplicateGroupList";
import DuplicateActionBar from "../../molecules/DuplicateActionBar/DuplicateActionBar";
import ContextMenu from "../../molecules/ContextMenu/ContextMenu";
import Modal from "../../atoms/Modal/Modal";
import Slider from "../../atoms/Slider/Slider";
import modalStyles from "../../atoms/Modal/Modal.module.css";
import styles from "./DuplicateFinderScreen.module.css";

/** Finds duplicate files in a folder and moves chosen copies to the Trash. */
export default function DuplicateFinderScreen() {
  const {
    scanPath: defaultPath,
    duplicateResults,
    setDuplicateResults,
    setScanState,
    setCheckedItems,
    handle: appHandle,
    demoData
  } = useAppStateContext();
  const isDemoMode = demoData.useDemoData;
  const getDemoDuplicates = demoData.getDemoDuplicates;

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
    handle,
    deletePaths,
    minSizeStepIdx,
    setMinSizeStepIdx,
    selectedCount,
    totalFilteredSize,
    filteredFilesCount
  } = useDuplicateFinder({
    scanPath: defaultPath,
    duplicateResults,
    onSaveDuplicateResults: setDuplicateResults,
    onTrashPaths: appHandle.trashPaths,
    getDemoDuplicates,
    useDemoData: isDemoMode
  });

  const [expandedPaths, setExpandedPaths] = React.useState(new Set());
  const [contextMenu, setContextMenu] = React.useState(null); // { x, y, item }
  const [singleFileToTrash, setSingleFileToTrash] = React.useState(null);

  // Sync selected duplicate paths to global checkedItems so top menus and shortcuts work automatically
  const selectedFiles = React.useMemo(() => {
    return Array.from(selectedPaths)
      .filter(path => groups.some(g => g.files.some(f => f.path === path)))
      .map(path => {
        for (const group of groups) {
          const found = group.files.find(f => f.path === path);
          if (found) {
            return {
              path: found.path,
              name: found.name,
              modified: found.modified,
              is_dir: false,
              size: group.size
            };
          }
        }
        return { path, name: path.split("/").pop(), is_dir: false, size: 0 };
      });
  }, [selectedPaths, groups]);

  React.useEffect(() => {
    setCheckedItems(selectedFiles);
    return () => {
      setCheckedItems([]);
    };
  }, [selectedFiles, setCheckedItems]);

  // Handle document click to close context menu
  React.useEffect(() => {
    const handleDocumentClick = () => {
      setContextMenu(null);
    };
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, []);

  // Expose delete trigger to global listeners
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      window.__triggerDuplicateClean = () => {
        handle.requestClean();
      };
    }
    return () => {
      if (typeof window !== "undefined") {
        delete window.__triggerDuplicateClean;
      }
    };
  }, [handle]);

  const handleContextMenu = (file, group, e) => {
    e.preventDefault();
    e.stopPropagation();

    const item = {
      path: file.path,
      name: file.name,
      modified: file.modified,
      is_dir: false,
      size: group.size
    };

    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      item
    });
  };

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
              <button 
                className={styles.selectFolderBtn} 
                onClick={() => {
                  setExpandedPaths(new Set());
                  handle.selectFolder();
                }}
              >
                <FolderOpen size={14} />
                <span>{t("select_folder_btn")}</span>
              </button>
            </div>
          </div>
          <div className={styles.headerControls}>
            {!loading && totalMatches > 0 && (
              <Slider
                min={0}
                max={SIZE_STEPS.length - 1}
                value={minSizeStepIdx}
                onChange={(e) => setMinSizeStepIdx(parseInt(e.target.value, 10))}
                label={
                  <>
                    {t("min_size")}: <strong dir="ltr">{SIZE_STEPS[minSizeStepIdx].label}</strong>
                  </>
                }
              />
            )}

            <button
              className={styles.rescanBtn}
              onClick={() => {
                setExpandedPaths(new Set());
                handle.rescan();
              }}
              title={t("rescan")}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span className={styles.rescanBtnLabel}>{t("rescan")}</span>
            </button>

            <button
              className={styles.newScanBtn}
              onClick={() => {
                setExpandedPaths(new Set());
                setScanState("welcome");
              }}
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
          <p className={styles.loadingText}>
            {progress >= 95 ? t("comparing_files") : t("scanning_disk")}
          </p>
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
          {filteredFilesCount > 0 ? (
            <>
              <p>{t("no_duplicates_above_min_size", { minSize: SIZE_STEPS[minSizeStepIdx].label, count: filteredFilesCount })}</p>
              <button
                className={styles.clearFilterBtn}
                onClick={() => setMinSizeStepIdx(0)}
              >
                {t("clear_filter")}
              </button>
            </>
          ) : (
            <p>{t("no_duplicates_found")}</p>
          )}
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
                disabled={selectedCount === 0}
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
            expandedPaths={expandedPaths}
            onToggleExpandPath={(path, e) => {
              e.stopPropagation();
              setExpandedPaths(prev => {
                const next = new Set(prev);
                if (next.has(path)) {
                  next.delete(path);
                } else {
                  next.add(path);
                }
                return next;
              });
            }}
            onContextMenu={handleContextMenu}
          />

          <DuplicateActionBar
            selectedCount={selectedCount}
            totalSelectedSize={totalSelectedSize}
            totalFilteredSize={totalFilteredSize}
            filteredFilesCount={filteredFilesCount}
            totalMatches={totalMatches}
            onClean={handle.requestClean}
          />

          {contextMenu && (
            <ContextMenu
              x={contextMenu.x}
              y={contextMenu.y}
              item={contextMenu.item}
              // Its Trash item removes only the clicked file, so it must not count the ticked copies
              checkedItems={[contextMenu.item]}
              onClose={() => setContextMenu(null)}
              onOpen={(item) => {
                invoke("open_item", { path: item.path }).catch((err) => {
                  console.error("Failed to open item:", err);
                });
              }}
              onReveal={(item) => {
                invoke("quicklook_item", { paths: [item.path] }).catch((err) => {
                  console.error("Failed to reveal items in Finder:", err);
                });
              }}
              onQuickView={(item) => {
                invoke("quicklook_preview", { path: item.path }).catch((err) => {
                  console.error("Failed to open QuickLook:", err);
                });
              }}
              onCopyPath={(item) => {
                navigator.clipboard.writeText(item.path).catch((err) => {
                  console.error("Failed to copy path:", err);
                });
              }}
              onTrash={(item) => {
                setSingleFileToTrash(item);
              }}
            />
          )}

          <Modal
            isOpen={showConfirmModal || !!singleFileToTrash}
            onClose={() => {
              setShowConfirmModal(false);
              setSingleFileToTrash(null);
            }}
          >
            <div className={modalStyles.header}>
              <div className={modalStyles.logoBox} style={{ background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Trash2 size={36} color="#ef4444" aria-hidden="true" />
              </div>
              <h2 className={modalStyles.title}>{t("confirm_trash_title")}</h2>
            </div>
            <div className={modalStyles.body}>
              <p>
                {singleFileToTrash 
                  ? t("confirm_trash_single", { name: singleFileToTrash.name })
                  : t("confirm_delete_duplicates")}
              </p>
            </div>
            <div className={modalStyles.actionRow}>
              <button
                className={modalStyles.cancelBtn}
                onClick={() => {
                  setShowConfirmModal(false);
                  setSingleFileToTrash(null);
                }}
              >
                {t("cancel")}
              </button>
              <button
                className={modalStyles.confirmBtn}
                onClick={async () => {
                  if (singleFileToTrash) {
                    const path = singleFileToTrash.path;
                    setSingleFileToTrash(null);
                    try {
                      await deletePaths([path]);
                    } catch {
                      // Already handled in deletePaths
                    }
                  } else {
                    handle.executeClean();
                  }
                }}
              >
                {t("confirm")}
              </button>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
