import React, { useState, useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";

// Import layout components
import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";

// Import screens
import WelcomeScreen from "./components/screens/WelcomeScreen/WelcomeScreen";
import ScanningScreen from "./components/screens/ScanningScreen/ScanningScreen";
import ResultsScreen from "./components/screens/ResultsScreen/ResultsScreen";
import DuplicateFinderScreen from "./components/screens/DuplicateFinderScreen/DuplicateFinderScreen";

// Import modals
import AboutModal from "./components/modals/AboutModal";
import ConfirmTrashModal from "./components/modals/ConfirmTrashModal";
import BlockedModal from "./components/modals/BlockedModal";
import SternWarningModal from "./components/modals/SternWarningModal";
import SandboxModal from "./components/modals/SandboxModal";

import UpgradeModal from "./components/modals/UpgradeModal";
import UpgradeSuccessModal from "./components/modals/UpgradeSuccessModal";

// Import translations & utilities
import { t, setLanguage, getActiveLanguage } from "./i18n";
import { removePathAndRecalculate, prepareTree, isBlockedPath, shouldShowSternWarning, invoke, deduplicateCheckedItems } from "./utils";

import demoTreeData from "./assets/demo_data.json";

function loadDemoTree() {
  const now = Date.now();
  const oneMonthMs = 30 * 24 * 60 * 60 * 1000;

  function assignDates(node) {
    node.created = now - Math.floor(Math.random() * 8 * oneMonthMs);
    node.modified = node.created + Math.floor(Math.random() * (now - node.created));

    if (node.is_dir && node.children) {
      node.children.forEach(assignDates);
    }
  }

  // Deep clone to avoid mutating the original import
  const tree = JSON.parse(JSON.stringify(demoTreeData));
  tree.name = "demo-user";
  assignDates(tree);
  return tree;
}

const FAKE_DEMO_TREE = loadDemoTree();

function mapBackendError(err) {
  const errMsg = err.toString();
  if (errMsg.includes("Directory not found or scan not initialized")) {
    return t("err_dir_not_found_or_uninitialized");
  }
  if (errMsg.includes("Path does not exist")) {
    return t("err_path_not_exist");
  }
  if (errMsg.includes("Failed to allocate NSString path")) {
    return t("err_nsstring_allocation_failed");
  }
  if (errMsg.includes("Failed to create NSURL")) {
    return t("err_nsurl_creation_failed");
  }
  if (errMsg.includes("Failed to allocate NSString keys")) {
    return t("err_nsstring_keys_failed");
  }
  if (errMsg.includes("Failed to query disk space via statvfs")) {
    return t("err_statvfs_query_failed");
  }
  if (errMsg.includes("Reveal in Finder is only supported on macOS")) {
    return t("err_reveal_unsupported");
  }
  if (errMsg.includes("Could not resolve home directory")) {
    return t("err_resolve_home");
  }
  return errMsg;
}

function App() {
  const [scanState, setScanState] = useState("welcome"); // welcome | scanning | results
  const [previousScanState, setPreviousScanState] = useState(null);
  const [duplicateResults, setDuplicateResults] = useState(null);

  useEffect(() => {
    if (scanState === "results" || scanState === "duplicate-finder") {
      setPreviousScanState(scanState);
    }
  }, [scanState]);
  const [diskStats, setDiskStats] = useState(null);
  const [checkedItems, setCheckedItems] = useState([]); // Array of checked node objects
  const [progress, setProgress] = useState({
    current_path: "",
    files_scanned: 0,
    bytes_scanned: 0,
    top_level_total: 0,
    top_level_done: 0
  });
  
  const [scanResult, setScanResult] = useState(null);
  const [scanPath, setScanPath] = useState("");
  const [navigationPath, setNavigationPath] = useState([]); // Array of nodes in current path
  const [loadTrigger, setLoadTrigger] = useState(0); // Trigger re-renders when lazy folder children are loaded in the background
  const [errorMsg, setErrorMsg] = useState("");
  const [isRestoring, setIsRestoring] = useState(false);

  // Modals
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showTrashModal, setShowTrashModal] = useState(false);
  const [showSandboxModal, setShowSandboxModal] = useState(false);

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showUpgradeSuccessModal, setShowUpgradeSuccessModal] = useState(false);
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const [showSternWarningModal, setShowSternWarningModal] = useState(false);
  const [skipSternWarning, setSkipSternWarning] = useState(() => localStorage.getItem("spectraspace_skip_stern_warning") === "true");
  const homePathRef = useRef("");
  const [activeLanguage, setActiveLanguage] = useState(() => {
    const saved = localStorage.getItem("spectra-space-language") || getActiveLanguage();
    setLanguage(saved);
    return saved;
  });

  const [isPro, setIsPro] = useState(() => localStorage.getItem("spectra-space-pro") === "true");
  const [viewMode, setViewModeState] = useState(() => {
    const saved = localStorage.getItem("spectra-space-view-mode") || "column";
    const pro = localStorage.getItem("spectra-space-pro") === "true";
    if (!pro && (saved === "treemap" || saved === "sunburst")) {
      return "column";
    }
    return saved;
  });
  const setViewMode = (mode) => {
    setViewModeState(mode);
    localStorage.setItem("spectra-space-view-mode", mode);
  };
  const viewPathsRef = useRef({
    column: [],
    list: [],
    treemap: [],
    sunburst: []
  });

  const handleViewModeChange = (newMode) => {
    if (newMode === viewMode) return;
    
    // Save current path to old viewMode
    viewPathsRef.current[viewMode] = navigationPath;
    
    // Get saved path for new viewMode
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
  };
  const [useDemoData, setUseDemoData] = useState(() => localStorage.getItem("spectra-space-demo-data") === "true");

  // Refs for tracking navigation state in callbacks
  const navigationPathRef = useRef(navigationPath);
  const checkedItemsRef = useRef(checkedItems);
  const scanResultRef = useRef(scanResult);
  const scanStateRef = useRef(scanState);
  const pendingLoadsRef = useRef(new Map()); // path -> Promise
  const targetCleanupModeRef = useRef(null);

  const telemetryInfoRef = useRef({
    os_version: "macOS Unknown",
    device: "Mac",
    screen_size: `${window.screen.width}x${window.screen.height}`,
    country: "US",
    language: activeLanguage || getActiveLanguage() || navigator.language || "en"
  });

  useEffect(() => {
    let country = "US";
    try {
      const locale = navigator.language;
      if (locale && locale.includes("-")) {
        const parts = locale.split("-");
        const region = parts[parts.length - 1].toUpperCase();
        if (region.length === 2) country = region;
      }
    } catch {
      // Ignore navigator.language parsing errors
    }

    const screen_size = `${window.screen.width}x${window.screen.height}`;
    const language = activeLanguage || getActiveLanguage() || navigator.language || "en";

    telemetryInfoRef.current = {
      os_version: "macOS Unknown",
      device: "Mac",
      screen_size,
      country,
      language
    };

    invoke("get_system_telemetry")
      .then((info) => {
        const os_version = info.os_version || "macOS Unknown";
        const device = `${info.device_model} (${info.device_arch})`;
        telemetryInfoRef.current = {
          os_version,
          device,
          screen_size,
          country,
          language
        };

        import("@sentry/react").then((Sentry) => {
          Sentry.setTag("os_version", os_version);
          Sentry.setTag("device", device);
          Sentry.setTag("screen_size", screen_size);
          Sentry.setTag("country", country);
          Sentry.setTag("language", language);
        });
      })
      .catch((err) => {
        console.error("Failed to fetch system telemetry:", err);
        import("@sentry/react").then((Sentry) => {
          Sentry.setTag("os_version", "macOS Unknown");
          Sentry.setTag("device", "Mac");
          Sentry.setTag("screen_size", screen_size);
          Sentry.setTag("country", country);
          Sentry.setTag("language", language);
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    navigationPathRef.current = navigationPath;
  }, [navigationPath]);

  useEffect(() => {
    checkedItemsRef.current = checkedItems;
    const hasSelection = checkedItems.length > 0 && checkedItems.some(x => scanResult && x.path !== scanResult.path);
    const hasSingleSelection = checkedItems.length === 1 && checkedItems.some(x => scanResult && x.path !== scanResult.path);
    invoke("update_menu_state", { hasSelection, hasSingleSelection }).catch(err => {
      console.error("Failed to update Tauri menu state:", err);
    });
  }, [checkedItems, scanResult]);

  useEffect(() => {
    scanResultRef.current = scanResult;
  }, [scanResult]);

  useEffect(() => {
    scanStateRef.current = scanState;
  }, [scanState]);

  const isProRef = useRef(isPro);
  useEffect(() => {
    isProRef.current = isPro;
    localStorage.setItem("spectra-space-pro", isPro);
    invoke("update_pro_status", { isPro }).catch(err => {
      console.error("Failed to update Pro status in Tauri menu:", err);
    });
  }, [isPro]);

  const useDemoDataRef = useRef(useDemoData);
  useDemoDataRef.current = useDemoData;

  useEffect(() => {
    localStorage.setItem("spectra-space-demo-data", useDemoData);
    invoke("update_demo_data_status", { isDemo: useDemoData }).catch(err => {
      console.error("Failed to update Demo Data status in Tauri menu:", err);
    });

    if (useDemoData) {
      const sortedTree = prepareTree(JSON.parse(JSON.stringify(FAKE_DEMO_TREE)));
      setDiskStats({
        available: 512000000000 - sortedTree.size,
        total: 512000000000
      });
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
  }, [useDemoData]);

  useEffect(() => {
    localStorage.setItem("spectra-space-language", activeLanguage);
    telemetryInfoRef.current.language = activeLanguage;
    import("@sentry/react").then((Sentry) => {
      Sentry.setTag("language", activeLanguage);
    });
  }, [activeLanguage]);

  const nudgeTriggerSourceRef = useRef("button_select_folder");
  
  useEffect(() => {
    if (showUpgradeModal) {
      import("@sentry/react").then((Sentry) => {
        Sentry.metrics.count("pro_purchase_interest", 1, {
          attributes: {
            nudge_trigger: nudgeTriggerSourceRef.current,
            ...telemetryInfoRef.current
          }
        });
      });
    }
  }, [showUpgradeModal]);

  useEffect(() => {
    async function loadStats() {
      if (useDemoDataRef.current) return;
      try {
        const homePath = await invoke("get_home_dir");
        const stats = await invoke("get_disk_space", { path: homePath });
        if (useDemoDataRef.current) return;
        setDiskStats(stats);
      } catch (e) {
        console.error("Failed to load initial disk stats", e);
      }
    }
    loadStats();
  }, []);

  useEffect(() => {
    let active = true;
    let unlistenProgress;
    let unlistenStarted;
    
    async function initListeners() {
      const uProgress = await listen("scan-progress", (event) => {
        if (active) setProgress(event.payload);
      });
      const uStarted = await listen("scan-started", () => {
        if (active) {
          scanStartTimeRef.current = performance.now();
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
  }, []);

  const scanTriggerSourceRef = useRef("button");
  const scanTypeRef = useRef("home");
  const scanStartTimeRef = useRef(0);
  const scanBlockedTimeRef = useRef(0);
  const deletedFilesCountRef = useRef(0);
  const deletedFoldersCountRef = useRef(0);
  const deletedBytesCountRef = useRef(0);
  const activeSessionRef = useRef(false);

  const loadDirectory = (item) => {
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
  };

  const eagerLoadChildrenOf = (node) => {
    if (node && node.children) {
      for (const child of node.children) {
        if (child.is_dir && child.children === null) {
          loadDirectory(child).catch(() => {});
        }
      }
    }
  };

  const handle = {
    sendTelemetrySessionEvent: (outcome) => {
      if (!activeSessionRef.current) return;
      activeSessionRef.current = false;

      const rawDuration = scanStartTimeRef.current > 0 ? Math.round(performance.now() - scanStartTimeRef.current) : 0;
      const duration = Math.max(0, rawDuration - scanBlockedTimeRef.current);
      const payload = {
        outcome,
        scanType: scanTypeRef.current,
        triggerSource: scanTriggerSourceRef.current,
        durationMs: duration,
        deletedFiles: deletedFilesCountRef.current,
        deletedFolders: deletedFoldersCountRef.current,
        deletedBytes: deletedBytesCountRef.current,
        tier: isPro ? "pro" : "free"
      };

      import("@sentry/react").then((Sentry) => {
        const attributes = {
          tier: payload.tier,
          scan_outcome: payload.outcome,
          scan_type: payload.scanType,
          scan_trigger: payload.triggerSource,
          ...telemetryInfoRef.current
        };

        Sentry.metrics.count("scan_sessions_total", 1, { attributes });
        Sentry.metrics.distribution("scan_session_duration_ms", payload.durationMs, { attributes, unit: "millisecond" });
        Sentry.metrics.distribution("scan_session_deleted_files", payload.deletedFiles, { attributes, unit: "none" });
        Sentry.metrics.distribution("scan_session_deleted_folders", payload.deletedFolders, { attributes, unit: "none" });
        Sentry.metrics.distribution("scan_session_deleted_bytes", payload.deletedBytes, { attributes, unit: "byte" });
      });

      deletedFilesCountRef.current = 0;
      deletedFoldersCountRef.current = 0;
      deletedBytesCountRef.current = 0;
    },

    startScanWithPath: (path) => {
      if (activeSessionRef.current) {
        handle.sendTelemetrySessionEvent("completed");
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

      scanStartTimeRef.current = performance.now();
      scanBlockedTimeRef.current = 0;
      activeSessionRef.current = true;

      setTimeout(async () => {
        if (useDemoDataRef.current) {
          const sortedTree = prepareTree(JSON.parse(JSON.stringify(FAKE_DEMO_TREE)));
          setDiskStats({
            available: 512000000000 - sortedTree.size,
            total: 512000000000
          });
          setScanResult(sortedTree);
          setNavigationPath([sortedTree]);
          setCheckedItems([sortedTree]);
          viewPathsRef.current = {
            column: [sortedTree],
            list: [sortedTree],
            treemap: [sortedTree],
            sunburst: [sortedTree]
          };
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
          if (useDemoDataRef.current) return;
          setDiskStats(stats);
        } catch {
          // Ignore
        }

        try {
          const result = await invoke("start_scan", { path });
          if (useDemoDataRef.current) return;
          if (result && result.tree) {
            scanBlockedTimeRef.current = result.blocked_time_ms || 0;
            setScanResult(result.tree);
            setNavigationPath([result.tree]);
            setCheckedItems([result.tree]);
            viewPathsRef.current = {
              column: [result.tree],
              list: [result.tree],
              treemap: [result.tree],
              sunburst: [result.tree]
            };
            if (targetCleanupModeRef.current) {
              setScanState(targetCleanupModeRef.current);
              targetCleanupModeRef.current = null;
            } else {
              setScanState("results");
            }
            eagerLoadChildrenOf(result.tree);
            
            try {
              const stats = await invoke("get_disk_space", { path });
              if (useDemoDataRef.current) return;
              setDiskStats(stats);
            } catch {
              // Ignore
            }
          } else {
            setScanState("welcome");
            activeSessionRef.current = false;
          }
        } catch (err) {
          if (useDemoDataRef.current) return;
          setErrorMsg(mapBackendError(err));
          setScanState("welcome");
          activeSessionRef.current = false;
        }
      }, 100);
    },

    scanHome: async () => {
      try {
        scanTypeRef.current = "home";
        if (useDemoDataRef.current) {
          handle.startScanWithPath("/Users/demo-user");
          return;
        }
        const homePath = await invoke("get_home_dir");
        if (homePath) {
          const hasPermission = await invoke("check_directory_read_permission", { path: homePath });
          if (hasPermission) {
            handle.startScanWithPath(homePath);
          } else {
            // We do not have permission (sandboxed). Prompt the user by opening the picker directly, 
            // pre-set to the home directory so they can authorize it.
            const path = await invoke("select_directory", { defaultPath: homePath });
            if (path) {
              const cleanPath = path.replace(/\/$/, "").toLowerCase();
              const cleanHome = homePath.replace(/\/$/, "").toLowerCase();
              if (cleanPath === cleanHome || cleanPath.startsWith(cleanHome + "/")) {
                handle.startScanWithPath(path);
              } else {
                if (!isProRef.current) {
                  nudgeTriggerSourceRef.current = "free_sandbox_home_bypass";
                  setShowUpgradeModal(true);
                } else {
                  handle.startScanWithPath(path);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error("Error in scanHome:", err);
        setErrorMsg(t("err_resolve_home"));
      }
    },

    selectDirectory: async () => {
      if (!isProRef.current) {
        nudgeTriggerSourceRef.current = scanTriggerSourceRef.current === "menu" ? "menu_select_folder" : "button_select_folder";
        setShowUpgradeModal(true);
        return;
      }
      try {
        scanTypeRef.current = "folder";
        if (useDemoDataRef.current) {
          handle.startScanWithPath("/Users/demo-user/Developer");
          return;
        }
        const path = await invoke("select_directory", { defaultPath: null });
        if (path) {
          handle.startScanWithPath(path);
        }
      } catch {
        setErrorMsg(t("err_open_picker"));
      }
    },

    scanWholeDisk: () => {
      if (!isProRef.current) {
        nudgeTriggerSourceRef.current = scanTriggerSourceRef.current === "menu" ? "menu_scan_disk" : "button_scan_disk";
        setShowUpgradeModal(true);
        return;
      }
      scanTypeRef.current = "disk";
      setShowSandboxModal(true);
    },

    cancelScan: async () => {
      await invoke("cancel_scan");
      handle.sendTelemetrySessionEvent("aborted");
      pendingLoadsRef.current.clear();
      setScanResult(null);
      setNavigationPath([]);
      setCheckedItems([]);
      viewPathsRef.current = { column: [], list: [], treemap: [], sunburst: [] };
      setScanPath("");
      setScanState("welcome");
      try {
        await invoke("clear_scan_state");
      } catch (err) {
        console.error("Failed to clear scan state:", err);
      }
    },

    reset: async () => {
      handle.sendTelemetrySessionEvent("completed");
      pendingLoadsRef.current.clear();
      setScanResult(null);
      setNavigationPath([]);
      setCheckedItems([]);
      viewPathsRef.current = { column: [], list: [], treemap: [], sunburst: [] };
      setScanPath("");
      setScanState("welcome");
      try {
        await invoke("clear_scan_state");
      } catch (err) {
        console.error("Failed to clear scan state:", err);
      }
    },

    columnSelect: async (colIdx, item) => {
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
        }
      }
      const newPath = navigationPath.slice(0, colIdx + 1);
      newPath.push(item);
      setNavigationPath(newPath);
      setCheckedItems([item]);
      viewPathsRef.current[viewMode] = newPath;

      // Eagerly load the next level of subfolders (grandchildren of this folder) in the background
      eagerLoadChildrenOf(item);
    },

    selectAllInActiveColumn: () => {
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
        // Truncate navigation path to the current column since multiple items are selected
        const newPath = navPath.slice(0, targetColIdx + 1);
        setNavigationPath(newPath);
        viewPathsRef.current[viewMode] = newPath;
      }
    },

    triggerTrash: (items = checkedItems) => {
      console.log("[Safety Debug] handleTriggerTrash called with items:", items.map(i => i.path));
      if (items.length === 0) return;
      const isDemo = useDemoDataRef.current;
      const home = isDemo ? "/Users/demo-user" : homePathRef.current;
      console.log("[Safety Debug] isDemo:", isDemo, "home:", home);
      const hasBlocked = items.some(item => {
        const blocked = isBlockedPath(item.path, home);
        console.log("[Safety Debug] isBlockedPath for", item.path, ":", blocked);
        return blocked;
      });
      if (hasBlocked) {
        console.log("[Safety Debug] Blocked path detected. Showing blocked modal.");
        setShowBlockedModal(true);
        return;
      }
      console.log("[Safety Debug] No blocked path. Showing confirmation modal.");
      setShowTrashModal(true);
    },

    confirmTrash: () => {
      console.log("[Safety Debug] handleConfirmTrash called. checkedItems:", checkedItems.map(i => i.path));
      setShowTrashModal(false);
      const isDemo = useDemoDataRef.current;
      const home = isDemo ? "/Users/demo-user" : homePathRef.current;
      const needsSternWarning = checkedItems.some(item => {
        const warn = shouldShowSternWarning(item.path, home);
        console.log("[Safety Debug] shouldShowSternWarning for", item.path, ":", warn);
        return warn;
      });
      const skipSaved = localStorage.getItem("spectraspace_skip_stern_warning") === "true";
      console.log("[Safety Debug] needsSternWarning:", needsSternWarning, "skipSaved:", skipSaved);
      
      if (needsSternWarning && !skipSaved) {
        console.log("[Safety Debug] Showing stern warning modal.");
        setShowSternWarningModal(true);
      } else {
        console.log("[Safety Debug] Bypassing warning. Executing actual trash.");
        handle.executeActualTrash();
      }
    },

    executeActualTrash: async () => {
      setShowSternWarningModal(false);
      const itemsToDelete = deduplicateCheckedItems(checkedItems);
      if (itemsToDelete.length === 0) return;

      try {
        if (!useDemoDataRef.current || window.__mockTrashInvoke) {
          const paths = itemsToDelete.map(item => item.path);
          try {
            await invoke("trash_items", { paths });
          } catch (err) {
            console.error("Failed to move items to Trash:", err);
            return;
          }
        }

        let updatedTree = scanResult;

        for (const item of itemsToDelete) {
          updatedTree = removePathAndRecalculate(updatedTree, item.path);
          
          let nodeFilesCount = 0;
          let nodeFoldersCount = 0;
          const countDeleted = (node) => {
            if (node.is_dir) {
              nodeFoldersCount++;
              if (node.children) {
                node.children.forEach(countDeleted);
              }
            } else {
              nodeFilesCount++;
            }
          };
          countDeleted(item);

          deletedFilesCountRef.current += nodeFilesCount;
          deletedFoldersCountRef.current += nodeFoldersCount;
          deletedBytesCountRef.current += item.size;
        }
        
        setScanResult(updatedTree);
        
        const newNavPath = [...navigationPath];
        const syncedNavPath = [];
        let current = updatedTree;
        syncedNavPath.push(current);
        
        for (let i = 1; i < newNavPath.length; i++) {
          const nextTarget = newNavPath[i];
          const found = current.children?.find(c => c.path === nextTarget.path);
          if (found) {
            syncedNavPath.push(found);
            current = found;
          } else {
            break;
          }
        }
        
        setNavigationPath(syncedNavPath);
        setCheckedItems([syncedNavPath[syncedNavPath.length - 1]]);
        
      } catch (err) {
        console.error("Error updating tree after trash operation:", err);
      }
    },

    purchasePro: () => {
      setErrorMsg("");
      import("@sentry/react").then((Sentry) => {
        Sentry.metrics.count("pro_subscribe_clicked", 1, {
          attributes: {
            ...telemetryInfoRef.current
          }
        });
      });
      invoke("purchase_pro_appstore").catch((err) => {
        setErrorMsg(t("err_purchase_failed", { error: err }));
      });
    },

    restorePurchases: () => {
      setErrorMsg("");
      setIsRestoring(true);
      invoke("restore_purchases_appstore").catch((err) => {
        setErrorMsg(t("err_restore_failed", { error: err }));
        setIsRestoring(false);
      });
    },

    selectCleanup: async (mode) => {
      if (mode === "duplicate-finder") {
        let isDev = false;
        try {
          isDev = !!(import.meta.env && import.meta.env.DEV);
        } catch {
          isDev = false;
        }

        if (!isProRef.current && !isDev) {
          nudgeTriggerSourceRef.current = "button_duplicate_finder";
          setShowUpgradeModal(true);
          return;
        }
        if (useDemoDataRef.current) {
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
      } else {
        if (scanResultRef.current) {
          setScanState(mode);
        } else {
          targetCleanupModeRef.current = mode;
          handle.scanHome();
        }
      }
    },

    trashPaths: async (paths) => {
      if (!paths || paths.length === 0) return;
      try {
        if (!useDemoDataRef.current || window.__mockTrashInvoke) {
          await invoke("trash_items", { paths });
        }

        let updatedTree = scanResultRef.current;
        if (updatedTree) {
          for (const p of paths) {
            updatedTree = removePathAndRecalculate(updatedTree, p);
          }
          setScanResult(updatedTree);
        }

        const syncPathWithTree = (pathArr, newTree) => {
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
        };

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
        throw err;
      }
    }
  };

  // Exit telemetry on window close
  useEffect(() => {
    const handleBeforeUnload = () => {
      handle.sendTelemetrySessionEvent("app_closed");
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPro]);

  // Listen to native StoreKit App Store events
  useEffect(() => {
    let active = true;
    let unlistenSuccess;
    let unlistenFailed;
    let unlistenRestoreFinished;

    async function setupStoreKitListeners() {
      const uSuccess = await listen("pro-purchased-success", (_event) => {
        if (!active) return;
        setIsPro(true);
        setIsRestoring(false);
        setShowUpgradeModal(false);
        setShowUpgradeSuccessModal(true);
        
        import("@sentry/react").then((Sentry) => {
          if (active) {
            Sentry.metrics.count("pro_purchase_completed", 1, {
              attributes: {
                ...telemetryInfoRef.current
              }
            });
          }
        });
      });

      const uFailed = await listen("pro-purchased-failed", (event) => {
        if (!active) return;
        const errorMsg = event.payload || t("err_purchase_cancelled");
        setErrorMsg(errorMsg);
        setIsRestoring(false);
      });

      const uRestoreFinished = await listen("pro-restore-finished", (_event) => {
        if (!active) return;
        setIsRestoring(false);
        setIsPro((currentPro) => {
          if (!currentPro) {
            setErrorMsg(t("err_no_purchases"));
          }
          return currentPro;
        });
      });

      if (!active) {
        uSuccess();
        uFailed();
        uRestoreFinished();
      } else {
        unlistenSuccess = uSuccess;
        unlistenFailed = uFailed;
        unlistenRestoreFinished = uRestoreFinished;
      }
    }

    setupStoreKitListeners();

    return () => {
      active = false;
      if (unlistenSuccess) unlistenSuccess();
      if (unlistenFailed) unlistenFailed();
      if (unlistenRestoreFinished) unlistenRestoreFinished();
    };
  }, []);

  useEffect(() => {
    invoke("get_home_dir").then((path) => {
      homePathRef.current = path;
    }).catch((err) => {
      console.error("Failed to get home dir on mount:", err);
    });
    if (typeof window !== "undefined") {
      window.__triggerBlockedModal = () => setShowBlockedModal(true);
      window.__triggerSternWarningModal = () => setShowSternWarningModal(true);
    }
  }, []);
  // Listen to Tauri application menu events
  useEffect(() => {
    let active = true;
    const unlisteners = [];

    async function setupMenuListeners() {
      const listenersToSetup = [
        ["menu-about", () => {
          setShowAboutModal(true);
        }],
        ["menu-select-folder", () => {
          scanTriggerSourceRef.current = "menu";
          handle.selectDirectory();
        }],
        ["menu-scan-whole-disk", () => {
          scanTriggerSourceRef.current = "menu";
          handle.scanWholeDisk();
        }],
        ["menu-select-all", () => {
          handle.selectAllInActiveColumn();
        }],
        ["menu-move-to-trash", () => {
          if (scanStateRef.current === "results" && checkedItemsRef.current.length > 0) {
            const hasRootNode = checkedItemsRef.current.some(x => x.path === scanResultRef.current.path);
            if (!hasRootNode) {
              handle.triggerTrash(checkedItemsRef.current);
            }
          }
        }],
        ["menu-scan-home", () => {
          scanTriggerSourceRef.current = "menu";
          handle.scanHome();
        }],
        ["menu-open", () => {
          if (scanStateRef.current === "results" && checkedItemsRef.current.length === 1) {
            const item = checkedItemsRef.current[0];
            invoke("open_item", { path: item.path }).catch(err => console.error(err));
          }
        }],
        ["menu-reveal", () => {
          if (scanStateRef.current === "results" && checkedItemsRef.current.length === 1) {
            const paths = checkedItemsRef.current.map(x => x.path);
            invoke("quicklook_item", { paths }).catch(err => console.error(err));
          }
        }],
        ["menu-quick-view", () => {
          if (scanStateRef.current === "results" && checkedItemsRef.current.length === 1) {
            const item = checkedItemsRef.current[0];
            invoke("quicklook_preview", { path: item.path }).catch(err => console.error(err));
          }
        }],
        ["menu-copy-path", () => {
          if (scanStateRef.current === "results" && checkedItemsRef.current.length === 1) {
            const item = checkedItemsRef.current[0];
            navigator.clipboard.writeText(item.path)
              .catch(err => console.error("Failed to copy path to clipboard:", err));
          }
        }],
        ["menu-set-pro", (event) => {
          setIsPro(event.payload);
        }],
        ["menu-set-demo-data", (event) => {
          setUseDemoData(event.payload);
        }],
        ["menu-change-lang", (event) => {
          const langCode = event.payload;
          setLanguage(langCode);
          setActiveLanguage(langCode);
          setCheckedItems(prev => [...prev]);
        }],
        ["menu-reset-warnings", () => {
          localStorage.removeItem("spectraspace_skip_stern_warning");
          setSkipSternWarning(false);
          alert(t("warnings_reset_msg"));
        }]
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
      unlisteners.forEach(unlisten => {
        if (unlisten) unlisten();
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Listen for global keyboard shortcuts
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
            invoke("quicklook_preview", { path: targetItem.path }).catch((err) => {
              console.error("Failed to run QuickLook:", err);
            });
          }
        }
        return;
      }

      if (e.key === "Backspace" || e.key === "Delete") {
        if (scanState === "results" && checkedItems.length > 0) {
          const hasBlockedNode = checkedItems.some(x => x.path === scanResult.path || x.path === "/[System Overhead]");
          if (!hasBlockedNode) {
            e.preventDefault();
            handle.triggerTrash(checkedItems);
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

      if (viewMode === "columns" && scanState === "results" && navigationPath.length > 0) {
        const activeColIdx = navigationPath.length - 1;
        const currentActiveNode = navigationPath[activeColIdx];
        
        const targetColIdx = currentActiveNode.is_dir ? activeColIdx : activeColIdx - 1;
        const parentNode = navigationPath[targetColIdx];
        const children = parentNode?.children || [];
        
        if (children.length === 0) return;

        const selectedChild = navigationPath[targetColIdx + 1];
        const currentIndex = selectedChild ? children.findIndex(c => c.path === selectedChild.path) : -1;

        if (e.key === "ArrowUp") {
          e.preventDefault();
          const nextIdx = currentIndex > 0 ? currentIndex - 1 : children.length - 1;
          const nextItem = children[nextIdx];
          handle.columnSelect(targetColIdx, nextItem);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          const nextIdx = currentIndex < children.length - 1 ? currentIndex + 1 : 0;
          const nextItem = children[nextIdx];
          handle.columnSelect(targetColIdx, nextItem);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (targetColIdx > 0) {
            const newPath = navigationPath.slice(0, targetColIdx);
            setNavigationPath(newPath);
            setCheckedItems([newPath[newPath.length - 1]]);
          }
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          if (selectedChild && selectedChild.is_dir && selectedChild.children && selectedChild.children.length > 0) {
            handle.columnSelect(targetColIdx + 1, selectedChild.children[0]);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanState, checkedItems, navigationPath, scanResult, viewMode]);

  return (
    <div className="app-container" key={activeLanguage}>
      <div className="cosmic-bg" />
      
      <Header 
        scanState={scanState} 
        scanResult={scanResult} 
        onReset={handle.reset} 
      />

      {scanState === "welcome" && (
        <WelcomeScreen
          isPro={isPro}
          errorMsg={errorMsg}
          diskStats={diskStats}
          onScanHome={handle.scanHome}
          onSelectFolder={handle.selectDirectory}
          onScanWholeDisk={handle.scanWholeDisk}
          onShowUpgradeModal={setShowUpgradeModal}
          onSelectCleanup={handle.selectCleanup}
          scanTriggerSourceRef={scanTriggerSourceRef}
          nudgeTriggerSourceRef={nudgeTriggerSourceRef}
          onCancel={
            previousScanState
              ? () => setScanState(previousScanState)
              : scanResult
              ? () => setScanState("results")
              : null
          }
        />
      )}

      {scanState === "scanning" && (
        <ScanningScreen 
          progress={progress} 
          scanPath={scanPath}
          onCancelScan={handle.cancelScan} 
        />
      )}

      {scanState === "results" && scanResult && (
        <ResultsScreen
          navigationPath={navigationPath}
          checkedItems={checkedItems}
          scanResult={scanResult}
          loadTrigger={loadTrigger}
          onColumnSelect={handle.columnSelect}
          onCheckedChange={setCheckedItems}
          onTriggerTrash={handle.triggerTrash}
          onNavigateToDepth={(depth) => {
            const newPath = navigationPath.slice(0, depth + 1);
            setNavigationPath(newPath);
            setCheckedItems([newPath[newPath.length - 1]]);
            viewPathsRef.current[viewMode] = newPath;
          }}
          onRescan={() => handle.startScanWithPath(scanPath)}
          onNewScan={() => setScanState("welcome")}
          isPro={isPro}
          onUpgrade={() => setShowUpgradeModal(true)}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
        />
      )}

      {scanState === "duplicate-finder" && (
        <DuplicateFinderScreen
          defaultPath={scanPath}
          onBack={() => setScanState("welcome")}
          onTrashPaths={handle.trashPaths}
          duplicateResults={duplicateResults}
          onSaveDuplicateResults={setDuplicateResults}
          useDemoData={useDemoData}
        />
      )}

      <Footer 
        scanState={scanState} 
        diskStats={diskStats} 
      />

      <AboutModal 
        isOpen={showAboutModal} 
        onClose={() => setShowAboutModal(false)} 
      />

      <ConfirmTrashModal
        isOpen={showTrashModal}
        onClose={() => setShowTrashModal(false)}
        checkedItems={checkedItems}
        onConfirm={handle.confirmTrash}
      />

      <BlockedModal
        isOpen={showBlockedModal}
        onClose={() => setShowBlockedModal(false)}
      />

      <SternWarningModal
        isOpen={showSternWarningModal}
        onClose={() => setShowSternWarningModal(false)}
        skipSternWarning={skipSternWarning}
        onSkipChange={(checked) => {
          setSkipSternWarning(checked);
          localStorage.setItem("spectraspace_skip_stern_warning", checked ? "true" : "false");
        }}
        onConfirm={handle.executeActualTrash}
      />

      <SandboxModal
        isOpen={showSandboxModal}
        onClose={() => setShowSandboxModal(false)}
        onConfirm={() => {
          setShowSandboxModal(false);
          handle.selectDirectory();
        }}
      />


      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        isRestoring={isRestoring}
        onPurchase={handle.purchasePro}
        onRestore={handle.restorePurchases}
      />

      <UpgradeSuccessModal
        isOpen={showUpgradeSuccessModal}
        onClose={() => setShowUpgradeSuccessModal(false)}
      />
    </div>
  );
}

export default App;
