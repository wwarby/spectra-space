import { getActiveLanguage, getDirection, t } from "./i18n";
import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import { listen as tauriListen } from "@tauri-apps/api/event";

/**
 * Subscribes to a backend event and returns a function that unsubscribes.
 * In development, tests can stand in for the backend through `window.__mockEventListeners`.
 */
export async function listen(event, handler) {
  const hasTauri = typeof window !== "undefined" && window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.transformCallback === "function";
  if (import.meta.env.DEV && typeof window !== "undefined" && (!hasTauri || window.__mockEventListeners)) {
    console.log(`[Mock Event Listen] Registered listener for: ${event}`);
    if (!window.__mockEventListeners) window.__mockEventListeners = {};
    if (!window.__mockEventListeners[event]) window.__mockEventListeners[event] = [];
    window.__mockEventListeners[event].push(handler);
    let called = false;
    return () => {
      if (called) return;
      called = true;
      console.log(`[Mock Event Unlisten] Unsubscribed from: ${event}`);
      if (window.__mockEventListeners?.[event]) {
        window.__mockEventListeners[event] = window.__mockEventListeners[event].filter(h => h !== handler);
      }
    };
  }

  if (typeof tauriListen !== "function") {
    return () => {};
  }

  try {
    const unlisten = await tauriListen(event, handler);
    let called = false;
    return () => {
      if (called) return;
      called = true;
      try {
        const res = unlisten();
        if (res instanceof Promise) {
          res.catch((err) => console.warn(`Failed to unlisten event ${event}:`, err));
        }
      } catch (err) {
        console.warn(`Failed to unlisten event ${event}:`, err);
      }
    };
  } catch (err) {
    console.error(`Failed to setup event listener for ${event}:`, err);
    return () => {};
  }
}

/**
 * Calls a backend command. In development, tests can stand in for the backend through
 * `window.__mockInvokes`, and every call is recorded in `window.__invokes`.
 */
export async function invoke(cmd, args) {
  if (import.meta.env.DEV && typeof window !== "undefined") {
    if (!window.__invokes) window.__invokes = [];
    window.__invokes.push({ cmd, args });
    if (window.__mockInvokes && window.__mockInvokes[cmd]) {
      return window.__mockInvokes[cmd](args);
    }
    const hasTauri = window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === "function";
    const isTest = typeof process !== "undefined" && process.env && process.env.NODE_ENV === "test";
    if (!hasTauri && (!isTest || typeof tauriInvoke !== "function")) {
      console.warn(`[Mock Invoke] ${cmd} called in browser mode without Tauri backend.`);
      if (cmd === "get_home_dir") return "/Users/mock-user";
      if (cmd === "get_disk_space") return { available: 200000000000, total: 500000000000 };
      if (cmd === "update_menu_state") return;
      if (cmd === "update_demo_data_status") return;
      if (cmd === "update_menu_language") return;
      if (cmd === "cancel_scan") return;
      if (cmd === "clear_scan_state") return;
      return Promise.resolve();
    }
  }
  if (typeof tauriInvoke !== "function") {
    return Promise.resolve();
  }
  return tauriInvoke(cmd, args);
}

/** A whole number with the active language's separators. */
export function formatNumber(value) {
  return value.toLocaleString(getActiveLanguage());
}

/** "1 folder" or "12 folders". */
export function folderCount(count) {
  return count === 1 ? t("folder_count") : t("folders_count", { count: formatNumber(count) });
}

/** "1 file" or "12 files". */
export function fileCount(count) {
  return count === 1 ? t("file_count_single") : t("files_count", { count: formatNumber(count) });
}

// Helper to format bytes safely (handles negative, invalid, and very large sizes, and localizes separators)
export function formatBytes(bytes, locale = getActiveLanguage()) {
  if (!bytes || bytes <= 0 || isNaN(bytes)) return "0 B";
  const k = 1000;
  const sizes = ["B", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const val = parseFloat((bytes / Math.pow(k, i)).toFixed(2));
  
  const formattedVal = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(val);

  const size = `${formattedVal} ${sizes[i]}`;
  // Isolated, so that the number stays before its unit within right-to-left text
  return getDirection() === "rtl" ? `\u2066${size}\u2069` : size;
}

// Pure helper to remove a path and update sizes up the tree
export function removePathAndRecalculate(node, targetPath) {
  if (!node || node.path === targetPath) {
    return null;
  }
  if (node.is_dir && node.children) {
    let changed = false;
    const newChildren = [];
    
    for (const child of node.children) {
      const updatedChild = removePathAndRecalculate(child, targetPath);
      if (updatedChild !== null) {
        newChildren.push(updatedChild);
        if (updatedChild !== child) {
          changed = true;
        }
      } else {
        changed = true;
      }
    }
    
    if (changed) {
      const newSize = newChildren.reduce((sum, c) => sum + c.size, 0);
      const newTypeSizes = { Audio: 0, Video: 0, Image: 0, Document: 0, Archive: 0, Code: 0, System: 0, Other: 0 };
      let dirCount = 0;
      let fileCount = 0;
      for (const child of newChildren) {
        if (child.is_dir) {
          dirCount += (child.dir_count || 0) + 1;
          fileCount += (child.file_count || 0);
          if (child.type_sizes) {
            for (const [type, size] of Object.entries(child.type_sizes)) {
              if (newTypeSizes[type] !== undefined) {
                newTypeSizes[type] += size;
              } else {
                newTypeSizes.Other += size;
              }
            }
          }
        } else {
          fileCount += 1;
          const type = child.file_type;
          if (newTypeSizes[type] !== undefined) {
            newTypeSizes[type] += child.size;
          } else {
            newTypeSizes.Other += child.size;
          }
        }
      }
      return {
        ...node,
        size: newSize,
        children: newChildren.sort((a, b) => b.size - a.size),
        type_sizes: newTypeSizes,
        dir_count: dirCount,
        file_count: fileCount
      };
    }
  }
  return node;
}

export function prepareTree(node) {
  if (node.is_dir && node.children) {
    node.children.forEach(prepareTree);
    node.children.sort((a, b) => b.size - a.size);
    node.size = node.children.reduce((sum, c) => sum + c.size, 0);

    const typeSizes = { Audio: 0, Video: 0, Image: 0, Document: 0, Archive: 0, Code: 0, System: 0, Other: 0 };
    let dirCount = 0;
    let fileCount = 0;
    for (const child of node.children) {
      if (child.is_dir) {
        dirCount += (child.dir_count || 0) + 1;
        fileCount += (child.file_count || 0);
        if (child.type_sizes) {
          for (const [type, size] of Object.entries(child.type_sizes)) {
            if (typeSizes[type] !== undefined) {
              typeSizes[type] += size;
            } else {
              typeSizes.Other += size;
            }
          }
        }
      } else {
        fileCount += 1;
        const type = child.file_type;
        if (typeSizes[type] !== undefined) {
          typeSizes[type] += child.size;
        } else {
          typeSizes.Other += child.size;
        }
      }
    }
    node.type_sizes = typeSizes;
    node.dir_count = dirCount;
    node.file_count = fileCount;
  }
  return node;
}

// Format a millisecond timestamp to a full date+time string (used by detail views)
export function formatDate(timestamp) {
  if (!timestamp) return null;
  try {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleString(getActiveLanguage(), {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  } catch {
    return null;
  }
}

// Format a seconds-since-epoch timestamp to a short date string (used by duplicate finder)
export function formatDateShort(timestampSec) {
  if (!timestampSec) return "";
  const date = new Date(timestampSec * 1000);
  return date.toLocaleDateString(getActiveLanguage(), {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

// Top-level folders that macOS itself depends on
const SYSTEM_DIRECTORIES = [
  "/system",
  "/library",
  "/usr",
  "/opt",
  "/bin",
  "/sbin",
  "/private",
  "/var",
  "/etc",
];

// Paths that can never be moved to the Trash
export function isBlockedPath(path, homePath) {
  if (!path) return false;
  const cleanPath = path.replace(/\/$/, "").toLowerCase();
  const cleanHome = homePath ? homePath.replace(/\/$/, "").toLowerCase() : "";

  const blockedPaths = [
    ...SYSTEM_DIRECTORIES,
    "/users",
    "/applications",
    "/volumes",
    "/system/library",
    "/users/shared",
    "/[system overhead]",
  ];

  if (cleanPath.endsWith("/[other]") || blockedPaths.includes(cleanPath)) {
    return true;
  }

  if (cleanPath === "/users/shared" || cleanPath.startsWith("/users/shared/")) {
    return true;
  }

  if (cleanHome && cleanPath === cleanHome) {
    return true;
  }

  return false;
}

// Paths that need a second, stronger confirmation before deletion
export function shouldShowSternWarning(path, homePath) {
  if (!path) return false;
  const cleanPath = path.replace(/\/$/, "").toLowerCase();
  const cleanHome = homePath ? homePath.replace(/\/$/, "").toLowerCase() : "";

  // Cloud-synced folders inside the user Library should not trigger the stern system warning modal
  if (cleanPath.includes("/library/cloudstorage") || cleanPath.includes("/library/mobile documents")) {
    return false;
  }

  const isInside = (parent, child) => {
    return child.startsWith(parent + "/");
  };

  const warningParents = SYSTEM_DIRECTORIES;

  for (const parent of warningParents) {
    if (isInside(parent, cleanPath)) {
      return true;
    }
  }

  if (cleanHome) {
    const homeLibrary = `${cleanHome}/library`;
    if (cleanPath === homeLibrary || isInside(homeLibrary, cleanPath)) {
      return true;
    }
  }

  return false;
}

// Abstract multi-selection toggling, shift-range selection, and standard selection logic
export function calculateMultiSelection(item, index, e, checkedItems, allItems) {
  if (e.metaKey || e.ctrlKey) {
    const exists = checkedItems.some(x => x.path === item.path);
    if (exists) {
      return checkedItems.filter(x => x.path !== item.path);
    } else {
      return [...checkedItems, item];
    }
  } else if (e.shiftKey && checkedItems.length > 0) {
    const lastCheckedIdx = allItems.findIndex(x => checkedItems.some(c => c.path === x.path));
    const start = Math.min(lastCheckedIdx >= 0 ? lastCheckedIdx : 0, index);
    const end = Math.max(lastCheckedIdx >= 0 ? lastCheckedIdx : 0, index);
    
    return allItems.slice(start, end + 1);
  } else {
    return [item];
  }
}

// deduplicateCheckedItems filters out any items that are descendants of other selected items
export function deduplicateCheckedItems(checkedItems) {
  if (!checkedItems || checkedItems.length === 0) return [];
  const sorted = [...checkedItems].sort((a, b) => a.path.length - b.path.length);
  const result = [];
  
  for (const item of sorted) {
    const hasAncestor = result.some(ancestor => 
      item.path.startsWith(ancestor.path + "/")
    );
    if (!hasAncestor) {
      result.push(item);
    }
  }
  return result;
}
