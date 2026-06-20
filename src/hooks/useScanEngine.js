import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import * as Sentry from "@sentry/react";
import { t } from "../i18n";
import { invoke } from "../utils";

/**
 * Scan lifecycle: start, cancel, reset, progress tracking, demo toggle,
 * disk stats, and scan-initiation actions (scanHome, selectDirectory, etc.).
 *
 * Owns no state — receives all atoms and setters from AppStateProvider.
 */
export default function useScanEngine({
  setScanState, setScanPath, setDiskStats, setCheckedItems,
  setProgress, setErrorMsg, setDuplicateResults, setScanResult,
  setNavigationPath,
  // Refs
  scanTypeRef, scanTriggerSourceRef, nudgeTriggerSourceRef,
  targetCleanupModeRef, homePathRef, modalRef, viewPathsRef,
  scanStateRef, scanResultRef, isSandboxedRef,
  // External providers
  proStatus, telemetry, demoData,
  // From useNavigation
  nav
}) {
  const pendingLoadsRef = useRef(new Map());

  // --- Backend error mapping ---
  function mapBackendError(err) {
    const errMsg = err.toString();
    if (errMsg.includes("Directory not found or scan not initialized")) return t("err_dir_not_found_or_uninitialized");
    if (errMsg.includes("Path does not exist")) return t("err_path_not_exist");
    if (errMsg.includes("Failed to allocate NSString path")) return t("err_nsstring_allocation_failed");
    if (errMsg.includes("Failed to create NSURL")) return t("err_nsurl_creation_failed");
    if (errMsg.includes("Failed to allocate NSString keys")) return t("err_nsstring_keys_failed");
    if (errMsg.includes("Failed to query disk space via statvfs")) return t("err_statvfs_query_failed");
    if (errMsg.includes("Reveal in Finder is only supported on macOS")) return t("err_reveal_unsupported");
    if (errMsg.includes("Could not resolve home directory")) return t("err_resolve_home");
    return errMsg;
  }

  // --- Load initial disk stats ---
  useEffect(() => {
    async function loadStats() {
      if (demoData.useDemoDataRef.current) return;
      try {
        const homePath = await invoke("get_home_dir");
        const stats = await invoke("get_disk_space", { path: homePath });
        if (demoData.useDemoDataRef.current) return;
        setDiskStats(stats);
      } catch (e) {
        console.error("Failed to load initial disk stats", e);
        Sentry.captureException(e);
      }
    }
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Get home dir ---
  useEffect(() => {
    invoke("get_home_dir").then((path) => {
      homePathRef.current = path;
    }).catch((err) => {
      console.error("Failed to get home dir on mount:", err);
      Sentry.captureException(err);
    });
    if (typeof window !== "undefined") {
      window.__triggerBlockedModal = () => { if (modalRef.current) modalRef.current.open("blocked"); };
      window.__triggerSternWarningModal = () => { if (modalRef.current) modalRef.current.open("sternWarning"); };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Scan progress listener ---
  useEffect(() => {
    let active = true;
    let unlistenProgress;
    let unlistenStarted;

    async function initListeners() {
      const uProgress = await listen("scan-progress", (event) => {
        if (active) setProgress(event.payload);
      });
      const uStarted = await listen("scan-started", () => {
        if (active && telemetry) {
          telemetry.scanStartTimeRef.current = performance.now();
        }
      });

      if (!active) {
        uProgress();
        uStarted();
      } else {
        unlistenProgress = uProgress;
        unlistenStarted = uStarted;
      }
    }

    initListeners();

    return () => {
      active = false;
      if (unlistenProgress) unlistenProgress();
      if (unlistenStarted) unlistenStarted();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Demo data toggle ---
  useEffect(() => {
    if (demoData.useDemoData) {
      const sortedTree = demoData.getDemoScanTree();
      setDiskStats(demoData.getDemoDiskStats(sortedTree.size));
      setScanResult(sortedTree);
      setNavigationPath([sortedTree]);
      setCheckedItems([sortedTree]);
      viewPathsRef.current = {
        column: [sortedTree],
        list: [sortedTree],
        treemap: [sortedTree],
        sunburst: [sortedTree]
      };
      if (scanStateRef.current !== "welcome") {
        setScanState("results");
      }
    } else {
      if (scanResultRef.current && scanResultRef.current.path === "/Users/demo-user") {
        setScanResult(null);
        setNavigationPath([]);
        setCheckedItems([]);
        viewPathsRef.current = { column: [], list: [], treemap: [], sunburst: [] };
        setScanState("welcome");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoData.useDemoData]);

  // --- Action handlers ---
  const actions = {
    startScanWithPath: (path) => {
      if (telemetry && telemetry.activeSessionRef.current) {
        telemetry.sendTelemetrySessionEvent("completed", {
          isPro: proStatus.isPro,
          scanType: scanTypeRef.current,
          triggerSource: scanTriggerSourceRef.current
        });
      }

      pendingLoadsRef.current.clear();
      setScanPath(path);
      setScanState("scanning");
      setDuplicateResults(null);
      setErrorMsg("");
      setCheckedItems([]);
      setProgress({
        current_path: "Initializing scan...",
        files_scanned: 0,
        bytes_scanned: 0,
        top_level_total: 0,
        top_level_done: 0
      });

      if (telemetry) {
        telemetry.scanStartTimeRef.current = performance.now();
        telemetry.scanBlockedTimeRef.current = 0;
        telemetry.activeSessionRef.current = true;
      }

      setTimeout(async () => {
        if (demoData.useDemoDataRef.current) {
          const sortedTree = demoData.getDemoScanTree();
          setDiskStats(demoData.getDemoDiskStats(sortedTree.size));
          nav.initScanResultState(sortedTree);
          if (targetCleanupModeRef.current) {
            setScanState(targetCleanupModeRef.current);
            targetCleanupModeRef.current = null;
          } else {
            setScanState("results");
          }
          return;
        }

        try {
          const stats = await invoke("get_disk_space", { path });
          if (demoData.useDemoDataRef.current) return;
          setDiskStats(stats);
        } catch {
          // Ignore
        }

        try {
          const result = await invoke("start_scan", { path });
          if (demoData.useDemoDataRef.current) return;
          if (result && result.tree) {
            if (telemetry) {
              telemetry.scanBlockedTimeRef.current = result.blocked_time_ms || 0;
            }
            nav.initScanResultState(result.tree);
            if (targetCleanupModeRef.current) {
              setScanState(targetCleanupModeRef.current);
              targetCleanupModeRef.current = null;
            } else {
              setScanState("results");
            }
            nav.eagerLoadChildrenOf(result.tree);

            try {
              const stats = await invoke("get_disk_space", { path });
              if (demoData.useDemoDataRef.current) return;
              setDiskStats(stats);
            } catch {
              // Ignore
            }
          } else {
            setScanState("welcome");
            if (telemetry) telemetry.activeSessionRef.current = false;
          }
        } catch (err) {
          if (demoData.useDemoDataRef.current) return;
          setErrorMsg(mapBackendError(err));
          setScanState("welcome");
          if (telemetry) telemetry.activeSessionRef.current = false;
        }
      }, 100);
    },

    scanHome: async () => {
      try {
        scanTypeRef.current = "home";
        if (demoData.useDemoDataRef.current) {
          actions.startScanWithPath("/Users/demo-user");
          return;
        }
        const homePath = await invoke("get_home_dir");
        if (homePath) {
          const hasPermission = await invoke("check_directory_read_permission", { path: homePath });
          if (hasPermission) {
            actions.startScanWithPath(homePath);
          } else {
            const path = await invoke("select_directory", { defaultPath: homePath });
            if (path) {
              const cleanPath = path.replace(/\/$/, "").toLowerCase();
              const cleanHome = homePath.replace(/\/$/, "").toLowerCase();
              if (cleanPath === cleanHome || cleanPath.startsWith(cleanHome + "/")) {
                actions.startScanWithPath(path);
              } else {
                if (!proStatus.isProRef.current) {
                  nudgeTriggerSourceRef.current = "free_sandbox_home_bypass";
                  if (modalRef.current) modalRef.current.open("upgrade");
                } else {
                  actions.startScanWithPath(path);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error("Error in scanHome:", err);
        Sentry.captureException(err);
        setErrorMsg(t("err_resolve_home"));
      }
    },

    selectDirectory: async () => {
      if (!proStatus.isProRef.current) {
        nudgeTriggerSourceRef.current = scanTriggerSourceRef.current === "menu" ? "menu_select_folder" : "button_select_folder";
        if (modalRef.current) modalRef.current.open("upgrade");
        return;
      }
      try {
        scanTypeRef.current = "folder";
        if (demoData.useDemoDataRef.current) {
          actions.startScanWithPath("/Users/demo-user/Developer");
          return;
        }
        const path = await invoke("select_directory", { defaultPath: null });
        if (path) {
          actions.startScanWithPath(path);
        }
      } catch {
        setErrorMsg(t("err_open_picker"));
      }
    },

    scanWholeDisk: () => {
      if (!proStatus.isProRef.current) {
        nudgeTriggerSourceRef.current = scanTriggerSourceRef.current === "menu" ? "menu_scan_disk" : "button_scan_disk";
        if (modalRef.current) modalRef.current.open("upgrade");
        return;
      }
      scanTypeRef.current = "disk";
      if (isSandboxedRef && isSandboxedRef.current) {
        if (modalRef.current) modalRef.current.open("sandbox");
      } else {
        actions.startScanWithPath("/");
      }
    },

    cancelScan: async () => {
      await invoke("cancel_scan");
      if (telemetry) {
        telemetry.sendTelemetrySessionEvent("aborted", {
          isPro: proStatus.isPro,
          scanType: scanTypeRef.current,
          triggerSource: scanTriggerSourceRef.current
        });
      }
      nav.clearState();
      try {
        await invoke("clear_scan_state");
      } catch (err) {
        console.error("Failed to clear scan state:", err);
        Sentry.captureException(err);
      }
    },

    reset: async () => {
      if (telemetry) {
        telemetry.sendTelemetrySessionEvent("completed", {
          isPro: proStatus.isPro,
          scanType: scanTypeRef.current,
          triggerSource: scanTriggerSourceRef.current
        });
      }
      nav.clearState();
      try {
        await invoke("clear_scan_state");
      } catch (err) {
        console.error("Failed to clear scan state:", err);
        Sentry.captureException(err);
      }
    },

    selectCleanup: async (mode) => {
      if (mode === "duplicate-finder") {
        let isDev = false;
        try {
          isDev = !!(import.meta.env && import.meta.env.DEV);
          if (typeof window !== "undefined" && window.__mockIsDev !== undefined) {
            isDev = window.__mockIsDev;
          }
        } catch {
          isDev = false;
        }

        if (!proStatus.isProRef.current && !isDev) {
          nudgeTriggerSourceRef.current = "button_duplicate_finder";
          if (modalRef.current) modalRef.current.open("upgrade");
          return;
        }
        if (demoData.useDemoDataRef.current) {
          setScanPath("/Users/demo-user/Developer");
          setScanState(mode);
          return;
        }
        try {
          const path = await invoke("select_directory", { defaultPath: null });
          if (path) {
            setScanPath(path);
            setScanState(mode);
          }
        } catch (err) {
          console.error("Failed to select folder for duplicate finder:", err);
          Sentry.captureException(err);
          setErrorMsg(t("err_open_picker"));
        }
      } else {
        if (scanResultRef.current) {
          setScanState(mode);
        } else {
          targetCleanupModeRef.current = mode;
          actions.scanHome();
        }
      }
    }
  };

  return actions;
}
