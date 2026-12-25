import React, { useState, useEffect, useRef } from "react";
import { detectLanguage, getLanguageChoice, setLanguage } from "../i18n";
import { invoke } from "../utils";
import useNavigation from "../hooks/useNavigation";
import useScanEngine from "../hooks/useScanEngine";
import useTrashActions from "../hooks/useTrashActions";
import usePreferences from "../hooks/usePreferences";
import { AppStateContext } from "./AppStateContext";

/** Holds the app's state and passes it, with the actions on it, to every component. */
export default function AppStateProvider({ children, demoData }) {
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
  const [languageChoice, setLanguageChoice] = useState(getLanguageChoice);
  const [activeLanguage, setActiveLanguage] = useState(() => {
    const language = languageChoice || detectLanguage();
    setLanguage(language);
    return language;
  });
  const [viewMode, setViewModeState] = useState(
    () => localStorage.getItem("spectra-space-view-mode") || "column"
  );
  const [skipSternWarning, setSkipSternWarning] = useState(
    () => localStorage.getItem("spectraspace_skip_stern_warning") === "true"
  );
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
  const pendingLoadsRef = useRef(new Map());

  // --- Keep refs in sync ---
  useEffect(() => { navigationPathRef.current = navigationPath; }, [navigationPath]);
  useEffect(() => { scanResultRef.current = scanResult; }, [scanResult]);
  useEffect(() => { scanStateRef.current = scanState; }, [scanState]);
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
    homePathRef, modalRef, viewPathsRef,
    scanStateRef, scanResultRef, pendingLoadsRef,
    demoData,
    nav
  });

  const trash = useTrashActions({
    checkedItems, setCheckedItems,
    scanResult, setScanResult,
    setNavigationPath,
    viewMode,
    homePathRef, modalRef, viewPathsRef,
    scanResultRef, navigationPathRef,
    demoData
  });

  const prefs = usePreferences({
    activeLanguage, setActiveLanguage,
    languageChoice, setLanguageChoice,
    setCheckedItems,
    setSkipSternWarning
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
    activeLanguage, languageChoice, viewMode, skipSternWarning,
    demoData,
    // Refs (for menu/keyboard listeners)
    scanStateRef, scanResultRef, checkedItemsRef, viewPathsRef,
    // Actions
    handle,
    // Bridge helpers
    _setModalRef: (m) => { modalRef.current = m; }
  };

  return (
    <AppStateContext value={value}>
      {children}
    </AppStateContext>
  );
}
