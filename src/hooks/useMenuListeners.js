import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import * as Sentry from "@sentry/react";
import { invoke } from "../utils";

/**
 * Sets up listeners for Tauri native menu events and wires them to the
 * appropriate context handlers.  All state access goes through refs so the
 * effect can safely use an empty dependency array.
 */
export default function useMenuListeners({ appState, proStatus, modal, demoData }) {
  useEffect(() => {
    let active = true;
    const unlisteners = [];

    async function setupMenuListeners() {
      const listenersToSetup = [
        ["menu-about", () => {
          modal.open("about");
        }],
        ["menu-select-folder", () => {
          appState.scanTriggerSourceRef.current = "menu";
          appState.handle.selectDirectory();
        }],
        ["menu-scan-whole-disk", () => {
          appState.scanTriggerSourceRef.current = "menu";
          appState.handle.scanWholeDisk();
        }],
        ["menu-select-all", () => {
          appState.handle.selectAllInActiveColumn();
        }],
        ["menu-move-to-trash", () => {
          if (
            appState.scanStateRef.current === "results" &&
            appState.checkedItemsRef.current.length > 0
          ) {
            const hasRootNode = appState.checkedItemsRef.current.some(
              (x) => x.path === appState.scanResultRef.current.path
            );
            if (!hasRootNode) {
              appState.handle.triggerTrash(appState.checkedItemsRef.current);
            }
          }
        }],
        ["menu-scan-home", () => {
          appState.scanTriggerSourceRef.current = "menu";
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
              Sentry.captureException(err);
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
              Sentry.captureException(err);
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
              Sentry.captureException(err);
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
                Sentry.captureException(err);
              });
          }
        }],
        ["menu-set-pro", (event) => {
          proStatus.setIsPro(event.payload);
        }],
        ["menu-set-demo-data", (event) => {
          demoData.setUseDemoData(event.payload);
        }],
        ["menu-change-lang", (event) => {
          appState.handle.changeLanguage(event.payload);
        }],
        ["menu-reset-warnings", () => {
          appState.handle.resetWarnings();
        }],
      ];

      if (typeof window !== "undefined") {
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
