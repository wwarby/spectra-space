import * as Sentry from "@sentry/react";
import { invoke } from "../utils";
import { removePathAndRecalculate, deduplicateCheckedItems, isBlockedPath, shouldShowSternWarning } from "../utils";

/**
 * Re-syncs a navigation path array against an updated tree.
 * Exported as a named export for independent unit-testing.
 *
 * @param {Array} pathArr - Current navigation path (array of tree nodes)
 * @param {object|null} newTree - The new root node after deletion
 * @returns {Array} - Synced path (stops at first missing node)
 */
export function syncPathWithTree(pathArr, newTree) {
  if (!newTree) return [];
  const synced = [newTree];
  let current = newTree;
  for (let i = 1; i < pathArr.length; i++) {
    const nextTarget = pathArr[i];
    const found = current.children?.find(c => c.path === nextTarget.path);
    if (found) {
      synced.push(found);
      current = found;
    } else {
      break;
    }
  }
  return synced;
}

/**
 * Trash operations: trigger, confirm, execute, and batch trash paths.
 *
 * Owns no state — receives all atoms and setters from AppStateProvider.
 */
export default function useTrashActions({
  checkedItems, setCheckedItems,
  scanResult, setScanResult,
  navigationPath, setNavigationPath,
  viewMode,
  // Refs
  homePathRef, modalRef, viewPathsRef,
  scanResultRef, navigationPathRef,
  // External
  demoData, telemetry
}) {
  return {
    triggerTrash: (items = checkedItems) => {
      if (items.length === 0) return;
      const isDemo = demoData.useDemoDataRef.current;
      const home = isDemo ? "/Users/demo-user" : homePathRef.current;
      const hasBlocked = items.some(item => isBlockedPath(item.path, home));
      if (hasBlocked) {
        if (modalRef.current) modalRef.current.open("blocked");
        return;
      }
      if (modalRef.current) modalRef.current.open("trash");
    },

    confirmTrash: () => {
      if (modalRef.current) modalRef.current.close("trash");
      const isDemo = demoData.useDemoDataRef.current;
      const home = isDemo ? "/Users/demo-user" : homePathRef.current;
      const needsSternWarning = checkedItems.some(item => shouldShowSternWarning(item.path, home));
      const skipSaved = localStorage.getItem("spectraspace_skip_stern_warning") === "true";

      if (needsSternWarning && !skipSaved) {
        if (modalRef.current) modalRef.current.open("sternWarning");
      } else {
        // Call executeActualTrash directly — the handle object wires this up
        if (modalRef.current) modalRef.current.close("sternWarning");
        executeActualTrash();
      }
    },

    executeActualTrash,

    trashPaths: async (paths) => {
      if (!paths || paths.length === 0) return;
      try {
        if (!demoData.useDemoDataRef.current || window.__mockTrashInvoke) {
          await invoke("trash_items", { paths });
        }

        let updatedTree = scanResultRef.current;
        if (updatedTree) {
          for (const p of paths) {
            updatedTree = removePathAndRecalculate(updatedTree, p);
          }
          setScanResult(updatedTree);
        }

        if (updatedTree) {
          const syncedNavPath = syncPathWithTree(navigationPathRef.current, updatedTree);
          setNavigationPath(syncedNavPath);
          setCheckedItems(syncedNavPath.length > 0 ? [syncedNavPath[syncedNavPath.length - 1]] : []);

          viewPathsRef.current.column = syncPathWithTree(viewPathsRef.current.column, updatedTree);
          viewPathsRef.current.list = syncPathWithTree(viewPathsRef.current.list, updatedTree);
          viewPathsRef.current.treemap = syncPathWithTree(viewPathsRef.current.treemap, updatedTree);
          viewPathsRef.current.sunburst = syncPathWithTree(viewPathsRef.current.sunburst, updatedTree);

          viewPathsRef.current[viewMode] = syncedNavPath;
        } else {
          setNavigationPath([]);
          setCheckedItems([]);
          viewPathsRef.current = { column: [], list: [], treemap: [], sunburst: [] };
        }
      } catch (err) {
        console.error("Error trashing paths:", err);
        Sentry.captureException(err);
        throw err;
      }
    }
  };

  function performLocalDeletion(itemsToDelete) {
    try {
      let updatedTree = scanResultRef.current || scanResult;

      for (const item of itemsToDelete) {
        updatedTree = removePathAndRecalculate(updatedTree, item.path);
        if (telemetry) telemetry.trackDeletion(item);
      }

      setScanResult(updatedTree);

      const syncedNavPath = syncPathWithTree(navigationPathRef.current || navigationPath, updatedTree);
      setNavigationPath(syncedNavPath);
      setCheckedItems(syncedNavPath.length > 0 ? [syncedNavPath[syncedNavPath.length - 1]] : []);

    } catch (err) {
      console.error("Error updating tree after trash operation:", err);
      Sentry.captureException(err);
    }
  }

  async function executeActualTrash() {
    if (modalRef.current) modalRef.current.close("sternWarning");
    const itemsToDelete = deduplicateCheckedItems(checkedItems);
    if (itemsToDelete.length === 0) return;

    if (!demoData.useDemoDataRef.current || window.__mockTrashInvoke) {
      const paths = itemsToDelete.map(item => item.path);
      try {
        await invoke("trash_items", { paths });
      } catch (err) {
        console.error("Failed to move items to Trash:", err);
        Sentry.captureException(err);
        return;
      }
    }

    performLocalDeletion(itemsToDelete);
  }
}
