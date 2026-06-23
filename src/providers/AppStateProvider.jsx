import React, { useState, useEffect, useRef } from "react";
import * as Sentry from "@sentry/react";
import { getActiveLanguage, setLanguage } from "../i18n";
import { invoke } from "../utils";
import useNavigation from "../hooks/useNavigation";
import useScanEngine from "../hooks/useScanEngine";
import useTrashActions from "../hooks/useTrashActions";
import usePreferences from "../hooks/usePreferences";
import { AppStateContext } from "./AppStateContext";

export default function AppStateProvider({ children, proStatus, telemetry, demoData }) {
  // Modal ref — populated after ModalProvider mounts (circular dependency resolution)
  const modalRef = useRef(null);

  // --- State atoms ---
  const [scanState, setScanState] = useState("welcome");
  const [previousScanState, setPreviousScanState] = useState(null);
  const [duplicateResults, setDuplicateResults] = useState(null);
  const [diskStats, setDiskStats] = useState(null);
  const [checkedItems, setCheckedItems] = useState([]);
  const [progress, setProgress] = useState({
    current_path: "",
    files_scanned: 0,
    bytes_scanned: 0,
    top_level_total: 0,
    top_level_done: 0
  });
  const [scanResult, setScanResult] = useState(null);
  const [scanPath, setScanPath] = useState("");
  const [navigationPath, setNavigationPath] = useState([]);
  const [loadTrigger, setLoadTrigger] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeLanguage, setActiveLanguage] = useState(() => {
    const saved = localStorage.getItem("spectra-space-language") || getActiveLanguage();
    setLanguage(saved);
    return saved;
  });
  const [viewMode, setViewModeState] = useState(() => {
    const saved = localStorage.getItem("spectra-space-view-mode") || "column";
    const pro = localStorage.getItem("spectra-space-pro") === "true";
    if (!pro && (saved === "treemap" || saved === "sunburst")) return "column";
    return saved;
  });
  const [skipSternWarning, setSkipSternWarning] = useState(
    () => localStorage.getItem("spectraspace_skip_stern_warning") === "true"
  );
  const [isSandboxed, setIsSandboxed] = useState(null);
  const [updateInfo, setUpdateInfo] = useState(null);

  useEffect(() => {
    invoke("check_app_sandboxed")
      .then(setIsSandboxed)
      .catch((err) => {
        console.error("Failed to check if sandboxed:", err);
        Sentry.captureException(err);
      });
  }, []);

  useEffect(() => {
    if (isSandboxed === null || isSandboxed === true) return;

    const autoUpdateEnabled = localStorage.getItem("settings.autoUpdate") !== "false";
    if (!autoUpdateEnabled) return;

    const checkUpdates = async () => {
      try {
        const { check } = await import("@tauri-apps/plugin-updater");
        const includeBeta = localStorage.getItem("settings.includeBeta") === "true";
        const update = await check({
          headers: {
            "x-include-beta": includeBeta ? "true" : "false"
          }
        });
        if (update) {
          setUpdateInfo(update);
          if (modalRef.current) {
            modalRef.current.open("update");
          }
        }
      } catch (err) {
        console.warn("Failed to check for updates on startup:", err);
      }
    };

    const timer = setTimeout(checkUpdates, 2000);
    return () => clearTimeout(timer);
  }, [isSandboxed]);

  function setViewMode(mode) {
    setViewModeState(mode);
    localStorage.setItem("spectra-space-view-mode", mode);
  }

  // --- Refs ---
  const viewPathsRef = useRef({ column: [], list: [], treemap: [], sunburst: [] });
  const homePathRef = useRef("");
  const navigationPathRef = useRef(navigationPath);
  const checkedItemsRef = useRef(checkedItems);
  const scanResultRef = useRef(scanResult);
  const scanStateRef = useRef(scanState);
  const isSandboxedRef = useRef(isSandboxed);
  const pendingLoadsRef = useRef(new Map());
  const scanTriggerSourceRef = useRef("button");
  const scanTypeRef = useRef("home");
  const nudgeTriggerSourceRef = useRef("button_select_folder");
  const targetCleanupModeRef = useRef(null);

  // --- Keep refs in sync ---
  useEffect(() => { navigationPathRef.current = navigationPath; }, [navigationPath]);
  useEffect(() => { scanResultRef.current = scanResult; }, [scanResult]);
  useEffect(() => { scanStateRef.current = scanState; }, [scanState]);
  useEffect(() => { isSandboxedRef.current = isSandboxed; }, [isSandboxed]);
  useEffect(() => {
    checkedItemsRef.current = checkedItems;
    const hasSelection = checkedItems.length > 0 && checkedItems.some(x => scanResult && x.path !== scanResult.path);
    const hasSingleSelection = checkedItems.length === 1 && checkedItems.some(x => scanResult && x.path !== scanResult.path);
    invoke("update_menu_state", { hasSelection, hasSingleSelection }).catch(err => {
      console.error("Failed to update Tauri menu state:", err);
    });
  }, [checkedItems, scanResult]);

  // --- Track previous scan state ---
  useEffect(() => {
    if (scanState === "results" || scanState === "duplicate-finder") {
      setPreviousScanState(scanState);
    }
  }, [scanState]);

  // --- Compose domain hooks ---
  const nav = useNavigation({
    navigationPath, setNavigationPath,
    setCheckedItems,
    scanResult, setScanResult,
    setScanPath,
    viewMode, setViewMode,
    setLoadTrigger,
    setScanState,
    viewPathsRef, scanStateRef, scanResultRef,
    checkedItemsRef, navigationPathRef, pendingLoadsRef
  });

  const scan = useScanEngine({
    setScanState, setScanPath, setDiskStats, setCheckedItems,
    setProgress, setErrorMsg, setDuplicateResults, setScanResult,
    setNavigationPath,
    scanTypeRef, scanTriggerSourceRef, nudgeTriggerSourceRef,
    targetCleanupModeRef, homePathRef, modalRef, viewPathsRef,
    scanStateRef, scanResultRef,
    isSandboxedRef,
    proStatus, telemetry, demoData,
    nav
  });

  const trash = useTrashActions({
    checkedItems, setCheckedItems,
    scanResult, setScanResult,
    navigationPath, setNavigationPath,
    viewMode,
    homePathRef, modalRef, viewPathsRef,
    scanResultRef, navigationPathRef,
    demoData, telemetry
  });

  const prefs = usePreferences({
    activeLanguage, setActiveLanguage,
    setCheckedItems,
    setSkipSternWarning,
    nudgeTriggerSourceRef,
    telemetry
  });

  // --- Unified handle object ---
  const handle = {
    // Navigation
    columnSelect: nav.columnSelect,
    navigateToDepth: nav.navigateToDepth,
    selectAllInActiveColumn: nav.selectAllInActiveColumn,
    handleViewModeChange: nav.handleViewModeChange,
    // Scan lifecycle
    startScanWithPath: scan.startScanWithPath,
    scanHome: scan.scanHome,
    selectDirectory: scan.selectDirectory,
    scanWholeDisk: scan.scanWholeDisk,
    cancelScan: scan.cancelScan,
    reset: scan.reset,
    selectCleanup: scan.selectCleanup,
    // Trash operations
    triggerTrash: trash.triggerTrash,
    confirmTrash: trash.confirmTrash,
    executeActualTrash: trash.executeActualTrash,
    trashPaths: trash.trashPaths,
    // Preferences
    changeLanguage: prefs.changeLanguage,
    resetWarnings: prefs.resetWarnings,
    handleSkipSternWarningChange: prefs.handleSkipSternWarningChange
  };

  // --- Context value ---
  const value = {
    scanState, setScanState, previousScanState,
    duplicateResults, setDuplicateResults,
    diskStats, checkedItems, setCheckedItems,
    progress, scanResult, scanPath,
    navigationPath, loadTrigger,
    errorMsg, setErrorMsg,
    activeLanguage, viewMode, skipSternWarning, isSandboxed,
    demoData, updateInfo, setUpdateInfo,
    // Refs (for menu/keyboard listeners)
    scanTriggerSourceRef, nudgeTriggerSourceRef,
    scanStateRef, scanResultRef, checkedItemsRef, viewPathsRef,
    isSandboxedRef,
    // Actions
    handle,
    // Bridge helpers
    _setModalRef: (m) => { modalRef.current = m; },
    trackUpgradeInterest: prefs.trackUpgradeInterest
  };

  return (
    <AppStateContext value={value}>
      {children}
    </AppStateContext>
  );
}
