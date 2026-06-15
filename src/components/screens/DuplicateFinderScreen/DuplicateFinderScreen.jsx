import React, { useState, useEffect } from "react";
import { ChevronLeft, Trash2, RefreshCw, CheckSquare, Square, Check, Info } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { t } from "../../../i18n";
import styles from "./DuplicateFinderScreen.module.css";

export default function DuplicateFinderScreen({ onBack, onTrashPaths }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPaths, setSelectedPaths] = useState(new Set());
  const [successMsg, setSuccessMsg] = useState("");
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(600);
  const containerRef = React.useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      setContainerHeight(containerRef.current.clientHeight);
      
      const observer = new ResizeObserver((entries) => {
        for (let entry of entries) {
          setContainerHeight(entry.contentRect.height);
        }
      });
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, [loading, groups]);

  const handleScroll = (e) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  const loadDuplicates = async () => {
    setLoading(true);
    try {
      const result = await invoke("get_duplicate_files");
      setGroups(result || []);
      
      // Auto-select all but the first file in each group
      const initialSelected = new Set();
      if (result) {
        result.forEach(group => {
          group.files.slice(1).forEach(file => {
            initialSelected.add(file.path);
          });
        });
      }
      setSelectedPaths(initialSelected);
    } catch (err) {
      console.error("Failed to load duplicates:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDuplicates();
  }, []);

  const handleToggleFile = (path) => {
    const next = new Set(selectedPaths);
    if (next.has(path)) {
      next.delete(path);
    } else {
      next.add(path);
    }
    setSelectedPaths(next);
  };

  const handleToggleGroup = (group) => {
    const groupPaths = group.files.map(f => f.path);
    const allSelected = groupPaths.every(p => selectedPaths.has(p));
    
    const next = new Set(selectedPaths);
    if (allSelected) {
      // Uncheck all in group
      groupPaths.forEach(p => next.delete(p));
    } else {
      // Check all in group
      groupPaths.forEach(p => next.add(p));
    }
    setSelectedPaths(next);
  };

  const handleAutoSelect = () => {
    // Select all but the first file in each group
    const next = new Set();
    groups.forEach(group => {
      group.files.slice(1).forEach(file => {
        next.add(file.path);
      });
    });
    setSelectedPaths(next);
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const formatDate = (timestampSec) => {
    if (!timestampSec) return "";
    const date = new Date(timestampSec * 1000);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  const handleClean = async () => {
    if (selectedPaths.size === 0) return;
    
    // Safety check: ensure we aren't deleting ALL copies in a group
    let deletesAllInGroup = false;
    for (const group of groups) {
      const allSelected = group.files.every(f => selectedPaths.has(f.path));
      if (allSelected) {
        deletesAllInGroup = true;
        break;
      }
    }

    if (deletesAllInGroup) {
      alert("Warning: You have selected ALL copies of a file in one or more groups. Please leave at least one copy unchecked so your files are not completely deleted.");
      return;
    }

    const confirmMsg = t("confirm_delete_duplicates");
    const confirmClean = window.confirm(confirmMsg);
    if (!confirmClean) return;

    const pathsToClean = Array.from(selectedPaths);
    try {
      await onTrashPaths(pathsToClean);
      setSuccessMsg(t("duplicates_reclaimed_msg"));
      setSelectedPaths(new Set());
      await loadDuplicates();
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error("Duplicate cleanup failed:", err);
    }
  };

  const totalSelectedSize = groups.reduce((acc, group) => {
    const selectedCountInGroup = group.files.filter(f => selectedPaths.has(f.path)).length;
    return acc + (selectedCountInGroup * group.size);
  }, 0);

  const totalWastedSpace = groups.reduce((acc, group) => {
    return acc + (group.size * (group.files.len - 1 || group.files.length - 1));
  }, 0);

  const groupHeights = groups.map(group => 56 + group.files.length * 52 + 2);
  const groupOffsets = [];
  let currentOffset = 0;
  for (let i = 0; i < groups.length; i++) {
    groupOffsets.push(currentOffset);
    currentOffset += groupHeights[i] + 16;
  }
  const totalHeight = currentOffset > 0 ? currentOffset - 16 : 0;

  let startIndex = 0;
  let endIndex = groups.length - 1;

  if (groups.length > 0) {
    let start = 0;
    let end = groups.length - 1;
    while (start <= end) {
      const mid = Math.floor((start + end) / 2);
      if (groupOffsets[mid] + groupHeights[mid] > scrollTop) {
        startIndex = mid;
        end = mid - 1;
      } else {
        start = mid + 1;
      }
    }

    start = startIndex;
    end = groups.length - 1;
    while (start <= end) {
      const mid = Math.floor((start + end) / 2);
      if (groupOffsets[mid] > scrollTop + containerHeight) {
        endIndex = mid;
        end = mid - 1;
      } else {
        start = mid + 1;
      }
    }
  }

  const overscan = 5;
  const visibleStart = Math.max(0, startIndex - overscan);
  const visibleEnd = Math.min(groups.length - 1, endIndex + overscan);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={onBack} title={t("back")}>
          <ChevronLeft size={20} />
          <span>{t("back")}</span>
        </button>
        <h1 className={styles.title}>{t("duplicate_finder")}</h1>
        <p className={styles.desc}>{t("duplicate_finder_desc")}</p>
      </div>

      {loading ? (
        <div className={styles.loadingContainer}>
          <RefreshCw size={32} className={styles.spinner} />
          <p>{t("scanning_disk")}</p>
        </div>
      ) : groups.length === 0 ? (
        <div className={styles.emptyState}>
          <Info size={48} className={styles.emptyIcon} />
          <p>{t("no_duplicates_found")}</p>
        </div>
      ) : (
        <div className={styles.workspace}>
          {successMsg && <div className={styles.successAlert}>{successMsg}</div>}
          
          <div className={styles.listHeader}>
            <button className={styles.autoSelectBtn} onClick={handleAutoSelect}>
              <Check size={14} />
              <span>Smart Select Duplicates</span>
            </button>
            <span className={styles.wastedSpaceLabel}>
              Total potential savings: <strong>{formatSize(totalWastedSpace)}</strong>
            </span>
          </div>

          <div 
            ref={containerRef}
            className={styles.groupsList}
            onScroll={handleScroll}
          >
            <div style={{ height: totalHeight, position: "relative", width: "100%" }}>
              {groups.slice(visibleStart, visibleEnd + 1).map((group, idx) => {
                const gIdx = visibleStart + idx;
                const top = groupOffsets[gIdx];
                const height = groupHeights[gIdx];
                const groupWasted = group.size * (group.files.length - 1);
                const allChecked = group.files.every(f => selectedPaths.has(f.path));
                const representative = group.files[0];

                return (
                  <div 
                    key={representative.path || gIdx} 
                    className={styles.groupCard}
                    style={{
                      position: "absolute",
                      top,
                      left: 0,
                      right: 0,
                      height,
                      boxSizing: "border-box"
                    }}
                  >
                    <div className={styles.groupHeader} onClick={() => handleToggleGroup(group)}>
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
                          {group.files.length} copies • {formatSize(group.size)} each
                        </span>
                      </div>
                      <div className={styles.groupSavings}>
                        {formatSize(groupWasted)} wasted
                      </div>
                    </div>

                    <div className={styles.filesList}>
                      {group.files.map((file, fIdx) => (
                        <div
                          key={file.path}
                          className={`${styles.fileRow} ${selectedPaths.has(file.path) ? styles.fileRowSelected : ""} ${fIdx === 0 && !selectedPaths.has(file.path) ? styles.originalRow : ""}`}
                          onClick={() => handleToggleFile(file.path)}
                        >
                          <div className={styles.fileCheckbox}>
                            {selectedPaths.has(file.path) ? (
                              <CheckSquare size={16} className={styles.checkboxIconChecked} />
                            ) : (
                              <Square size={16} className={styles.checkboxIcon} />
                            )}
                          </div>
                          <div className={styles.fileDetails}>
                            <span className={styles.filePath}>{file.path}</span>
                            <span className={styles.fileDate}>{formatDate(file.modified)}</span>
                          </div>
                          {fIdx === 0 && !selectedPaths.has(file.path) && (
                            <span className={styles.originalBadge}>Keep Original</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.actionBar}>
            <div className={styles.actionStats}>
              <span>Selected to remove: <strong>{selectedPaths.size} files</strong></span>
              <span>Reclaimable space: <strong>{formatSize(totalSelectedSize)}</strong></span>
            </div>
            <button
              className={styles.cleanBtn}
              onClick={handleClean}
              disabled={selectedPaths.size === 0}
            >
              <Trash2 size={16} />
              <span>{t("clean_selected")}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
