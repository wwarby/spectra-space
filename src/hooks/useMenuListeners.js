import { useEffect } from "react";
import { invoke, listen } from "../utils";
import { checkForUpdates } from "../updater";

/**
 * Sets up listeners for Tauri native menu events and wires them to the
 * appropriate context handlers.  All state access goes through refs so the
 * effect can safely use an empty dependency array.
 */
export default function useMenuListeners({ appState, modal, demoData }) {
  useEffect(() => {
    let active = true;
    const unlisteners = [];

    async function setupMenuListeners() {
      const listenersToSetup = [
        ["menu-about", () => {
          modal.open("about");
        }],
        ["menu-check-for-updates", () => {
          modal.open("update");
          checkForUpdates();
        }],
        ["menu-select-folder", () => {
          appState.handle.selectDirectory();
        }],
        ["menu-scan-whole-disk", () => {
          appState.handle.scanWholeDisk();
        }],
        ["menu-select-all", () => {
          // If a text input or textarea has focus, Cmd+A should select its text
          // (standard macOS behaviour — delegate to the focused control first)
          const focused = document.activeElement;
          if (focused && (focused.tagName === "INPUT" || focused.tagName === "TEXTAREA" || focused.isContentEditable)) {
            focused.select?.();
            return;
          }
          appState.handle.selectAllInActiveColumn();
        }],
        ["menu-move-to-trash", () => {
          const state = appState.scanStateRef.current;
          const items = appState.checkedItemsRef.current || [];

          if ((state === "results" || state === "duplicate-finder") && items.length > 0) {
            if (state === "results") {
              const hasRootNode = items.some(
                (x) => appState.scanResultRef.current && x.path === appState.scanResultRef.current.path
              );
              if (!hasRootNode) {
                appState.handle.triggerTrash(items);
              }
            } else if (state === "duplicate-finder") {
              if (window.__triggerDuplicateClean) {
                window.__triggerDuplicateClean();
              }
            }
          }
        }],
        ["menu-scan-home", () => {
          appState.handle.scanHome();
        }],
        ["menu-open", () => {
          if (
            appState.scanStateRef.current === "results" &&
            appState.checkedItemsRef.current.length === 1
          ) {
            const item = appState.checkedItemsRef.current[0];
            invoke("open_item", { path: item.path }).catch((err) => {
              console.error(err);
            });
          }
        }],
        ["menu-reveal", () => {
          if (
            appState.scanStateRef.current === "results" &&
            appState.checkedItemsRef.current.length === 1
          ) {
            const paths = appState.checkedItemsRef.current.map((x) => x.path);
            invoke("quicklook_item", { paths }).catch((err) => {
              console.error(err);
            });
          }
        }],
        ["menu-quick-view", () => {
          if (
            appState.scanStateRef.current === "results" &&
            appState.checkedItemsRef.current.length === 1
          ) {
            const item = appState.checkedItemsRef.current[0];
            invoke("quicklook_preview", { path: item.path }).catch((err) => {
              console.error(err);
            });
          }
        }],
        ["menu-copy-path", () => {
          if (
            appState.scanStateRef.current === "results" &&
            appState.checkedItemsRef.current.length === 1
          ) {
            const item = appState.checkedItemsRef.current[0];
            navigator.clipboard
              .writeText(item.path)
              .catch((err) => {
                console.error("Failed to copy path to clipboard:", err);
              });
          }
        }],
        ["menu-set-demo-data", (event) => {
          demoData.setUseDemoData(event.payload);
        }],
        ["menu-change-lang", (event) => {
          appState.handle.changeLanguage(event.payload === "auto" ? null : event.payload);
        }],
        ["menu-reset-warnings", () => {
          appState.handle.resetWarnings();
        }],
      ];

      // Lets the end-to-end tests choose menu items
      if (import.meta.env.DEV) {
        window.__triggerMenuEvent = (event, payload) => {
          const matched = listenersToSetup.find(([e]) => e === event);
          if (matched) {
            matched[1]({ payload });
          }
        };
      }

      for (const [event, cb] of listenersToSetup) {
        if (!active) break;
        const unlisten = await listen(event, cb);
        if (!active) {
          unlisten();
        } else {
          unlisteners.push(unlisten);
        }
      }
    }

    setupMenuListeners();

    return () => {
      active = false;
      unlisteners.forEach((unlisten) => {
        if (unlisten) unlisten();
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
