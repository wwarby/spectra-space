import { useState, useEffect, useCallback, useMemo } from "react";
import * as Sentry from "@sentry/react";
import { invoke, isPathUndeletable } from "../utils";
import { t } from "../i18n";

export const SIZE_STEPS = [
  { label: "0 B", value: 0 },
  { label: "1 MB", value: 1000 * 1000 },
  { label: "10 MB", value: 10 * 1000 * 1000 },
  { label: "25 MB", value: 25 * 1000 * 1000 },
  { label: "50 MB", value: 50 * 1000 * 1000 },
  { label: "100 MB", value: 100 * 1000 * 1000 },
  { label: "250 MB", value: 250 * 1000 * 1000 },
  { label: "500 MB", value: 500 * 1000 * 1000 },
  { label: "1 GB", value: 1000 * 1000 * 1000 },
  { label: "2.5 GB", value: 2.5 * 1000 * 1000 * 1000 },
  { label: "5 GB", value: 5 * 1000 * 1000 * 1000 },
  { label: "10 GB", value: 10 * 1000 * 1000 * 1000 }
];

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
  useDemoData,
  isSandboxed
}) {
  const [scanPath, setScanPath] = useState(initialScanPath || "");
  const [rawGroups, setRawGroups] = useState([]);
  const [minSizeStepIdx, setMinSizeStepIdxState] = useState(() => {
    const saved = localStorage.getItem("spectra-space-dup-min-size-idx");
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed < SIZE_STEPS.length) {
        return parsed;
      }
    }
    return 2; // Default to 10MB (index 2)
  });

  const setMinSizeStepIdx = (idx) => {
    setMinSizeStepIdxState(idx);
    localStorage.setItem("spectra-space-dup-min-size-idx", idx.toString());
  };
  const [totalMatches, setTotalMatches] = useState(0);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [selectedPaths, setSelectedPaths] = useState(new Set());
  const [successMsg, setSuccessMsg] = useState("");
  const [warningMsg, setWarningMsg] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Auto-select all but the first file in each group
  const autoSelect = useCallback((groupList) => {
    setSelectedPaths(prev => {
      const initialSelected = new Set(prev);
      groupList.forEach(group => {
        group.files.slice(1).forEach(file => {
          if (!isPathUndeletable(file.path, isSandboxed)) {
            initialSelected.add(file.path);
          }
        });
      });
      return initialSelected;
    });
  }, [isSandboxed]);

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
      setRawGroups(mockGroups);
      autoSelect(mockGroups);
      setLoading(false);
      return;
    }

    try {
      const result = await invoke("get_duplicate_files", { path: path || null });
      clearInterval(interval);
      setProgress(100);
      await new Promise((resolve) => setTimeout(resolve, 250));

      const rawGroupsResult = result || [];
      setTotalMatches(rawGroupsResult.length);
      const limited = rawGroupsResult.slice(0, 200);
      setRawGroups(limited);
      autoSelect(limited);
    } catch (err) {
      clearInterval(interval);
      console.error("Failed to load duplicates:", err);
      Sentry.captureException(err);
    } finally {
      setLoading(false);
    }
  }, [scanPath, useDemoData, getDemoDuplicates, autoSelect]);



  // Restore cached results or load fresh
  useEffect(() => {
    if (duplicateResults && duplicateResults.path === scanPath) {
      setRawGroups(duplicateResults.groups);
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
    if (!loading && rawGroups.length > 0 && onSaveDuplicateResults) {
      onSaveDuplicateResults({
        path: scanPath,
        groups: rawGroups,
        totalMatches,
        selectedPaths
      });
    }
  }, [loading, scanPath, rawGroups, totalMatches, selectedPaths, onSaveDuplicateResults]);

  const deletePaths = async (pathsToClean) => {
    if (useDemoData) {
      if (typeof window !== "undefined" && window.__mockTrashInvoke) {
        try {
          await onTrashPaths(pathsToClean);
        } catch (err) {
          setWarningMsg(t("err_deleting_items") || "Failed to delete duplicate files.");
          return false;
        }
      }
      setRawGroups((prevGroups) => {
        const updated = prevGroups.map(group => {
          const remainingFiles = group.files.filter(f => !pathsToClean.includes(f.path));
          return { ...group, files: remainingFiles };
        }).filter(group => group.files.length > 1);

        setTotalMatches(updated.length);
        return updated;
      });

      setSelectedPaths((prev) => {
        const next = new Set(prev);
        pathsToClean.forEach(p => next.delete(p));
        return next;
      });
      return true;
    }

    try {
      await onTrashPaths(pathsToClean);
      setSelectedPaths((prev) => {
        const next = new Set(prev);
        pathsToClean.forEach(p => next.delete(p));
        return next;
      });
      await loadDuplicates();
      return true;
    } catch (err) {
      console.error("Duplicate cleanup failed:", err);
      Sentry.captureException(err);
      setWarningMsg(t("err_deleting_items") || "Failed to delete duplicate files.");
      return false;
    }
  };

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
        if (!isPathUndeletable(path, isSandboxed)) {
          next.add(path);
        }
      }
      setSelectedPaths(next);
    },

    toggleGroup: (group) => {
      setWarningMsg("");
      const deletablePaths = group.files
        .filter(f => !isPathUndeletable(f.path, isSandboxed))
        .map(f => f.path);

      if (deletablePaths.length === 0) return;

      const allDeletableSelected = deletablePaths.every(p => selectedPaths.has(p));

      const next = new Set(selectedPaths);
      if (allDeletableSelected) {
        deletablePaths.forEach(p => next.delete(p));
      } else {
        deletablePaths.forEach(p => next.add(p));
      }
      setSelectedPaths(next);
    },

    autoSelect: () => {
      setWarningMsg("");
      const minSize = SIZE_STEPS[minSizeStepIdx].value;
      const filtered = rawGroups.filter((g) => g.size >= minSize);
      autoSelect(filtered);
    },

    unselectAll: () => {
      setWarningMsg("");
      const minSize = SIZE_STEPS[minSizeStepIdx].value;
      const filtered = rawGroups.filter((g) => g.size >= minSize);
      const next = new Set(selectedPaths);
      filtered.forEach(g => {
        g.files.forEach(f => {
          next.delete(f.path);
        });
      });
      setSelectedPaths(next);
    },

    requestClean: () => {
      const minSize = SIZE_STEPS[minSizeStepIdx].value;
      const filtered = rawGroups.filter((g) => g.size >= minSize);
      const visiblePaths = Array.from(selectedPaths).filter(path =>
        filtered.some(g => g.files.some(f => f.path === path))
      );
      if (visiblePaths.length === 0) return;
      setWarningMsg("");

      // Safety: prevent deleting ALL copies in any group
      let deletesAllInGroup = false;
      for (const group of filtered) {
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
      const minSize = SIZE_STEPS[minSizeStepIdx].value;
      const filtered = rawGroups.filter((g) => g.size >= minSize);
      const visiblePaths = Array.from(selectedPaths).filter(path =>
        filtered.some(g => g.files.some(f => f.path === path))
      );
      const success = await deletePaths(visiblePaths);
      if (success) {
        setSuccessMsg(t("duplicates_reclaimed_msg"));
        setTimeout(() => setSuccessMsg(""), 4000);
      }
    },

    rescan: () => loadDuplicates()
  };

  // Compute derived values
  const minSize = SIZE_STEPS[minSizeStepIdx].value;
  const groups = useMemo(() => {
    return rawGroups.filter((g) => g.size >= minSize);
  }, [rawGroups, minSize]);

  const selectedCount = Array.from(selectedPaths).filter(path =>
    groups.some(g => g.files.some(f => f.path === path))
  ).length;

  const totalFilteredSize = rawGroups
    .filter(g => g.size < minSize)
    .reduce((acc, g) => acc + (g.size * g.files.length), 0);

  const filteredFilesCount = rawGroups
    .filter(g => g.size < minSize)
    .reduce((acc, g) => acc + g.files.length, 0);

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
    setSelectedPaths,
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
  };
}
