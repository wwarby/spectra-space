import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

// Import layout components
import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";

// Import screens
import WelcomeScreen from "./components/screens/WelcomeScreen/WelcomeScreen";
import ScanningScreen from "./components/screens/ScanningScreen/ScanningScreen";
import ResultsScreen from "./components/screens/ResultsScreen/ResultsScreen";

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
import { removePathAndRecalculate, prepareTree, isBlockedPath, shouldShowSternWarning } from "./utils";

function generateLargeDemoTree() {
  const root = {
    name: "User Home Directory",
    path: "/Users/demo-user",
    is_dir: true,
    file_type: "Other",
    children: []
  };

  // 1. Pictures folder
  const pictures = {
    name: "Pictures",
    path: "/Users/demo-user/Pictures",
    is_dir: true,
    file_type: "Media",
    children: []
  };
  root.children.push(pictures);

  // Photos Library
  pictures.children.push({
    name: "Photos Library.photoslibrary",
    path: "/Users/demo-user/Pictures/Photos Library.photoslibrary",
    is_dir: false,
    size: 45291834921,
    file_type: "Media"
  });

  // Screenshots - 350 files
  const screenshots = {
    name: "Screenshots",
    path: "/Users/demo-user/Pictures/Screenshots",
    is_dir: true,
    file_type: "Media",
    children: []
  };
  pictures.children.push(screenshots);
  for (let i = 1; i <= 350; i++) {
    const size = Math.floor(Math.random() * 8000000) + 1200000; // 1.2MB - 9.2MB
    screenshots.children.push({
      name: `Screenshot 2026-05-${String(Math.floor(i / 12) + 1).padStart(2, "0")}_${String(Math.floor(Math.random() * 24)).padStart(2, "0")}${String(Math.floor(Math.random() * 60)).padStart(2, "0")}00.png`,
      path: `/Users/demo-user/Pictures/Screenshots/Screenshot_${i}.png`,
      is_dir: false,
      size,
      file_type: "Media"
    });
  }

  // Wallpapers
  const wallpapers = {
    name: "Wallpapers",
    path: "/Users/demo-user/Pictures/Wallpapers",
    is_dir: true,
    file_type: "Media",
    children: []
  };
  pictures.children.push(wallpapers);
  wallpapers.children.push(
    { name: "Cosmic Nebula 8K.jpg", path: "/Users/demo-user/Pictures/Wallpapers/Cosmic Nebula 8K.jpg", is_dir: false, size: 24918203, file_type: "Media" },
    { name: "Ocean Sunset 4K.webp", path: "/Users/demo-user/Pictures/Wallpapers/Ocean Sunset 4K.webp", is_dir: false, size: 8291042, file_type: "Media" },
    { name: "UltraRaw Drone Shot.tiff", path: "/Users/demo-user/Pictures/Wallpapers/UltraRaw Drone Shot.tiff", is_dir: false, size: 3194956253, file_type: "Media" }
  );

  // 2. Developer folder - 48,000 files in node_modules packages
  const developer = {
    name: "Developer",
    path: "/Users/demo-user/Developer",
    is_dir: true,
    file_type: "Code",
    children: []
  };
  root.children.push(developer);

  const reactProject = {
    name: "react-native-project",
    path: "/Users/demo-user/Developer/react-native-project",
    is_dir: true,
    file_type: "Code",
    children: []
  };
  developer.children.push(reactProject);

  const nodeModules = {
    name: "node_modules",
    path: "/Users/demo-user/Developer/react-native-project/node_modules",
    is_dir: true,
    file_type: "Code",
    children: []
  };
  reactProject.children.push(nodeModules);

  const packageNames = [
    "react", "react-native", "typescript", "rxjs", "lodash", "chalk", "express", "jest", 
    "eslint", "prettier", "webpack", "babel-core", "rollup", "postcss", "vite", "lucide-react",
    "uuid", "axios", "glob", "semver", "minimist", "rimraf", "mkdirp", "fs-extra", "debug", 
    "inquirer", "commander", "ajv", "bluebird", "dotenv", "mime", "ws", "yaml", "yargs"
  ];

  const numPackages = 120;
  const filesPerPackage = 390; // ~46,800 files total

  for (let p = 0; p < numPackages; p++) {
    const pkgName = packageNames[p % packageNames.length] + (p >= packageNames.length ? `-${Math.floor(p / packageNames.length)}` : "");
    const pkgDir = {
      name: pkgName,
      path: `${nodeModules.path}/${pkgName}`,
      is_dir: true,
      file_type: "Code",
      children: []
    };
    nodeModules.children.push(pkgDir);

    const subdirs = ["lib", "src", "dist", "node_modules"];
    const subdirObjects = subdirs.map(name => {
      const s = {
        name,
        path: `${pkgDir.path}/${name}`,
        is_dir: true,
        file_type: "Code",
        children: []
      };
      pkgDir.children.push(s);
      return s;
    });

    for (let f = 0; f < filesPerPackage; f++) {
      const isSub = Math.random() > 0.2;
      const targetDir = isSub ? subdirObjects[Math.floor(Math.random() * subdirObjects.length)] : pkgDir;
      const size = Math.floor(Math.random() * 18000) + 180; // 180B to 18KB
      
      let fileExt = "js";
      let fType = "Code";
      const roll = Math.random();
      if (roll < 0.6) {
        fileExt = "js";
      } else if (roll < 0.85) {
        fileExt = "json";
        fType = "Document";
      } else {
        fileExt = "md";
        fType = "Document";
      }

      targetDir.children.push({
        name: `index_${f}.${fileExt}`,
        path: `${targetDir.path}/index_${f}.${fileExt}`,
        is_dir: false,
        size,
        file_type: fType
      });
    }
  }

  // iOS Pods - 2.19 GB pod dependencies
  const iosDir = {
    name: "ios",
    path: `${reactProject.path}/ios`,
    is_dir: true,
    file_type: "Code",
    children: [
      {
        name: "Pods",
        path: `${reactProject.path}/ios/Pods`,
        is_dir: true,
        file_type: "Code",
        children: [
          { name: "Podfile.lock", path: `${reactProject.path}/ios/Pods/Podfile.lock`, is_dir: false, size: 84920, file_type: "Code" },
          { name: "FBSDKCoreKit.framework", path: `${reactProject.path}/ios/Pods/FBSDKCoreKit.framework`, is_dir: false, size: 450000000, file_type: "Code" },
          { name: "FirebaseCore.framework", path: `${reactProject.path}/ios/Pods/FirebaseCore.framework`, is_dir: false, size: 650000000, file_type: "Code" },
          { name: "GoogleAppMeasurement.framework", path: `${reactProject.path}/ios/Pods/GoogleAppMeasurement.framework`, is_dir: false, size: 1094735380, file_type: "Code" }
        ]
      },
      { name: "build", path: `${reactProject.path}/ios/build`, is_dir: true, size: 296227939, file_type: "Code" }
    ]
  };
  reactProject.children.push(iosDir);

  // 3. Downloads folder - archives and installers
  const downloads = {
    name: "Downloads",
    path: "/Users/demo-user/Downloads",
    is_dir: true,
    file_type: "Archive",
    children: []
  };
  root.children.push(downloads);

  downloads.children.push(
    { name: "Xcode_15.3_Beta_2.dmg", path: "/Users/demo-user/Downloads/Xcode_15.3_Beta_2.dmg", is_dir: false, size: 13948201948, file_type: "Archive" },
    { name: "macOS_Sonoma_14.4_Installer.iso", path: "/Users/demo-user/Downloads/macOS_Sonoma_14.4_Installer.iso", is_dir: false, size: 11849203841, file_type: "Archive" },
    { name: "Archived_Logs_2025Q4.tar.gz", path: "/Users/demo-user/Downloads/Archived_Logs_2025Q4.tar.gz", is_dir: false, size: 6291048203, file_type: "Archive" },
    { name: "Demo Video Screencast.mp4", path: "/Users/demo-user/Downloads/Demo Video Screencast.mp4", is_dir: false, size: 2037960699, file_type: "Media" }
  );

  // 350 files in Downloads
  for (let i = 1; i <= 350; i++) {
    const size = Math.floor(Math.random() * 92000000) + 1200000; // 1.2MB - 93.2MB
    const roll = Math.random();
    let name = `Dataset_Part_${i}.zip`;
    let type = "Archive";
    if (roll < 0.4) {
      name = `Document_${i}.pdf`;
      type = "Document";
    } else if (roll < 0.8) {
      name = `Archive_Backup_${i}.zip`;
      type = "Archive";
    } else {
      name = `Vocal_Recording_${i}.wav`;
      type = "Media";
    }
    downloads.children.push({
      name,
      path: `/Users/demo-user/Downloads/${name}`,
      is_dir: false,
      size,
      file_type: type
    });
  }

  // 4. Documents folder
  const documents = {
    name: "Documents",
    path: "/Users/demo-user/Documents",
    is_dir: true,
    file_type: "Document",
    children: []
  };
  root.children.push(documents);

  const presentations = {
    name: "Presentations",
    path: "/Users/demo-user/Documents/Presentations",
    is_dir: true,
    file_type: "Document",
    children: [
      { name: "Keynote_Final_Pitch_Deck.key", path: "/Users/demo-user/Documents/Presentations/Keynote_Final_Pitch_Deck.key", is_dir: false, size: 4829104820, file_type: "Document" },
      { name: "Annual_Review_2026.pptx", path: "/Users/demo-user/Documents/Presentations/Annual_Review_2026.pptx", is_dir: false, size: 2849104820, file_type: "Document" },
      { name: "Assets_Showcase_HQ.pdf", path: "/Users/demo-user/Documents/Presentations/Assets_Showcase_HQ.pdf", is_dir: false, size: 1803809842, file_type: "Document" }
    ]
  };
  documents.children.push(presentations);
  documents.children.push(
    { name: "Financials_2026_Audit.xlsx", path: "/Users/demo-user/Documents/Financials_2026_Audit.xlsx", is_dir: false, size: 3491820391, file_type: "Document" },
    { name: "Machine_Learning_Notes.pdf", path: "/Users/demo-user/Documents/Machine_Learning_Notes.pdf", is_dir: false, size: 1948203859, file_type: "Document" }
  );

  // Invoices - 450 documents
  const invoices = {
    name: "Invoices",
    path: "/Users/demo-user/Documents/Invoices",
    is_dir: true,
    file_type: "Document",
    children: []
  };
  documents.children.push(invoices);
  for (let i = 1; i <= 450; i++) {
    invoices.children.push({
      name: `Invoice_2026_Q${Math.floor(Math.random() * 4) + 1}_${String(i).padStart(3, "0")}.pdf`,
      path: `/Users/demo-user/Documents/Invoices/Invoice_${i}.pdf`,
      is_dir: false,
      size: Math.floor(Math.random() * 480000) + 48000, // 48KB to 528KB
      file_type: "Document"
    });
  }

  // 5. Library / Caches - cache databases (1,200 files)
  const library = {
    name: "Library",
    path: "/Users/demo-user/Library",
    is_dir: true,
    file_type: "System",
    children: []
  };
  root.children.push(library);

  const caches = {
    name: "Caches",
    path: "/Users/demo-user/Library/Caches",
    is_dir: true,
    file_type: "System",
    children: []
  };
  library.children.push(caches);

  for (let i = 1; i <= 1200; i++) {
    caches.children.push({
      name: `cache_db_${i}.db`,
      path: `/Users/demo-user/Library/Caches/cache_db_${i}.db`,
      is_dir: false,
      size: Math.floor(Math.random() * 950000) + 2000, // 2KB to 952KB
      file_type: "System"
    });
  }

  // Assign random created/modified times recursively to all generated nodes
  const now = Date.now();
  const oneMonthMs = 30 * 24 * 60 * 60 * 1000;

  function assignDates(node) {
    node.created = now - Math.floor(Math.random() * 8 * oneMonthMs);
    node.modified = node.created + Math.floor(Math.random() * (now - node.created));

    if (node.is_dir && node.children) {
      node.children.forEach(assignDates);
    }
  }
  assignDates(root);

  return root;
}

const FAKE_DEMO_TREE = generateLargeDemoTree();

function App() {
  const [scanState, setScanState] = useState("welcome"); // welcome | scanning | results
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
  const [navigationPath, setNavigationPath] = useState([]); // Array of nodes in current path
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
  const [useDemoData, setUseDemoData] = useState(() => localStorage.getItem("spectra-space-demo-data") === "true");

  // Refs for tracking navigation state in callbacks
  const navigationPathRef = useRef(navigationPath);
  const checkedItemsRef = useRef(checkedItems);
  const scanResultRef = useRef(scanResult);
  const scanStateRef = useRef(scanState);
  const pendingLoadsRef = useRef(new Map()); // path -> Promise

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
    invoke("update_menu_state", { hasSelection }).catch(err => {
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
  useEffect(() => {
    useDemoDataRef.current = useDemoData;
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
      setScanState("results");
    } else {
      if (scanResultRef.current && scanResultRef.current.path === "/Users/demo-user") {
        setScanResult(null);
        setNavigationPath([]);
        setCheckedItems([]);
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
      try {
        const stats = await invoke("get_disk_space", { path: "/" });
        setDiskStats(stats);
      } catch (e) {
        console.error("Failed to load initial disk stats", e);
      }
    }
    loadStats();
  }, []);

  useEffect(() => {
    let unlistenProgress;
    let unlistenStarted;
    
    async function initListeners() {
      unlistenProgress = await listen("scan-progress", (event) => {
        setProgress(event.payload);
      });
      unlistenStarted = await listen("scan-started", () => {
        scanStartTimeRef.current = performance.now();
      });
    }
    
    initListeners();
    
    return () => {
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
      setScanState("scanning");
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
          setScanState("results");
          return;
        }

        try {
          const stats = await invoke("get_disk_space", { path });
          setDiskStats(stats);
        } catch {
          // Ignore
        }

        try {
          const result = await invoke("start_scan", { path });
          if (result && result.tree) {
            scanBlockedTimeRef.current = result.blocked_time_ms || 0;
            setScanResult(result.tree);
            setNavigationPath([result.tree]);
            setCheckedItems([result.tree]);
            setScanState("results");
            eagerLoadChildrenOf(result.tree);
            
            try {
              const stats = await invoke("get_disk_space", { path });
              setDiskStats(stats);
            } catch {
              // Ignore
            }
          } else {
            setScanState("welcome");
            activeSessionRef.current = false;
          }
        } catch (err) {
          setErrorMsg(err.toString());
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
      setScanState("welcome");
      try {
        await invoke("clear_scan_state");
      } catch (err) {
        console.error("Failed to clear scan state:", err);
      }
    },

    columnSelect: async (colIdx, item) => {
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
      const itemsToDelete = checkedItems;
      if (itemsToDelete.length === 0) return;

      try {
        if (!useDemoDataRef.current) {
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
    let unlistenSuccess;
    let unlistenFailed;
    let unlistenRestoreFinished;

    async function setupStoreKitListeners() {
      unlistenSuccess = await listen("pro-purchased-success", (_event) => {
        setIsPro(true);
        setIsRestoring(false);
        setShowUpgradeModal(false);
        setShowUpgradeSuccessModal(true);
        
        import("@sentry/react").then((Sentry) => {
          Sentry.metrics.count("pro_purchase_completed", 1, {
            attributes: {
              ...telemetryInfoRef.current
            }
          });
        });
      });

      unlistenFailed = await listen("pro-purchased-failed", (event) => {
        const errorMsg = event.payload || t("err_purchase_cancelled");
        setErrorMsg(errorMsg);
        setIsRestoring(false);
      });

      unlistenRestoreFinished = await listen("pro-restore-finished", (_event) => {
        setIsRestoring(false);
        setIsPro((currentPro) => {
          if (!currentPro) {
            setErrorMsg(t("err_no_purchases"));
          }
          return currentPro;
        });
      });
    }

    setupStoreKitListeners();

    return () => {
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
    const unlisteners = [];

    async function setupMenuListeners() {
      unlisteners.push(await listen("menu-about", () => {
        setShowAboutModal(true);
      }));
      unlisteners.push(await listen("menu-select-folder", () => {
        scanTriggerSourceRef.current = "menu";
        handle.selectDirectory();
      }));
      unlisteners.push(await listen("menu-scan-whole-disk", () => {
        scanTriggerSourceRef.current = "menu";
        handle.scanWholeDisk();
      }));
      unlisteners.push(await listen("menu-select-all", () => {
        handle.selectAllInActiveColumn();
      }));
      unlisteners.push(await listen("menu-move-to-trash", () => {
        if (scanStateRef.current === "results" && checkedItemsRef.current.length > 0) {
          const hasRootNode = checkedItemsRef.current.some(x => x.path === scanResultRef.current.path);
          if (!hasRootNode) {
            handle.triggerTrash(checkedItemsRef.current);
          }
        }
      }));
      unlisteners.push(await listen("menu-scan-home", () => {
        scanTriggerSourceRef.current = "menu";
        handle.scanHome();
      }));
      unlisteners.push(await listen("menu-open", () => {
        if (scanStateRef.current === "results" && checkedItemsRef.current.length > 0) {
          checkedItemsRef.current.forEach(item => {
            invoke("open_item", { path: item.path }).catch(err => console.error(err));
          });
        }
      }));
      unlisteners.push(await listen("menu-reveal", () => {
        if (scanStateRef.current === "results" && checkedItemsRef.current.length > 0) {
          const item = checkedItemsRef.current[checkedItemsRef.current.length - 1];
          invoke("quicklook_item", { path: item.path }).catch(err => console.error(err));
        }
      }));
      unlisteners.push(await listen("menu-quick-view", () => {
        if (scanStateRef.current === "results" && checkedItemsRef.current.length > 0) {
          const item = checkedItemsRef.current[checkedItemsRef.current.length - 1];
          invoke("quicklook_preview", { path: item.path }).catch(err => console.error(err));
        }
      }));
      unlisteners.push(await listen("menu-copy-path", () => {
        if (scanStateRef.current === "results" && checkedItemsRef.current.length > 0) {
          const item = checkedItemsRef.current[checkedItemsRef.current.length - 1];
          navigator.clipboard.writeText(item.path)
            .catch(err => console.error("Failed to copy path to clipboard:", err));
        }
      }));
      unlisteners.push(await listen("menu-set-pro", (event) => {
        setIsPro(event.payload);
      }));
      unlisteners.push(await listen("menu-set-demo-data", (event) => {
        setUseDemoData(event.payload);
      }));
      unlisteners.push(await listen("menu-change-lang", (event) => {
        const langCode = event.payload;
        setLanguage(langCode);
        setActiveLanguage(langCode);
        setCheckedItems(prev => [...prev]);
      }));
      unlisteners.push(await listen("menu-reset-warnings", () => {
        localStorage.removeItem("spectraspace_skip_stern_warning");
        setSkipSternWarning(false);
        alert(t("warnings_reset_msg"));
      }));
    }

    setupMenuListeners();

    return () => {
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
        if (scanState === "results" && checkedItems.length > 0) {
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

      if (scanState === "results" && navigationPath.length > 0) {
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
  }, [scanState, checkedItems, navigationPath, scanResult]);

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
          onScanHome={handle.scanHome}
          onSelectFolder={handle.selectDirectory}
          onScanWholeDisk={handle.scanWholeDisk}
          onShowUpgradeModal={setShowUpgradeModal}
          scanTriggerSourceRef={scanTriggerSourceRef}
          nudgeTriggerSourceRef={nudgeTriggerSourceRef}
        />
      )}

      {scanState === "scanning" && (
        <ScanningScreen 
          progress={progress} 
          onCancelScan={handle.cancelScan} 
        />
      )}

      {scanState === "results" && scanResult && (
        <ResultsScreen
          navigationPath={navigationPath}
          checkedItems={checkedItems}
          scanResult={scanResult}
          onColumnSelect={handle.columnSelect}
          onCheckedChange={setCheckedItems}
          onTriggerTrash={handle.triggerTrash}
          onNavigateToDepth={(depth) => {
            const newPath = navigationPath.slice(0, depth + 1);
            setNavigationPath(newPath);
            setCheckedItems([newPath[newPath.length - 1]]);
          }}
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
