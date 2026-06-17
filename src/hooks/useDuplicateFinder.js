import { useState, useEffect, useCallback } from "react";
import * as Sentry from "@sentry/react";
import { invoke } from "../utils";
import { t } from "../i18n";

/**
 * Hook managing duplicate finder scanning, selection, and cleaning logic.
 *
 * Consumers provide data-source callbacks so they never know whether data
 * is real or demo — the parent wires the appropriate source.
 */
export default function useDuplicateFinder({
  scanPath: initialScanPath,
  duplicateResults,
  onSaveDuplicateResults,
  onTrashPaths,
  getDemoDuplicates,
  useDemoData
}) {
  const [scanPath, setScanPath] = useState(initialScanPath || "");
  const [groups, setGroups] = useState([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [selectedPaths, setSelectedPaths] = useState(new Set());
  const [successMsg, setSuccessMsg] = useState("");
  const [warningMsg, setWarningMsg] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const loadDuplicates = useCallback(async (path = scanPath) => {
    setLoading(true);
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          return prev + 0.5 > 98 ? 98 : prev + 0.5;
        }
        const step = (100 - prev) * 0.15;
        return Math.min(90, prev + step);
      });
    }, 100);

    if (useDemoData) {
      clearInterval(interval);
      setProgress(100);
      await new Promise((resolve) => setTimeout(resolve, 300));

      const mockGroups = getDemoDuplicates();
      setTotalMatches(mockGroups.length);
      setGroups(mockGroups);
      autoSelect(mockGroups);
      setLoading(false);
      return;
    }

    try {
      const result = await invoke("get_duplicate_files", { path: path || null });
      clearInterval(interval);
      setProgress(100);
      await new Promise((resolve) => setTimeout(resolve, 250));

      const rawGroups = result || [];
      setTotalMatches(rawGroups.length);
      const limited = rawGroups.slice(0, 200);
      setGroups(limited);
      autoSelect(limited);
    } catch (err) {
      clearInterval(interval);
      console.error("Failed to load duplicates:", err);
      Sentry.captureException(err);
    } finally {
      setLoading(false);
    }
  }, [scanPath, useDemoData, getDemoDuplicates]);

  // Auto-select all but the first file in each group
  function autoSelect(groupList) {
    const initialSelected = new Set();
    groupList.forEach(group => {
      group.files.slice(1).forEach(file => {
        initialSelected.add(file.path);
      });
    });
    setSelectedPaths(initialSelected);
  }

  // Restore cached results or load fresh
  useEffect(() => {
    if (duplicateResults && duplicateResults.path === scanPath) {
      setGroups(duplicateResults.groups);
      setTotalMatches(duplicateResults.totalMatches);
      setSelectedPaths(duplicateResults.selectedPaths);
      setLoading(false);
    } else {
      loadDuplicates(scanPath);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanPath]);

  // Persist results for navigation back
  useEffect(() => {
    if (!loading && groups.length > 0 && onSaveDuplicateResults) {
      onSaveDuplicateResults({
        path: scanPath,
        groups,
        totalMatches,
        selectedPaths
      });
    }
  }, [loading, scanPath, groups, totalMatches, selectedPaths, onSaveDuplicateResults]);

  const handle = {
    selectFolder: async () => {
      try {
        const path = await invoke("select_directory", { defaultPath: scanPath || null });
        if (path) {
          setScanPath(path);
        }
      } catch (err) {
        console.error("Failed to select folder:", err);
        Sentry.captureException(err);
      }
    },

    toggleFile: (path) => {
      setWarningMsg("");
      const next = new Set(selectedPaths);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      setSelectedPaths(next);
    },

    toggleGroup: (group) => {
      setWarningMsg("");
      const groupPaths = group.files.map(f => f.path);
      const allSelected = groupPaths.every(p => selectedPaths.has(p));

      const next = new Set(selectedPaths);
      if (allSelected) {
        groupPaths.forEach(p => next.delete(p));
      } else {
        groupPaths.forEach(p => next.add(p));
      }
      setSelectedPaths(next);
    },

    autoSelect: () => {
      setWarningMsg("");
      autoSelect(groups);
    },

    unselectAll: () => {
      setSelectedPaths(new Set());
      setWarningMsg("");
    },

    requestClean: () => {
      if (selectedPaths.size === 0) return;
      setWarningMsg("");

      // Safety: prevent deleting ALL copies in any group
      let deletesAllInGroup = false;
      for (const group of groups) {
        const allSelected = group.files.every(f => selectedPaths.has(f.path));
        if (allSelected) {
          deletesAllInGroup = true;
          break;
        }
      }

      if (deletesAllInGroup) {
        setWarningMsg(t("warning_all_copies_selected"));
        return;
      }

      setShowConfirmModal(true);
    },

    executeClean: async () => {
      setShowConfirmModal(false);
      const pathsToClean = Array.from(selectedPaths);

      if (useDemoData) {
        setGroups((prevGroups) => {
          const updated = prevGroups.map(group => {
            const remainingFiles = group.files.filter(f => !selectedPaths.has(f.path));
            return { ...group, files: remainingFiles };
          }).filter(group => group.files.length > 1);

          setTotalMatches(updated.length);
          return updated;
        });

        setSuccessMsg(t("duplicates_reclaimed_msg"));
        setSelectedPaths(new Set());
        setTimeout(() => setSuccessMsg(""), 4000);
        return;
      }

      try {
        await onTrashPaths(pathsToClean);
        setSuccessMsg(t("duplicates_reclaimed_msg"));
        setSelectedPaths(new Set());
        await loadDuplicates();
        setTimeout(() => setSuccessMsg(""), 4000);
      } catch (err) {
        console.error("Duplicate cleanup failed:", err);
        Sentry.captureException(err);
      }
    },

    rescan: () => loadDuplicates()
  };

  // Compute derived values
  const totalSelectedSize = groups.reduce((acc, group) => {
    const selectedCountInGroup = group.files.filter(f => selectedPaths.has(f.path)).length;
    return acc + (selectedCountInGroup * group.size);
  }, 0);

  const totalWastedSpace = groups.reduce((acc, group) => {
    return acc + (group.size * (group.files.length - 1));
  }, 0);

  return {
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
  };
}
