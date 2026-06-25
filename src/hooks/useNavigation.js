import { useCallback } from "react";
import * as Sentry from "@sentry/react";
import { invoke } from "../utils";

/**
 * Navigation, selection, view-mode switching, and lazy directory loading.
 *
 * Owns no state — receives all state atoms and setters from AppStateProvider.
 */
export default function useNavigation({
  navigationPath, setNavigationPath,
  setCheckedItems,
  scanResult, setScanResult,
  setScanPath,
  viewMode, setViewMode,
  setLoadTrigger,
  setScanState,
  // Refs
  viewPathsRef, scanStateRef, scanResultRef,
  checkedItemsRef, navigationPathRef, pendingLoadsRef
}) {
  // --- Lazy directory loading ---
  const loadDirectory = useCallback((item) => {
    if (item.children !== null) {
      return Promise.resolve(item.children);
    }
    if (pendingLoadsRef.current.has(item.path)) {
      return pendingLoadsRef.current.get(item.path);
    }
    const promise = invoke("get_directory_children", { path: item.path })
      .then(loaded => {
        item.children = loaded;
        pendingLoadsRef.current.delete(item.path);
        setLoadTrigger(prev => prev + 1);
        return loaded;
      })
      .catch(err => {
        pendingLoadsRef.current.delete(item.path);
        throw err;
      });
    pendingLoadsRef.current.set(item.path, promise);
    return promise;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const eagerLoadChildrenOf = useCallback((node) => {
    if (node && node.children) {
      for (const child of node.children) {
        if (child.is_dir && child.children === null) {
          loadDirectory(child).catch(() => {});
        }
      }
    }
  }, [loadDirectory]);

  // --- Initialise scan result state after scan or demo ---
  function initScanResultState(tree) {
    setScanResult(tree);
    setNavigationPath([tree]);
    setCheckedItems([tree]);
    viewPathsRef.current = {
      column: [tree],
      list: [tree],
      treemap: [tree],
      sunburst: [tree]
    };
  }

  // --- Clear all scan state ---
  function clearState() {
    pendingLoadsRef.current.clear();
    setScanResult(null);
    setNavigationPath([]);
    setCheckedItems([]);
    viewPathsRef.current = { column: [], list: [], treemap: [], sunburst: [] };
    setScanPath("");
    setScanState("welcome");
  }

  // --- Action handlers ---
  function navigateToDepth(depth) {
    const newPath = navigationPath.slice(0, depth + 1);
    setNavigationPath(newPath);
    setCheckedItems([newPath[newPath.length - 1]]);
    viewPathsRef.current[viewMode] = newPath;
  }

  async function columnSelect(colIdx, item) {
    if (!item) {
      const newPath = navigationPath.slice(0, colIdx + 1);
      setNavigationPath(newPath);
      viewPathsRef.current[viewMode] = newPath;
      return;
    }
    if (item.is_dir && item.children === null) {
      try {
        await loadDirectory(item);
      } catch (err) {
        console.error("Failed to load directory children:", err);
        Sentry.captureException(err);
      }
    }
    const newPath = navigationPath.slice(0, colIdx + 1);
    newPath.push(item);
    setNavigationPath(newPath);
    setCheckedItems([item]);
    viewPathsRef.current[viewMode] = newPath;
    eagerLoadChildrenOf(item);
  }

  function selectAllInActiveColumn() {
    if (scanStateRef.current !== "results" || !scanResultRef.current) return;
    const navPath = navigationPathRef.current;
    const items = checkedItemsRef.current;
    if (navPath.length === 0) return;

    let targetColIdx = 0;
    if (items.length > 0) {
      for (let i = navPath.length - 1; i >= 0; i--) {
        const node = navPath[i];
        if (node.is_dir && node.children && node.children.some(c => items.some(x => x.path === c.path))) {
          targetColIdx = i;
          break;
        }
      }
    } else {
      const lastNode = navPath[navPath.length - 1];
      targetColIdx = lastNode.is_dir ? navPath.length - 1 : Math.max(0, navPath.length - 2);
    }

    const targetNode = navPath[targetColIdx];
    if (targetNode && targetNode.is_dir && targetNode.children) {
      setCheckedItems(targetNode.children);
      const newPath = navPath.slice(0, targetColIdx + 1);
      setNavigationPath(newPath);
      viewPathsRef.current[viewMode] = newPath;
    }
  }

  function handleViewModeChange(newMode) {
    if (newMode === viewMode) return;

    viewPathsRef.current[viewMode] = navigationPath;

    // Sync treemap and sunburst paths
    if (viewMode === "treemap" || viewMode === "sunburst") {
      const sharedPath = viewPathsRef.current[viewMode];
      viewPathsRef.current.treemap = sharedPath;
      viewPathsRef.current.sunburst = sharedPath;
    }

    let savedPath = viewPathsRef.current[newMode] && viewPathsRef.current[newMode].length > 0
      ? viewPathsRef.current[newMode]
      : (scanResult ? [scanResult] : []);

    if (newMode === "list") {
      savedPath = scanResult ? [scanResult] : [];
      viewPathsRef.current["list"] = savedPath;
    }

    setNavigationPath(savedPath);
    if (savedPath.length > 0) {
      setCheckedItems([savedPath[savedPath.length - 1]]);
    } else {
      setCheckedItems([]);
    }

    setViewMode(newMode);
  }

  return {
    columnSelect,
    navigateToDepth,
    selectAllInActiveColumn,
    handleViewModeChange,
    // Helpers exposed for other hooks
    loadDirectory,
    eagerLoadChildrenOf,
    initScanResultState,
    clearState
  };
}
