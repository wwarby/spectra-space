import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { 
  HardDrive, 
  FolderOpen, 
  Trash2, 
  RefreshCw, 
  ArrowLeft, 
  Folder, 
  File, 
  Info,
  Home,
  ShieldAlert
} from "lucide-react";
import ColumnView from "./components/ColumnView";
import DistributionChart from "./components/DistributionChart";
import logoSquare from "./assets/logo_square.jpg";
import { t, setLanguage, getActiveLanguage } from "./i18n";
import "./App.css";

import { formatBytes, removePathAndRecalculate, prepareTree, isBlockedPath, shouldShowSternWarning } from "./utils";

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
    } catch (e) {}

    const screen_size = `${window.screen.width}x${window.screen.height}`;
    const language = activeLanguage || getActiveLanguage() || navigator.language || "en";

    // Set fallback/initial values
    telemetryInfoRef.current = {
      os_version: "macOS Unknown",
      device: "Mac",
      screen_size,
      country,
      language
    };

    // Query Rust backend for exact system info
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

        // Initialize Sentry global tags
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
  }, []);

  useEffect(() => {
    navigationPathRef.current = navigationPath;
  }, [navigationPath]);

  useEffect(() => {
    checkedItemsRef.current = checkedItems;
    // Update menu state based on whether checkedItems has any active selections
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
  }, [useDemoData]);

  useEffect(() => {
    localStorage.setItem("spectra-space-language", activeLanguage);
    telemetryInfoRef.current.language = activeLanguage;
    import("@sentry/react").then((Sentry) => {
      Sentry.setTag("language", activeLanguage);
    });
  }, [activeLanguage]);

  // Tracks which nudge trigger opened the modal
  const nudgeTriggerSourceRef = useRef("button_select_folder"); // button_select_folder | button_scan_disk | banner_nudge | menu_select_folder | menu_scan_disk

  // Telemetry: increment Sentry conversion funnel view metric (interest) with nudge origin tags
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

  // Fetch disk stats on mount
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

  // Listen to Tauri scan-progress events
  useEffect(() => {
    let unlistenFn;
    
    async function initListener() {
      unlistenFn = await listen("scan-progress", (event) => {
        setProgress(event.payload);
      });
    }
    
    initListener();
    
    return () => {
      if (unlistenFn) unlistenFn();
    };
  }, []);

const FAKE_DEMO_TREE = {
  name: "User Home Directory",
  path: "/Users/demo-user",
  is_dir: true,
  size: 154823901452, // 154.82 GB
  file_type: "Other",
  children: [
    {
      name: "Pictures",
      path: "/Users/demo-user/Pictures",
      is_dir: true,
      size: 53245912803, // 53.24 GB
      file_type: "Media",
      children: [
        { name: "Photos Library.photoslibrary", path: "/Users/demo-user/Pictures/Photos Library.photoslibrary", is_dir: false, size: 45291834921, file_type: "Media" },
        {
          name: "Screenshots",
          path: "/Users/demo-user/Pictures/Screenshots",
          is_dir: true,
          size: 4725912384,
          file_type: "Media",
          children: [
            { name: "Screenshot 2026-06-01_120155.png", path: "/Users/demo-user/Pictures/Screenshots/Screenshot 2026-06-01_120155.png", is_dir: false, size: 8492031, file_type: "Media" },
            { name: "Screenshot 2026-06-02_094401.png", path: "/Users/demo-user/Pictures/Screenshots/Screenshot 2026-06-02_094401.png", is_dir: false, size: 12948203, file_type: "Media" },
            { name: "App Store Mockup Main.psd", path: "/Users/demo-user/Pictures/Screenshots/App Store Mockup Main.psd", is_dir: false, size: 284918239, file_type: "Media" },
            { name: "Screencast Demo HD.mov", path: "/Users/demo-user/Pictures/Screenshots/Screencast Demo HD.mov", is_dir: false, size: 4419553911, file_type: "Media" }
          ]
        },
        {
          name: "Wallpapers",
          path: "/Users/demo-user/Pictures/Wallpapers",
          is_dir: true,
          size: 3228165498,
          file_type: "Media",
          children: [
            { name: "Cosmic Nebula 8K.jpg", path: "/Users/demo-user/Pictures/Wallpapers/Cosmic Nebula 8K.jpg", is_dir: false, size: 24918203, file_type: "Media" },
            { name: "Ocean Sunset 4K.webp", path: "/Users/demo-user/Pictures/Wallpapers/Ocean Sunset 4K.webp", is_dir: false, size: 8291042, file_type: "Media" },
            { name: "UltraRaw Drone Shot.tiff", path: "/Users/demo-user/Pictures/Wallpapers/UltraRaw Drone Shot.tiff", is_dir: false, size: 3194956253, file_type: "Media" }
          ]
        }
      ]
    },
    {
      name: "Developer",
      path: "/Users/demo-user/Developer",
      is_dir: true,
      size: 42819034928, // 42.81 GB
      file_type: "Code",
      children: [
        {
          name: "react-native-project",
          path: "/Users/demo-user/Developer/react-native-project",
          is_dir: true,
          size: 21948201552,
          file_type: "Code",
          children: [
            {
              name: "node_modules",
              path: "/Users/demo-user/Developer/react-native-project/node_modules",
              is_dir: true,
              size: 18291048203,
              file_type: "Code",
              children: [
                { name: "typescript", path: "/Users/demo-user/Developer/react-native-project/node_modules/typescript", is_dir: true, size: 94820199, file_type: "Code" },
                { name: "react-native", path: "/Users/demo-user/Developer/react-native-project/node_modules/react-native", is_dir: true, size: 284918203, file_type: "Code" },
                { name: "rxjs", path: "/Users/demo-user/Developer/react-native-project/node_modules/rxjs", is_dir: true, size: 12948203, file_type: "Code" }
              ]
            },
            {
              name: "ios",
              path: "/Users/demo-user/Developer/react-native-project/ios",
              is_dir: true,
              size: 2491048239,
              file_type: "Code",
              children: [
                { name: "Pods", path: "/Users/demo-user/Developer/react-native-project/ios/Pods", is_dir: true, size: 2194820300, file_type: "Code" },
                { name: "build", path: "/Users/demo-user/Developer/react-native-project/ios/build", is_dir: true, size: 296227939, file_type: "Code" }
              ]
            },
            { name: "android", path: "/Users/demo-user/Developer/react-native-project/android", is_dir: true, size: 1166105110, file_type: "Code" }
          ]
        },
        {
          name: "spectra-space",
          path: "/Users/demo-user/Developer/spectra-space",
          is_dir: true,
          size: 17942813982,
          file_type: "Code",
          children: [
            {
              name: "target",
              path: "/Users/demo-user/Developer/spectra-space/target",
              is_dir: true,
              size: 15928104823,
              file_type: "Code",
              children: [
                {
                  name: "debug",
                  path: "/Users/demo-user/Developer/spectra-space/target/debug",
                  is_dir: true,
                  size: 11928104823,
                  file_type: "Code",
                  children: [
                    { name: "libspectra_space.dylib", path: "/Users/demo-user/Developer/spectra-space/target/debug/libspectra_space.dylib", is_dir: false, size: 849201948, file_type: "System" },
                    { name: "incremental", path: "/Users/demo-user/Developer/spectra-space/target/debug/incremental", is_dir: true, size: 11078902875, file_type: "Code" }
                  ]
                },
                { name: "release", path: "/Users/demo-user/Developer/spectra-space/target/release", is_dir: true, size: 4000000000, file_type: "Code" }
              ]
            },
            { name: "node_modules", path: "/Users/demo-user/Developer/spectra-space/node_modules", is_dir: true, size: 2014709159, file_type: "Code" }
          ]
        },
        {
          name: "python-ml-model",
          path: "/Users/demo-user/Developer/python-ml-model",
          is_dir: true,
          size: 2928019394,
          file_type: "Code",
          children: [
            { name: "venv", path: "/Users/demo-user/Developer/python-ml-model/venv", is_dir: true, size: 1829104823, file_type: "Code" },
            { name: "weights.bin", path: "/Users/demo-user/Developer/python-ml-model/weights.bin", is_dir: false, size: 1098914571, file_type: "System" }
          ]
        }
      ]
    },
    {
      name: "Downloads",
      path: "/Users/demo-user/Downloads",
      is_dir: true,
      size: 34918235082, // 34.91 GB
      file_type: "Archive",
      children: [
        { name: "Xcode_15.3_Beta_2.dmg", path: "/Users/demo-user/Downloads/Xcode_15.3_Beta_2.dmg", is_dir: false, size: 13948201948, file_type: "Archive" },
        { name: "macOS_Sonoma_14.4_Installer.iso", path: "/Users/demo-user/Downloads/macOS_Sonoma_14.4_Installer.iso", is_dir: false, size: 11849203841, file_type: "Archive" },
        { name: "Archived_Logs_2025Q4.tar.gz", path: "/Users/demo-user/Downloads/Archived_Logs_2025Q4.tar.gz", is_dir: false, size: 6291048203, file_type: "Archive" },
        { name: "Demo Video Screencast.mp4", path: "/Users/demo-user/Downloads/Demo Video Screencast.mp4", is_dir: false, size: 2037960699, file_type: "Media" },
        { name: "scratch_script.py", path: "/Users/demo-user/Downloads/scratch_script.py", is_dir: false, size: 791820391, file_type: "Code" }
      ]
    },
    {
      name: "Documents",
      path: "/Users/demo-user/Documents",
      is_dir: true,
      size: 19328104823, // 19.32 GB
      file_type: "Document",
      children: [
        {
          name: "Presentations",
          path: "/Users/demo-user/Documents/Presentations",
          is_dir: true,
          size: 9482019482,
          file_type: "Document",
          children: [
            { name: "Keynote_Final_Pitch_Deck.key", path: "/Users/demo-user/Documents/Presentations/Keynote_Final_Pitch_Deck.key", is_dir: false, size: 4829104820, file_type: "Document" },
            { name: "Annual_Review_2026.pptx", path: "/Users/demo-user/Documents/Presentations/Annual_Review_2026.pptx", is_dir: false, size: 2849104820, file_type: "Document" },
            { name: "Assets_Showcase_HQ.pdf", path: "/Users/demo-user/Documents/Presentations/Assets_Showcase_HQ.pdf", is_dir: false, size: 1803809842, file_type: "Document" }
          ]
        },
        { name: "Financials_2026_Audit.xlsx", path: "/Users/demo-user/Documents/Financials_2026_Audit.xlsx", is_dir: false, size: 3491820391, file_type: "Document" },
        { name: "Machine_Learning_Notes.pdf", path: "/Users/demo-user/Documents/Machine_Learning_Notes.pdf", is_dir: false, size: 1948203859, file_type: "Document" },
        {
          name: "Invoices",
          path: "/Users/demo-user/Documents/Invoices",
          is_dir: true,
          size: 4406061091,
          file_type: "Document",
          children: [
            { name: "Q1_Contractors_All.zip", path: "/Users/demo-user/Documents/Invoices/Q1_Contractors_All.zip", is_dir: false, size: 3948203920, file_type: "Archive" },
            { name: "AWS_Billing_Detailed_June.csv", path: "/Users/demo-user/Documents/Invoices/AWS_Billing_Detailed_June.csv", is_dir: false, size: 457857171, file_type: "Document" }
          ]
        }
      ]
    },
    {
      name: "Library",
      path: "/Users/demo-user/Library",
      is_dir: true,
      size: 4582613916, // 4.58 GB
      file_type: "System",
      children: [
        {
          name: "Caches",
          path: "/Users/demo-user/Library/Caches",
          is_dir: true,
          size: 2849182039,
          file_type: "System",
          children: [
            { name: "com.apple.Safari", path: "/Users/demo-user/Library/Caches/com.apple.Safari", is_dir: true, size: 1948203948, file_type: "System" },
            { name: "com.google.Chrome", path: "/Users/demo-user/Library/Caches/com.google.Chrome", is_dir: true, size: 900978091, file_type: "System" }
          ]
        },
        {
          name: "Application Support",
          path: "/Users/demo-user/Library/Application Support",
          is_dir: true,
          size: 1733431877,
          file_type: "System",
          children: [
            { name: "Slack", path: "/Users/demo-user/Library/Application Support/Slack", is_dir: true, size: 1294820391, file_type: "System" },
            { name: "VSCode", path: "/Users/demo-user/Library/Application Support/VSCode", is_dir: true, size: 438611486, file_type: "System" }
          ]
        }
      ]
    },
    {
      name: "Desktop",
      path: "/Users/demo-user/Desktop",
      is_dir: true,
      size: 35467000000,
      file_type: "Other",
      children: [
        {
          name: "Japan_2025",
          path: "/Users/demo-user/Desktop/Japan_2025",
          is_dir: true,
          size: 12554700000,
          file_type: "Media",
          children: [
            { name: "Tokyo_Shibuya_Nightwalk_4K.mov", path: "/Users/demo-user/Desktop/Japan_2025/Tokyo_Shibuya_Nightwalk_4K.mov", is_dir: false, size: 4800000000, file_type: "Media" },
            { name: "Mt_Fuji_Sunrise_Gimbal.mp4", path: "/Users/demo-user/Desktop/Japan_2025/Mt_Fuji_Sunrise_Gimbal.mp4", is_dir: false, size: 3200000000, file_type: "Media" },
            { name: "Raw_Photos_Backup.zip", path: "/Users/demo-user/Desktop/Japan_2025/Raw_Photos_Backup.zip", is_dir: false, size: 2400000000, file_type: "Archive" },
            { name: "Gopro_Footage_Unsorted.tar.gz", path: "/Users/demo-user/Desktop/Japan_2025/Gopro_Footage_Unsorted.tar.gz", is_dir: false, size: 1900000000, file_type: "Archive" },
            { name: "Offline_Maps_Kanto.rar", path: "/Users/demo-user/Desktop/Japan_2025/Offline_Maps_Kanto.rar", is_dir: false, size: 110000000, file_type: "Archive" },
            { name: "Shinkansen_Ambience_Binaural.mp3", path: "/Users/demo-user/Desktop/Japan_2025/Shinkansen_Ambience_Binaural.mp3", is_dir: false, size: 75000000, file_type: "Media" },
            { name: "Japan_Detailed_Itinerary.pdf", path: "/Users/demo-user/Desktop/Japan_2025/Japan_Detailed_Itinerary.pdf", is_dir: false, size: 45000000, file_type: "Document" },
            { name: "Cherry_Blossoms_Kyoto.jpg", path: "/Users/demo-user/Desktop/Japan_2025/Cherry_Blossoms_Kyoto.jpg", is_dir: false, size: 12000000, file_type: "Media" },
            { name: "Tokyo_Hotel_Vouchers.pdf", path: "/Users/demo-user/Desktop/Japan_2025/Tokyo_Hotel_Vouchers.pdf", is_dir: false, size: 8500000, file_type: "Document" },
            { name: "Budget_And_Expenses.xlsx", path: "/Users/demo-user/Desktop/Japan_2025/Budget_And_Expenses.xlsx", is_dir: false, size: 4200000, file_type: "Document" }
          ]
        },
        {
          name: "Swiss_Alps_2026",
          path: "/Users/demo-user/Desktop/Swiss_Alps_2026",
          is_dir: true,
          size: 11596200000,
          file_type: "Media",
          children: [
            { name: "Zermatt_Skiing_GoPro.mov", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Zermatt_Skiing_GoPro.mov", is_dir: false, size: 4200000000, file_type: "Media" },
            { name: "Matterhorn_TimeLapse_8K.mp4", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Matterhorn_TimeLapse_8K.mp4", is_dir: false, size: 2900000000, file_type: "Media" },
            { name: "GoPro_Max_Raw.zip", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/GoPro_Max_Raw.zip", is_dir: false, size: 2800000000, file_type: "Archive" },
            { name: "Drone_4K_Clips_Alpine.tar.gz", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Drone_4K_Clips_Alpine.tar.gz", is_dir: false, size: 1500000000, file_type: "Archive" },
            { name: "SwissPass_Offline_Docs.zip", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/SwissPass_Offline_Docs.zip", is_dir: false, size: 65000000, file_type: "Archive" },
            { name: "Ski_Resort_Guide_Valais.pdf", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Ski_Resort_Guide_Valais.pdf", is_dir: false, size: 52000000, file_type: "Document" },
            { name: "Cowbells_Soundscape.mp3", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Cowbells_Soundscape.mp3", is_dir: false, size: 35000000, file_type: "Media" },
            { name: "Swiss_Rail_Pass_Tickets.pdf", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Swiss_Rail_Pass_Tickets.pdf", is_dir: false, size: 18000000, file_type: "Document" },
            { name: "Alpine_Panorama_View.jpg", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Alpine_Panorama_View.jpg", is_dir: false, size: 15000000, file_type: "Media" },
            { name: "Chalet_Booking_Confirmation.pdf", path: "/Users/demo-user/Desktop/Swiss_Alps_2026/Chalet_Booking_Confirmation.pdf", is_dir: false, size: 6200000, file_type: "Document" }
          ]
        },
        {
          name: "Iceland_Roadtrip",
          path: "/Users/demo-user/Desktop/Iceland_Roadtrip",
          is_dir: true,
          size: 11316100000,
          file_type: "Media",
          children: [
            { name: "Northern_Lights_TimeLapse.mov", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Northern_Lights_TimeLapse.mov", is_dir: false, size: 3500000000, file_type: "Media" },
            { name: "Iceland_Drone_4K.zip", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Iceland_Drone_4K.zip", is_dir: false, size: 3100000000, file_type: "Archive" },
            { name: "Ring_Road_Dashcam_HD.mp4", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Ring_Road_Dashcam_HD.mp4", is_dir: false, size: 2100000000, file_type: "Media" },
            { name: "Backup_SDCard_1.tar.gz", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Backup_SDCard_1.tar.gz", is_dir: false, size: 1700000000, file_type: "Archive" },
            { name: "Geysir_Eruption_SlowMo.mp4", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Geysir_Eruption_SlowMo.mp4", is_dir: false, size: 800000000, file_type: "Media" },
            { name: "Offline_Wiki_Travel.zip", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Offline_Wiki_Travel.zip", is_dir: false, size: 85000000, file_type: "Archive" },
            { name: "Campervan_Rental_Agreement.pdf", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Campervan_Rental_Agreement.pdf", is_dir: false, size: 24000000, file_type: "Document" },
            { name: "Waterfalls_Gopro_Raw.jpg", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Waterfalls_Gopro_Raw.jpg", is_dir: false, size: 22000000, file_type: "Media" },
            { name: "Roadtrip_Route_Guide.pdf", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Roadtrip_Route_Guide.pdf", is_dir: false, size: 14000000, file_type: "Document" },
            { name: "Supermarket_Receipts.pdf", path: "/Users/demo-user/Desktop/Iceland_Roadtrip/Supermarket_Receipts.pdf", is_dir: false, size: 1100000, file_type: "Document" }
          ]
        }
      ]
    }
  ]
};


  // Telemetry trackers
  const scanTriggerSourceRef = useRef("button"); // button | menu
  const scanTypeRef = useRef("home"); // home | folder | disk
  const scanStartTimeRef = useRef(0);
  const deletedFilesCountRef = useRef(0);
  const deletedFoldersCountRef = useRef(0);
  const deletedBytesCountRef = useRef(0);
  const activeSessionRef = useRef(false);

  // Consolidates scan session telemetry into Sentry Transactions (spans) instead of Issues/Error logs
  const sendTelemetrySessionEvent = (outcome) => {
    if (!activeSessionRef.current) return;
    activeSessionRef.current = false;

    const duration = scanStartTimeRef.current > 0 ? Math.round(performance.now() - scanStartTimeRef.current) : 0;
    const payload = {
      outcome, // "completed" | "aborted" | "app_closed"
      scanType: scanTypeRef.current,
      triggerSource: scanTriggerSourceRef.current,
      durationMs: duration,
      deletedFiles: deletedFilesCountRef.current,
      deletedFolders: deletedFoldersCountRef.current,
      deletedBytes: deletedBytesCountRef.current,
      tier: isPro ? "pro" : "free"
    };

    import("@sentry/react").then((Sentry) => {
      // Log custom Sentry metrics for dashboard visualization
      const attributes = {
        tier: payload.tier,
        scan_outcome: payload.outcome,
        scan_type: payload.scanType,
        scan_trigger: payload.triggerSource,
        ...telemetryInfoRef.current
      };

      // 1. Counter for total scans ran
      Sentry.metrics.count("scan_sessions_total", 1, { attributes });

      // 2. Distributions/gauges for numerical metrics
      Sentry.metrics.distribution("scan_session_duration_ms", payload.durationMs, { attributes, unit: "millisecond" });
      Sentry.metrics.distribution("scan_session_deleted_files", payload.deletedFiles, { attributes, unit: "none" });
      Sentry.metrics.distribution("scan_session_deleted_folders", payload.deletedFolders, { attributes, unit: "none" });
      Sentry.metrics.distribution("scan_session_deleted_bytes", payload.deletedBytes, { attributes, unit: "byte" });
    });

    // Reset counts for the next session
    deletedFilesCountRef.current = 0;
    deletedFoldersCountRef.current = 0;
    deletedBytesCountRef.current = 0;
  };

  // Send anonymous exit telemetry on window close
  useEffect(() => {
    const handleBeforeUnload = () => {
      sendTelemetrySessionEvent("app_closed");
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isPro]);

  const startScanWithPath = (path) => {
    // If a session was already active, conclude it before starting a new one
    if (activeSessionRef.current) {
      sendTelemetrySessionEvent("completed");
    }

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
      } catch (e) {}

      try {
        const result = await invoke("start_scan", { path });
        if (result) {
          setScanResult(result);
          setNavigationPath([result]);
          setCheckedItems([result]);
          setScanState("results");
          
          try {
            const stats = await invoke("get_disk_space", { path });
            setDiskStats(stats);
          } catch (e) {}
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
  };

  const handleScanHome = async () => {
    try {
      scanTypeRef.current = "home";
      if (useDemoDataRef.current) {
        startScanWithPath("/Users/demo-user");
        return;
      }
      const homePath = await invoke("get_home_dir");
      if (homePath) {
        startScanWithPath(homePath);
      }
    } catch (err) {
      setErrorMsg("Failed to resolve home directory.");
    }
  };

  const handleSelectDirectory = async () => {
    if (!isProRef.current) {
      nudgeTriggerSourceRef.current = scanTriggerSourceRef.current === "menu" ? "menu_select_folder" : "button_select_folder";
      setShowUpgradeModal(true);
      return;
    }
    try {
      scanTypeRef.current = "folder";
      if (useDemoDataRef.current) {
        startScanWithPath("/Users/demo-user/Developer");
        return;
      }
      const path = await invoke("select_directory");
      if (path) {
        startScanWithPath(path);
      }
    } catch (err) {
      setErrorMsg("Failed to open folder picker.");
    }
  };

  const handleScanWholeDisk = () => {
    if (!isProRef.current) {
      nudgeTriggerSourceRef.current = scanTriggerSourceRef.current === "menu" ? "menu_scan_disk" : "button_scan_disk";
      setShowUpgradeModal(true);
      return;
    }
    scanTypeRef.current = "disk";
    setShowSandboxModal(true);
  };

  const handleCancelScan = async () => {
    await invoke("cancel_scan");
    sendTelemetrySessionEvent("aborted");
    setScanState("welcome");
  };

  const handleReset = () => {
    sendTelemetrySessionEvent("completed");
    setScanResult(null);
    setNavigationPath([]);
    setCheckedItems([]);
    setScanState("welcome");
  };

  const handleColumnSelect = (colIdx, item) => {
    const newPath = navigationPath.slice(0, colIdx + 1);
    newPath.push(item);
    setNavigationPath(newPath);
    setCheckedItems([item]);
  };

  // Helper to select all items in the column with the rightmost selection
  const handleSelectAllInActiveColumn = () => {
    if (scanStateRef.current !== "results" || !scanResultRef.current) return;
    const navPath = navigationPathRef.current;
    const items = checkedItemsRef.current;
    if (navPath.length === 0) return;
    
    // Find the rightmost item selected
    let targetColIdx = 0;
    if (items.length > 0) {
      // Find the deepest column idx that contains one of the checked items
      for (let i = navPath.length - 1; i >= 0; i--) {
        const node = navPath[i];
        if (node.is_dir && node.children && node.children.some(c => items.some(x => x.path === c.path))) {
          targetColIdx = i;
          break;
        }
      }
    } else {
      // Fallback: active column is the last directory in path
      const lastNode = navPath[navPath.length - 1];
      targetColIdx = lastNode.is_dir ? navPath.length - 1 : Math.max(0, navPath.length - 2);
    }
    
    const targetNode = navPath[targetColIdx];
    if (targetNode && targetNode.is_dir && targetNode.children) {
      setCheckedItems(targetNode.children);
    }
  };

  // Listen to Tauri application menu events
  useEffect(() => {
    const unlisteners = [];

    async function setupMenuListeners() {
      unlisteners.push(await listen("menu-about", () => {
        setShowAboutModal(true);
      }));
      unlisteners.push(await listen("menu-select-folder", () => {
        scanTriggerSourceRef.current = "menu";
        handleSelectDirectory();
      }));
      unlisteners.push(await listen("menu-scan-whole-disk", () => {
        scanTriggerSourceRef.current = "menu";
        handleScanWholeDisk();
      }));
      unlisteners.push(await listen("menu-select-all", () => {
        handleSelectAllInActiveColumn();
      }));
      unlisteners.push(await listen("menu-move-to-trash", () => {
        if (scanStateRef.current === "results" && checkedItemsRef.current.length > 0) {
          const hasRootNode = checkedItemsRef.current.some(x => x.path === scanResultRef.current.path);
          if (!hasRootNode) {
            handleTriggerTrash(checkedItemsRef.current);
          }
        }
      }));
      unlisteners.push(await listen("menu-scan-home", () => {
        scanTriggerSourceRef.current = "menu";
        handleScanHome();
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
        // Force state update to refresh local translation tags on UI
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
  }, []);

  // Listen to native StoreKit App Store events
  useEffect(() => {
    let unlistenSuccess;
    let unlistenFailed;
    let unlistenRestoreFinished;

    async function setupStoreKitListeners() {
      unlistenSuccess = await listen("pro-purchased-success", (event) => {
        setIsPro(true);
        setIsRestoring(false);
        setShowUpgradeModal(false);
        setShowUpgradeSuccessModal(true);
        
        // Telemetry: increment Sentry conversion purchase metrics
        import("@sentry/react").then((Sentry) => {
          Sentry.metrics.count("pro_purchase_completed", 1, {
            attributes: {
              ...telemetryInfoRef.current
            }
          });
        });
      });

      unlistenFailed = await listen("pro-purchased-failed", (event) => {
        const errorMsg = event.payload || "Purchase failed or was cancelled.";
        setErrorMsg(errorMsg);
        setIsRestoring(false);
      });

      unlistenRestoreFinished = await listen("pro-restore-finished", (event) => {
        setIsRestoring(false);
        setIsPro((currentPro) => {
          if (!currentPro) {
            setErrorMsg("No previous Pro purchases found for this Apple Account.");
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

  const handleTriggerTrash = (items = checkedItems) => {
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
  };

  const handleConfirmTrash = () => {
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
      handleExecuteActualTrash();
    }
  };

  const handleExecuteActualTrash = async () => {
    setShowSternWarningModal(false);
    const itemsToDelete = checkedItems;
    if (itemsToDelete.length === 0) return;

    try {
      let updatedTree = scanResult;

      for (const item of itemsToDelete) {
        try {
          if (!useDemoDataRef.current) {
            await invoke("trash_item", { path: item.path });
          }
          updatedTree = removePathAndRecalculate(updatedTree, item.path);
          
          // Accumulate deleted stats recursively for each deleted node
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

        } catch (err) {
          console.error(`Failed to delete "${item.name}":`, err);
        }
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
  };

  // Listen for global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Prevent shortcut interference if typing in input fields
      if (
        document.activeElement &&
        (document.activeElement.tagName === "INPUT" ||
          document.activeElement.tagName === "TEXTAREA" ||
          document.activeElement.isContentEditable)
      ) {
        return;
      }

      // Spacebar: QuickLook
      if (e.code === "Space" || e.key === " ") {
        if (scanState === "results" && checkedItems.length > 0) {
          e.preventDefault();
          const targetItem = checkedItems[0];
          invoke("quicklook_preview", { path: targetItem.path }).catch((err) => {
            console.error("Failed to run QuickLook:", err);
          });
        }
        return;
      }

      // Backspace / Delete: Delete items
      if (e.key === "Backspace" || e.key === "Delete") {
        if (scanState === "results" && checkedItems.length > 0) {
          const hasRootNode = checkedItems.some(x => x.path === scanResult.path);
          if (!hasRootNode) {
            e.preventDefault();
            handleTriggerTrash(checkedItems);
          }
        }
        return;
      }

      // Ctrl+A / Cmd+A selection
      if ((e.ctrlKey || e.metaKey) && (e.key === "a" || e.key === "A")) {
        if (scanState === "results") {
          e.preventDefault();
          handleSelectAllInActiveColumn();
        }
        return;
      }

      // Arrow navigation
      if (scanState === "results" && navigationPath.length > 0) {
        const activeColIdx = navigationPath.length - 1;
        const currentActiveNode = navigationPath[activeColIdx];
        
        // Find which parent column we are currently interacting with
        // If the active node is not a folder, then the active column is actually activeColIdx - 1
        const targetColIdx = currentActiveNode.is_dir ? activeColIdx : activeColIdx - 1;
        const parentNode = navigationPath[targetColIdx];
        const children = parentNode?.children || [];
        
        if (children.length === 0) return;

        // Current index in list selection
        const selectedChild = navigationPath[targetColIdx + 1];
        const currentIndex = selectedChild ? children.findIndex(c => c.path === selectedChild.path) : -1;

        if (e.key === "ArrowUp") {
          e.preventDefault();
          const nextIdx = currentIndex > 0 ? currentIndex - 1 : children.length - 1;
          const nextItem = children[nextIdx];
          handleColumnSelect(targetColIdx, nextItem);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          const nextIdx = currentIndex < children.length - 1 ? currentIndex + 1 : 0;
          const nextItem = children[nextIdx];
          handleColumnSelect(targetColIdx, nextItem);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (targetColIdx > 0) {
            // Trim path to go back one column
            const newPath = navigationPath.slice(0, targetColIdx);
            setNavigationPath(newPath);
            setCheckedItems([newPath[newPath.length - 1]]);
          }
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          // If we have selected a child directory, we can navigate into it
          if (selectedChild && selectedChild.is_dir && selectedChild.children && selectedChild.children.length > 0) {
            handleColumnSelect(targetColIdx + 1, selectedChild.children[0]);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [scanState, checkedItems, navigationPath, scanResult]);

  const freePercent = diskStats && diskStats.total > 0
    ? (diskStats.available / diskStats.total) * 100
    : 0;

  return (
    <div className="app-container" key={activeLanguage}>
      <div className="cosmic-bg" />
      
      {/* App Header */}
      {scanState !== "welcome" && (
        <header className="app-header">
          <div className="logo-section">
            <div className="app-logo">
              <div className="ring ring-outer" />
              <div className="ring ring-inner" />
            </div>
            <span className="logo-text">SpectraSpace</span>
          </div>

          {scanState === "results" && scanResult && (
            <div className="scan-summary">
              <span>{t("scanned_folder")}</span>
              <span className="path" title={scanResult.path}>{scanResult.path}</span>
              <span>{t("total_size")}:</span>
              <strong>{formatBytes(scanResult.size)}</strong>
              <button className="cancel-btn" style={{ padding: "6px 12px", border: "none" }} onClick={handleReset}>
                <ArrowLeft size={14} /> {t("back")}
              </button>
            </div>
          )}
        </header>
      )}

      {/* Screen Router */}
      {scanState === "welcome" && (
        <div className="welcome-screen">
          <div className="welcome-card">
            <div className="welcome-header-logo-row">
              <div className="welcome-logo-box">
                <img src={logoSquare} className="welcome-logo" alt="SpectraSpace Logo" />
              </div>
              <h1 className="welcome-title">SpectraSpace</h1>
            </div>
            <p className="welcome-desc">
              {t("welcome_tagline")}
            </p>
            
             <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%" }}>
              {/* Scan Home Directory (Free Option) */}
              <button className="select-btn" onClick={() => {
                scanTriggerSourceRef.current = "button";
                handleScanHome();
              }}>
                <Home size={18} style={{ color: "var(--accent-cyan)" }} />
                <span>{t("scan_home")}</span>
              </button>

              {/* Select Folder (Pro Option) */}
              <button 
                className={`select-btn select-btn-medium-dark ${!isPro ? "pro-locked-btn" : ""}`} 
                onClick={() => {
                  scanTriggerSourceRef.current = "button";
                  handleSelectDirectory();
                }}
              >
                <FolderOpen size={18} />
                <span>{t("select_folder")}</span>
                {!isPro && <span className="pro-badge-label">{t("pro_badge")}</span>}
              </button>
              
              {/* Scan Whole Disk (Pro Option) */}
              <button 
                className={`select-btn ${!isPro ? "pro-locked-btn" : ""}`} 
                style={{ background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.08)" }}
                onClick={() => {
                  scanTriggerSourceRef.current = "button";
                  handleScanWholeDisk();
                }}
              >
                <HardDrive size={18} />
                <span>{t("scan_disk")}</span>
                {!isPro && <span className="pro-badge-label">{t("pro_badge")}</span>}
              </button>
            </div>

            {/* Freemium Upgrade Nudge Banner */}
            {!isPro && (
              <div className="pro-upgrade-nudge-banner" onClick={() => {
                nudgeTriggerSourceRef.current = "banner_nudge";
                setShowUpgradeModal(true);
              }}>
                <div className="pro-upgrade-title">{t("upgrade_to_pro")}</div>
                <div className="pro-upgrade-desc">{t("upgrade_desc")}</div>
              </div>
            )}

            {errorMsg && (
              <div style={{ color: "#ef4444", fontSize: "0.85rem", marginTop: "10px" }}>
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {scanState === "scanning" && (
        <div className="scanning-screen">
          <div className="scan-progress-box">
            <div className="scan-status">
              <RefreshCw size={20} className="scanning-pulse" style={{ animation: "spin 2s linear infinite" }} />
              {t("scanning_disk")}
            </div>
            
            {/* Progress bar */}
            <div>
              <div className="progress-track">
                <div 
                  className="progress-fill" 
                  style={{ 
                    width: `${progress.top_level_total > 0 
                      ? (progress.top_level_done / progress.top_level_total) * 100 
                      : 0}%` 
                  }} 
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "6px" }}>
                <span>{t("items_processed")}</span>
                <span>{progress.top_level_done} / {progress.top_level_total}</span>
              </div>
            </div>

            <div className="scan-stats-grid">
              <div className="scan-stat-card">
                <div className="scan-stat-label">{t("files_found")}</div>
                <div className="scan-stat-val">{progress.files_scanned.toLocaleString()}</div>
              </div>
              <div className="scan-stat-card">
                <div className="scan-stat-label">{t("space_computed")}</div>
                <div className="scan-stat-val">{formatBytes(progress.bytes_scanned)}</div>
              </div>
            </div>

            <button className="cancel-btn" onClick={handleCancelScan}>
              {t("cancel_scan")}
            </button>
          </div>
        </div>
      )}

      {scanState === "results" && scanResult && (
        <div className="results-workspace">
          <div className="workspace-panels">
            {/* Horizontal Finder-like columns */}
            <ColumnView 
              path={navigationPath} 
              checkedItems={checkedItems}
              onSelect={handleColumnSelect} 
              onCheckedChange={setCheckedItems}
              onTriggerTrash={() => handleTriggerTrash(checkedItems)}
            />

            {/* Checked items count decide what we render on sidebar */}
            {checkedItems.length > 0 && (
              <div className="details-sidebar">
                <div className="sidebar-title">
                  {checkedItems.length > 1 ? t("selected_items") : t("item_details")}
                </div>

                {checkedItems.length > 1 ? (
                  /* Multi-select Details */
                  <div className="item-detail-card-compact">
                    <div className="item-detail-left">
                      <Folder size={24} color="var(--accent-purple)" />
                    </div>
                    <div className="item-detail-right">
                      <div className="item-detail-name">
                        {t("items_count", { count: checkedItems.length })}
                      </div>
                      <div className="item-detail-meta">
                        <span className="item-detail-size-val">
                          {formatBytes(checkedItems.reduce((acc, item) => acc + item.size, 0))}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Single-select Details */
                  <div>
                    <div className="item-detail-card-compact">
                      <div className="item-detail-left">
                        {checkedItems[0].is_dir ? (
                          <Folder size={24} color="var(--accent-indigo)" />
                        ) : (
                          <File size={24} color="var(--text-secondary)" />
                        )}
                      </div>
                      <div className="item-detail-right">
                        <div className="item-detail-name" title={checkedItems[0].name}>
                          {checkedItems[0].name}
                        </div>
                        <div className="item-detail-meta">
                          <span>{checkedItems[0].is_dir ? t("folder") : t("file")}</span>
                          <span className="bullet">•</span>
                          <span className="item-detail-size-val">{formatBytes(checkedItems[0].size)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="item-detail-path" title={checkedItems[0].path}>
                      {checkedItems[0].path}
                    </div>
                  </div>
                )}

                {/* Show breakdown chart for selected items */}
                <DistributionChart selectedItems={checkedItems} />

                {/* Delete button (block deleting root scan path) */}
                {checkedItems.every(x => x.path !== scanResult.path) && (
                  <div className="action-buttons">
                    <button className="trash-btn" onClick={() => handleTriggerTrash(checkedItems)}>
                      <Trash2 size={16} />
                      {checkedItems.length > 1 
                        ? t("move_items_to_trash", { count: checkedItems.length }) 
                        : t("move_to_trash")}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* App Footer */}
      {scanState === "results" && diskStats && (
        <footer className="app-footer">
          <div className="disk-free-indicator">
            <span className="disk-free-text">{t("disk_free")}</span>
            <div className="disk-free-bar-track">
              <div className="disk-free-bar-fill" style={{ width: `${freePercent}%` }} />
            </div>
            <span className="disk-free-bytes">
              {t("disk_free_bytes", {
                free: formatBytes(diskStats.available),
                percent: freePercent.toFixed(0),
                total: formatBytes(diskStats.total)
              })}
            </span>
          </div>
          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
            SpectraSpace v0.1.7
          </div>
        </footer>
      )}

      {/* About SpectraSpace Glassmorphic Modal Dialog */}
      {showAboutModal && (
        <div className="custom-modal-overlay" onClick={() => setShowAboutModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-about-header">
              <div className="modal-logo-box">
                <img src={logoSquare} className="modal-logo" alt="SpectraSpace Logo" />
              </div>
              <h2 className="modal-title">{t("about_title")}</h2>
            </div>
            <div className="modal-body">
              <span className="modal-version">{t("about_version")} 0.1.7</span>
              <p>{t("about_description")}</p>
              <span className="modal-credits">{t("about_credits")}</span>
              
              <div style={{ marginTop: "15px", borderTop: "1px solid rgba(255, 255, 255, 0.08)", paddingTop: "12px", textAlign: "left" }}>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", lineHeight: "1.4", marginBottom: "8px" }}>
                  {t("about_telemetry_desc")}
                </p>
                <div style={{ textAlign: "center", marginTop: "10px" }}>
                  <a 
                    href="#" 
                    onClick={(e) => {
                      e.preventDefault();
                      invoke("open_url", { url: "https://wwarby.github.io/spectra-space/privacy.html" });
                    }}
                    style={{ color: "#818cf8", fontSize: "0.8rem", textDecoration: "underline", fontWeight: "600", cursor: "pointer" }}
                  >
                    {t("about_privacy_link")}
                  </a>
                </div>
              </div>
            </div>
            <button className="modal-close-btn" onClick={() => setShowAboutModal(false)}>
              {t("confirm")}
            </button>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal for Move To Trash */}
      {showTrashModal && (
        <div className="custom-modal-overlay" onClick={() => setShowTrashModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-about-header">
              <div className="modal-logo-box" style={{ background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Trash2 size={36} color="#ef4444" />
              </div>
              <h2 className="modal-title">{t("confirm_trash_title")}</h2>
            </div>
            <div className="modal-body">
              <p>
                {checkedItems.length === 1
                  ? t("confirm_trash_single", { name: checkedItems[0].name })
                  : t("confirm_trash_multiple", { count: checkedItems.length })}
              </p>
            </div>
            <div className="modal-action-row">
              <button className="modal-cancel-btn" onClick={() => setShowTrashModal(false)}>
                {t("cancel")}
              </button>
              <button className="modal-confirm-btn" onClick={handleConfirmTrash}>
                {t("confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Blocked Path Modal */}
      {showBlockedModal && (
        <div className="custom-modal-overlay" onClick={() => setShowBlockedModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-about-header">
              <div className="modal-logo-box" style={{ background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ShieldAlert size={36} color="#ef4444" />
              </div>
              <h2 className="modal-title">{t("deletion_prevented_title")}</h2>
            </div>
            <div className="modal-body">
              <p>
                {t("deletion_prevented_desc")}
              </p>
            </div>
            <div className="modal-action-row">
              <button className="modal-close-btn" onClick={() => setShowBlockedModal(false)}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stern Warning Modal */}
      {showSternWarningModal && (
        <div className="custom-modal-overlay" onClick={() => setShowSternWarningModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-about-header">
              <div className="modal-logo-box" style={{ background: "rgba(245, 158, 11, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ShieldAlert size={36} color="#f59e0b" />
              </div>
              <h2 className="modal-title">{t("stern_warning_title")}</h2>
            </div>
            <div className="modal-body">
              <p>
                {t("stern_warning_desc1")}
              </p>
              <p style={{ marginTop: "10px", fontWeight: "bold", color: "#f87171" }}>
                {t("stern_warning_desc2")}
              </p>
              <label className="modal-checkbox-row">
                <input
                  type="checkbox"
                  checked={skipSternWarning}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSkipSternWarning(checked);
                    localStorage.setItem("spectraspace_skip_stern_warning", checked ? "true" : "false");
                  }}
                />
                {t("dont_show_again")}
              </label>
            </div>
            <div className="modal-action-row vertical-actions">
              <button className="modal-confirm-btn" onClick={handleExecuteActualTrash}>
                {t("stern_confirm")}
              </button>
              <button className="modal-cancel-btn" onClick={() => setShowSternWarningModal(false)}>
                {t("stern_cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Sandbox Warning Modal */}
      {showSandboxModal && (
        <div className="custom-modal-overlay" onClick={() => setShowSandboxModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-about-header">
              <div className="modal-logo-box" style={{ background: "rgba(245, 158, 11, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Info size={36} color="#f59e0b" />
              </div>
              <h2 className="modal-title">macOS Sandbox</h2>
            </div>
            <div className="modal-body">
              <p>
                App Store Sandboxing restricts direct access to the root drive. To scan your disk, please click below to select a folder or drive.
              </p>
            </div>
            <div className="modal-action-row">
              <button className="modal-cancel-btn" onClick={() => setShowSandboxModal(false)}>
                {t("cancel")}
              </button>
              <button className="modal-confirm-btn" style={{ background: "var(--accent-purple)" }} onClick={() => {
                setShowSandboxModal(false);
                handleSelectDirectory();
              }}>
                {t("select_folder")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade Pro Modal */}
      {showUpgradeModal && (
        <div className="custom-modal-overlay" onClick={() => setShowUpgradeModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-about-header">
              <div className="modal-logo-box" style={{ background: "rgba(168, 85, 247, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <HardDrive size={36} color="var(--accent-purple)" />
              </div>
              <h2 className="modal-title">{t("upgrade_to_pro")}</h2>
            </div>
            <div className="modal-body" style={{ textAlign: "center" }}>
              <p style={{ fontSize: "0.95rem", lineHeight: "1.5" }}>
                {t("upgrade_desc")}
              </p>
            </div>
            <div className="modal-action-row" style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
              <button 
                className="modal-confirm-btn" 
                style={{ 
                  background: "linear-gradient(135deg, var(--accent-indigo), var(--accent-purple))", 
                  width: "100%", 
                  padding: "12px", 
                  fontSize: "1rem",
                  opacity: isRestoring ? 0.5 : 1,
                  cursor: isRestoring ? "not-allowed" : "pointer"
                }} 
                disabled={isRestoring}
                onClick={() => {
                  setErrorMsg("");
                  // Telemetry: increment Sentry conversion purchase metrics
                  import("@sentry/react").then((Sentry) => {
                    Sentry.metrics.count("pro_subscribe_clicked", 1, {
                      attributes: {
                        ...telemetryInfoRef.current
                      }
                    });
                  });
                  invoke("purchase_pro_appstore").catch((err) => {
                    setErrorMsg("StoreKit Purchase failed: " + err);
                  });
                }}
              >
                {t("upgrade_button")}
              </button>
              <button 
                className="modal-cancel-btn" 
                style={{ 
                  width: "100%", 
                  border: "1px solid rgba(255, 255, 255, 0.1)", 
                  background: "rgba(255, 255, 255, 0.02)", 
                  color: "var(--text-secondary)",
                  padding: "10px",
                  fontSize: "0.9rem",
                  opacity: isRestoring ? 0.5 : 1,
                  cursor: isRestoring ? "not-allowed" : "pointer"
                }} 
                disabled={isRestoring}
                onClick={() => {
                  setErrorMsg("");
                  setIsRestoring(true);
                  invoke("restore_purchases_appstore").catch((err) => {
                    setErrorMsg("StoreKit Restore failed: " + err);
                    setIsRestoring(false);
                  });
                }}
              >
                {isRestoring ? "Restoring..." : "Restore Purchases"}
              </button>
              <button 
                className="modal-cancel-btn" 
                style={{ 
                  width: "100%", 
                  border: "none", 
                  background: "transparent",
                  opacity: isRestoring ? 0.5 : 1,
                  cursor: isRestoring ? "not-allowed" : "pointer"
                }} 
                disabled={isRestoring}
                onClick={() => setShowUpgradeModal(false)}
              >
                {t("cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade Success Modal */}
      {showUpgradeSuccessModal && (
        <div className="custom-modal-overlay" onClick={() => setShowUpgradeSuccessModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-about-header">
              <div className="modal-logo-box" style={{ background: "rgba(34, 197, 94, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: "2rem", color: "#22c55e" }}>✓</span>
              </div>
              <h2 className="modal-title">{t("upgrade_success_title")}</h2>
            </div>
            <div className="modal-body" style={{ textAlign: "center" }}>
              <p style={{ fontSize: "0.95rem" }}>
                {t("upgrade_success_desc")}
              </p>
            </div>
            <button 
              className="modal-confirm-btn" 
              style={{ background: "#22c55e", width: "100%" }} 
              onClick={() => setShowUpgradeSuccessModal(false)}
            >
              {t("confirm")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
