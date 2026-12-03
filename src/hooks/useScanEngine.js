import { useEffect } from "react";
import { t } from "../i18n";
import { invoke, listen } from "../utils";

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
  homePathRef, modalRef, viewPathsRef,
  scanStateRef, scanResultRef, pendingLoadsRef,
  // External providers
  demoData,
  // From useNavigation
  nav
}) {
  // --- Backend error mapping ---
  function mapBackendError(err) {
    const errMsg = err.toString();
    if (errMsg.includes("Directory not found or scan not initialized")) return t("err_dir_not_found_or_uninitialized");
    if (errMsg.includes("Path does not exist")) return t("err_path_not_exist");
    if (errMsg.includes("Failed to query disk space via statvfs")) return t("err_statvfs_query_failed");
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

    async function initListeners() {
      const uProgress = await listen("scan-progress", (event) => {
        if (active) setProgress(event.payload);
      });

      if (!active) {
        uProgress();
      } else {
        unlistenProgress = uProgress;
      }
    }

    initListeners();

    return () => {
      active = false;
      if (unlistenProgress) unlistenProgress();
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

      setTimeout(async () => {
        if (demoData.useDemoDataRef.current) {
          const sortedTree = demoData.getDemoScanTree();
          setDiskStats(demoData.getDemoDiskStats(sortedTree.size));
          nav.initScanResultState(sortedTree);
          setScanState("results");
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
            nav.initScanResultState(result.tree);
            setScanState("results");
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
          }
        } catch (err) {
          if (demoData.useDemoDataRef.current) return;
          setErrorMsg(mapBackendError(err));
          setScanState("welcome");
        }
      }, 100);
    },

    scanHome: async () => {
      try {
        if (demoData.useDemoDataRef.current) {
          actions.startScanWithPath("/Users/demo-user");
          return;
        }
        const homePath = await invoke("get_home_dir");
        if (homePath) actions.startScanWithPath(homePath);
      } catch (err) {
        console.error("Error in scanHome:", err);
        setErrorMsg(t("err_resolve_home"));
      }
    },

    selectDirectory: async () => {
      try {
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
      actions.startScanWithPath("/");
    },

    cancelScan: async () => {
      await invoke("cancel_scan");
      nav.clearState();
      try {
        await invoke("clear_scan_state");
      } catch (err) {
        console.error("Failed to clear scan state:", err);
      }
    },

    reset: async () => {
      nav.clearState();
      try {
        await invoke("clear_scan_state");
      } catch (err) {
        console.error("Failed to clear scan state:", err);
      }
    },

    selectCleanup: async (mode) => {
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
        setErrorMsg(t("err_open_picker"));
      }
    }
  };

  return actions;
}
