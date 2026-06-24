import { useEffect } from "react";
import * as Sentry from "@sentry/react";
import { invoke, isPathUndeletable } from "../utils";

export default function useKeyboardShortcuts({ appState }) {
  const {
    scanState,
    checkedItems,
    navigationPath,
    scanResult,
    viewMode,
    isSandboxed,
    handle,
  } = appState;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        document.activeElement &&
        (document.activeElement.tagName === "INPUT" ||
          document.activeElement.tagName === "TEXTAREA" ||
          document.activeElement.isContentEditable)
      ) {
        return;
      }

      if (e.code === "Space" || e.key === " ") {
        if (scanState === "results" && checkedItems.length === 1) {
          e.preventDefault();
          const targetItem = checkedItems[0];
          if (targetItem.path !== "/[System Overhead]") {
            invoke("quicklook_preview", { path: targetItem.path }).catch(
              (err) => {
                console.error("Failed to run QuickLook:", err);
                Sentry.captureException(err);
              }
            );
          }
        }
        return;
      }

      if (e.key === "Backspace" || e.key === "Delete") {
        const state = scanState;
        const items = checkedItems;

        if ((state === "results" || state === "duplicate-finder") && items.length > 0) {
          const isMulti = items.length > 1;
          const hasUndeletable = items.some((x) => isPathUndeletable(x.path, isSandboxed));
          const isSingleUndeletable = !isMulti && isPathUndeletable(items[0].path, isSandboxed);

          if (isSingleUndeletable) {
            e.preventDefault();
            invoke("quicklook_item", { paths: [items[0].path] }).catch((err) => {
              console.error("Failed to reveal item in Finder:", err);
              Sentry.captureException(err);
            });
            return;
          }

          if (hasUndeletable) {
            e.preventDefault();
            return;
          }

          if (state === "results") {
            const hasBlockedNode = items.some(
              (x) =>
                x.path === scanResult.path ||
                x.path === "/[System Overhead]"
            );
            if (!hasBlockedNode) {
              e.preventDefault();
              handle.triggerTrash(items);
            }
          } else if (state === "duplicate-finder") {
            e.preventDefault();
            if (window.__triggerDuplicateClean) {
              window.__triggerDuplicateClean();
            }
          }
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === "a" || e.key === "A")) {
        if (scanState === "results") {
          e.preventDefault();
          handle.selectAllInActiveColumn();
        }
        return;
      }

      if (
        viewMode === "column" &&
        scanState === "results" &&
        navigationPath.length > 0
      ) {
        const activeColIdx = navigationPath.length - 1;
        const currentActiveNode = navigationPath[activeColIdx];

        const targetColIdx = currentActiveNode.is_dir
          ? activeColIdx
          : activeColIdx - 1;
        const parentNode = navigationPath[targetColIdx];
        const children = parentNode?.children || [];

        if (children.length === 0) return;

        const selectedChild = navigationPath[targetColIdx + 1];
        const currentIndex = selectedChild
          ? children.findIndex((c) => c.path === selectedChild.path)
          : -1;

        if (e.key === "ArrowUp") {
          e.preventDefault();
          const nextIdx =
            currentIndex > 0 ? currentIndex - 1 : children.length - 1;
          const nextItem = children[nextIdx];
          handle.columnSelect(targetColIdx, nextItem);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          const nextIdx =
            currentIndex < children.length - 1 ? currentIndex + 1 : 0;
          const nextItem = children[nextIdx];
          handle.columnSelect(targetColIdx, nextItem);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (targetColIdx > 0) {
            handle.navigateToDepth(targetColIdx - 1);
          }
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          if (
            currentActiveNode &&
            currentActiveNode.is_dir &&
            currentActiveNode.children &&
            currentActiveNode.children.length > 0
          ) {
            handle.columnSelect(targetColIdx, currentActiveNode.children[0]);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanState, checkedItems, navigationPath, scanResult, viewMode, isSandboxed]);
}
