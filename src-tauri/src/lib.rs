#![allow(unexpected_cfgs)]
#![allow(unused_imports)]

use std::path::{Path, PathBuf};
use std::fs;
use std::sync::atomic::{AtomicBool, Ordering, AtomicU64};
use std::sync::{Arc, Mutex};
use std::collections::{HashSet, HashMap};
use std::os::unix::fs::MetadataExt;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use tauri::menu::{Menu, MenuItem, Submenu, PredefinedMenuItem, CheckMenuItem, CheckMenuItemBuilder};

static CANCEL: AtomicBool = AtomicBool::new(false);

use std::ffi::{c_char, CStr};

#[cfg(target_os = "macos")]
extern "C" {
    fn storekit_init(callback: extern "C" fn(*const c_char, *const c_char));
    fn storekit_purchase(product_id: *const c_char);
    fn storekit_restore_purchases();
}

static mut APP_HANDLE: Option<AppHandle> = None;

#[cfg(target_os = "macos")]
extern "C" fn rust_storekit_callback(event: *const c_char, payload: *const c_char) {
    unsafe {
        if let Some(ref handle) = APP_HANDLE {
            let event_str = CStr::from_ptr(event).to_string_lossy().into_owned();
            let payload_str = CStr::from_ptr(payload).to_string_lossy().into_owned();
            println!("SpectraSpace StoreKit Callback: event={}, payload={}", event_str, payload_str);
            if event_str == "purchased" || event_str == "restored" {
                let _ = handle.emit("pro-purchased-success", payload_str);
            } else if event_str == "failed" || event_str == "restore_failed" {
                let _ = handle.emit("pro-purchased-failed", payload_str);
            } else if event_str == "restore_finished" {
                let _ = handle.emit("pro-restore-finished", payload_str);
            }
        }
    }
}

#[derive(Serialize, Clone)]
struct FileNode {
    name: String,
    path: String,
    is_dir: bool,
    size: u64,
    children: Option<Vec<FileNode>>,
    file_type: &'static str,
    created: Option<u64>,
    modified: Option<u64>,
    type_sizes: Option<HashMap<String, u64>>,
    dir_count: Option<u64>,
    file_count: Option<u64>,
}

#[derive(Serialize)]
struct ScanResponse {
    tree: Option<FileNode>,
    blocked_time_ms: u64,
}

fn calculate_blocked_time(intervals: &mut [(u64, u64)]) -> u64 {
    if intervals.is_empty() {
        return 0;
    }
    // Sort intervals by start time
    intervals.sort_by_key(|k| k.0);
    
    let mut total_blocked = 0;
    let mut current_start = intervals[0].0;
    let mut current_end = intervals[0].1;
    
    for &(start, end) in intervals.iter().skip(1) {
        if start <= current_end {
            // Overlapping intervals, extend current_end
            if end > current_end {
                current_end = end;
            }
        } else {
            // Disjoint intervals, add previous interval duration
            total_blocked += current_end - current_start;
            current_start = start;
            current_end = end;
        }
    }
    total_blocked += current_end - current_start;
    total_blocked
}

#[derive(Serialize, Clone)]
struct ScanProgress {
    current_path: String,
    files_scanned: u64,
    bytes_scanned: u64,
    top_level_total: usize,
    top_level_done: usize,
}

fn classify_file(path: &Path) -> &'static str {
    let ext = match path.extension().and_then(|s| s.to_str()) {
        Some(e) => e,
        None => return "Other",
    };
    
    let mut buf = [0u8; 16];
    if ext.len() > 0 && ext.len() < 16 {
        for (i, byte) in ext.as_bytes().iter().enumerate() {
            buf[i] = byte.to_ascii_lowercase();
        }
        let ext_lower = match std::str::from_utf8(&buf[..ext.len()]) {
            Ok(s) => s,
            Err(_) => return "Other",
        };
        match_ext(ext_lower)
    } else {
        match_ext(&ext.to_ascii_lowercase())
    }
}

fn match_ext(ext_lower: &str) -> &'static str {
    match ext_lower {
        // Media files
        "mp4" | "mkv" | "avi" | "mov" | "webm" | "m4v" | "flv" | "3gp" | "wmv" | "mpeg" | "mpg" | "ogv" |
        "mp3" | "wav" | "flac" | "m4a" | "aac" | "wma" | "ogg" | "mid" | "midi" | "aif" | "aiff" | "opus" |
        "png" | "jpg" | "jpeg" | "gif" | "webp" | "heic" | "heif" | "bmp" | "tiff" | "tif" | "svg" | "ico" |
        "psd" | "ai" | "raw" | "nef" | "cr2" | "eps" | "exr" | "hdr" | "tga" | "dds" | "sketch" | "fig" => "Media",
        
        // Document files
        "pdf" | "docx" | "doc" | "xlsx" | "xls" | "pptx" | "ppt" | "pages" | "numbers" | "key" |
        "txt" | "md" | "rtf" | "csv" | "epub" | "mobi" | "azw" | "odt" | "ods" | "odp" |
        "tex" | "log" | "rtfd" | "rst" | "asciidoc" | "adoc" | "pages-tef" | "numbers-tef" | "key-tef" => "Document",
        
        // Archive files
        "zip" | "tar" | "gz" | "rar" | "7z" | "dmg" | "iso" | "pkg" | "tgz" | "bz2" | "xz" |
        "z" | "lz" | "lzma" | "cab" | "ar" | "wim" | "img" | "cdr" | "toast" | "vcd" |
        "sparseimage" | "sparsebundle" | "txz" | "tbz2" | "tar-gz" | "tar-bz2" | "tar-xz" => "Archive",
        
        // Code files
        "rs" | "js" | "ts" | "jsx" | "tsx" | "py" | "go" | "cpp" | "c" | "h" | "hpp" | "cc" |
        "html" | "css" | "java" | "swift" | "json" | "yaml" | "yml" | "xml" | "sh" | "rb" |
        "php" | "vue" | "svelte" | "less" | "sass" | "scss" | "wasm" | "cs" | "fs" | "kt" |
        "kts" | "scala" | "pl" | "pm" | "t" | "lua" | "r" | "ex" | "exs" | "erl" | "hrl" |
        "hs" | "clj" | "cljs" | "cljc" | "edn" | "groovy" | "gradle" | "properties" | "toml" |
        "sql" | "sqlite" | "dockerfile" | "makefile" | "mk" | "cmake" | "ps1" | "bat" | "cmd" |
        "bash" | "zsh" | "diff" | "patch" => "Code",
        
        // System files
        "sys" | "dll" | "so" | "dylib" | "app" | "ini" | "plist" | "config" | "bin" | "exe" |
        "msi" | "deb" | "rpm" | "run" | "elf" | "dat" | "tmp" | "bak" | "lock" | "pid" |
        "sock" | "swap" | "swp" | "lnk" | "desktop" | "manifest" | "local" | "env" | "prefs" |
        "ttf" | "otf" | "woff" | "woff2" | "eot" | "fon" | "theme" | "masreceipt" => "System",
        
        _ => "Other",
    }
}

// Recursive helper for scanning
fn scan_path<R: tauri::Runtime>(
    path: &Path,
    metadata: Option<fs::Metadata>,
    depth: usize,
    progress_bytes: &Arc<AtomicU64>,
    progress_files: &Arc<AtomicU64>,
    app_handle: &tauri::AppHandle<R>,
    last_emit: &Arc<Mutex<std::time::Instant>>,
    top_level_total: usize,
    top_level_done: &Arc<AtomicU64>,
    visited_dirs: &Arc<Mutex<HashSet<(u64, u64)>>>,
    scan_start: std::time::Instant,
    blocked_intervals: &Arc<Mutex<Vec<(u64, u64)>>>,
) -> Option<FileNode> {
    if CANCEL.load(Ordering::Relaxed) {
        return None;
    }

    let metadata = match metadata {
        Some(m) => m,
        None => match fs::symlink_metadata(path) {
            Ok(m) => m,
            Err(_) => return None,
        },
    };

    let is_dir = metadata.is_dir();
    let name = path.file_name()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.to_string_lossy().into_owned());
    let path_str = path.to_string_lossy().into_owned();

    if !is_dir {
        let size = metadata.len();
        let file_type = classify_file(path);
        
        progress_bytes.fetch_add(size, Ordering::Relaxed);
        let files = progress_files.fetch_add(1, Ordering::Relaxed);
        
        // Throttled progress emitter: check every 100 files, updating once per second to prevent visual noise
        if files % 100 == 0 {
            let now = std::time::Instant::now();
            if let Ok(mut emit_lock) = last_emit.try_lock() {
                if now.duration_since(*emit_lock).as_millis() > 1000 {
                    *emit_lock = now;
                    let _ = app_handle.emit("scan-progress", ScanProgress {
                        current_path: path_str.clone(),
                        files_scanned: files,
                        bytes_scanned: progress_bytes.load(Ordering::Relaxed),
                        top_level_total,
                        top_level_done: top_level_done.load(Ordering::Relaxed) as usize,
                    });
                }
            }
        }

        let created = metadata.created().ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64);

        let modified = metadata.modified().ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64);

        return Some(FileNode {
            name,
            path: path_str,
            is_dir: false,
            size,
            children: None,
            file_type,
            created,
            modified,
            type_sizes: None,
            dir_count: None,
            file_count: None,
        });
    }

    // Exclude loop/virtual filesystem paths at depth > 0.
    // Note: We do NOT skip directories starting with '.' (hidden folders like .cargo, .npm, .Trash, .git)
    // because they contain real files and occupy substantial physical disk space.
    if depth > 0 {
        let is_virtual_dir = name == "dev" 
            || name == "proc" 
            || name == "sys"
            || name == "Volumes"
            || name == "Network"
            || name == "CloudStorage";
        if is_virtual_dir {
            return Some(FileNode {
                name,
                path: path_str,
                is_dir: true,
                size: 0,
                children: Some(Vec::new()),
                file_type: "Folder",
                created: None,
                modified: None,
                type_sizes: Some(HashMap::new()),
                dir_count: Some(0),
                file_count: Some(0),
            });
        }
    }

    // Prevent recursive loop checks on mount points & hardlinks
    let dev = metadata.dev();
    let ino = metadata.ino();
    {
        let mut visited = visited_dirs.lock().unwrap();
        if !visited.insert((dev, ino)) {
            // Loop detected, stop recursion
            return Some(FileNode {
                name,
                path: path_str,
                is_dir: true,
                size: 0,
                children: Some(Vec::new()),
                file_type: "Folder",
                created: None,
                modified: None,
                type_sizes: Some(HashMap::new()),
                dir_count: Some(0),
                file_count: Some(0),
            });
        }
    }

    let read_start = std::time::Instant::now();
    let entries = match fs::read_dir(path) {
        Ok(read) => read,
        Err(_) => {
            return Some(FileNode {
                name,
                path: path_str,
                is_dir: true,
                size: 0,
                children: Some(Vec::new()),
                file_type: "Folder",
                created: None,
                modified: None,
                type_sizes: Some(HashMap::new()),
                dir_count: Some(0),
                file_count: Some(0),
            });
        }
    };
    let elapsed = read_start.elapsed().as_millis() as u64;
    if elapsed > 400 {
        let start_ms = if read_start >= scan_start {
            read_start.duration_since(scan_start).as_millis() as u64
        } else {
            0
        };
        let end_ms = start_ms + elapsed;
        blocked_intervals.lock().unwrap().push((start_ms, end_ms));
    }

    let mut paths = Vec::new();
    for entry in entries {
        if let Ok(entry) = entry {
            if let Ok(meta) = entry.metadata() {
                if meta.file_type().is_symlink() {
                    continue;
                }
                paths.push((entry.path(), meta));
            }
        }
    }

    progress_files.fetch_add(1, Ordering::Relaxed);

    use rayon::prelude::*;

    // Use parallel walk to speed up traversal on multi-core systems
    let children: Vec<FileNode> = paths.into_par_iter()
        .filter_map(|(p, meta)| {
            scan_path(
                &p,
                Some(meta),
                depth + 1,
                progress_bytes,
                progress_files,
                app_handle,
                last_emit,
                top_level_total,
                top_level_done,
                visited_dirs,
                scan_start,
                blocked_intervals,
            )
        })
        .collect();

    let size: u64 = children.iter().map(|c| c.size).sum();

    let mut dir_count = 0;
    let mut file_count = 0;
    for child in &children {
        if child.is_dir {
            dir_count += child.dir_count.unwrap_or(0) + 1;
            file_count += child.file_count.unwrap_or(0);
        } else {
            file_count += 1;
        }
    }

    let mut sorted_children = children;
    sorted_children.sort_by(|a, b| b.size.cmp(&a.size));

    let max_children = 500;
    if sorted_children.len() > max_children {
        let size_kept: u64 = sorted_children[..max_children].iter().map(|c| c.size).sum();
        let remaining_size = size.saturating_sub(size_kept);
        
        sorted_children.truncate(max_children);
        
        if remaining_size > 0 {
            let path_other = if path_str.ends_with('/') {
                format!("{}[Other]", path_str)
            } else {
                format!("{}/[Other]", path_str)
            };
            sorted_children.push(FileNode {
                name: "[Other]".to_string(),
                path: path_other,
                is_dir: false,
                size: remaining_size,
                children: None,
                file_type: "Other",
                created: None,
                modified: None,
                type_sizes: None,
                dir_count: None,
                file_count: None,
            });
        }
    }

    if depth == 1 {
        top_level_done.fetch_add(1, Ordering::Relaxed);
    }

    let created = metadata.created().ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64);

    let modified = metadata.modified().ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64);

    let mut type_sizes = HashMap::new();
    for child in &sorted_children {
        if child.is_dir {
            if let Some(ref child_types) = child.type_sizes {
                for (t, s) in child_types {
                    *type_sizes.entry(t.clone()).or_insert(0) += s;
                }
            }
        } else {
            *type_sizes.entry(child.file_type.to_string()).or_insert(0) += child.size;
        }
    }

    Some(FileNode {
        name,
        path: path_str,
        is_dir: true,
        size,
        children: Some(sorted_children),
        file_type: "Folder",
        created,
        modified,
        type_sizes: Some(type_sizes),
        dir_count: Some(dir_count),
        file_count: Some(file_count),
    })
}

struct ScanResultState {
    tree: Mutex<Option<FileNode>>,
}

fn prune_tree_for_frontend(node: &FileNode) -> FileNode {
    let pruned_children = node.children.as_ref().map(|children| {
        children.iter().map(|child| {
            FileNode {
                name: child.name.clone(),
                path: child.path.clone(),
                is_dir: child.is_dir,
                size: child.size,
                children: None,
                file_type: child.file_type,
                created: child.created,
                modified: child.modified,
                type_sizes: child.type_sizes.clone(),
                dir_count: child.dir_count,
                file_count: child.file_count,
            }
        }).collect()
    });

    FileNode {
        name: node.name.clone(),
        path: node.path.clone(),
        is_dir: node.is_dir,
        size: node.size,
        children: pruned_children,
        file_type: node.file_type,
        created: node.created,
        modified: node.modified,
        type_sizes: node.type_sizes.clone(),
        dir_count: node.dir_count,
        file_count: node.file_count,
    }
}

fn find_node_by_path<'a>(node: &'a FileNode, target_path: &str) -> Option<&'a FileNode> {
    if node.path == target_path {
        return Some(node);
    }
    if let Some(ref children) = node.children {
        for child in children {
            if child.is_dir {
                let matches = target_path == child.path || target_path.starts_with(&format!("{}/", child.path));
                if matches {
                    if let Some(found) = find_node_by_path(child, target_path) {
                        return Some(found);
                    }
                }
            }
        }
    }
    None
}

fn remove_path_and_recalculate(node: &mut FileNode, target_path: &str) -> bool {
    if let Some(ref mut children) = node.children {
        let original_len = children.len();
        children.retain(|child| child.path != target_path);
        if children.len() != original_len {
            node.size = children.iter().map(|c| c.size).sum();
            let mut type_sizes = HashMap::new();
            let mut dir_count = 0;
            let mut file_count = 0;
            for child in children.iter() {
                if child.is_dir {
                    dir_count += child.dir_count.unwrap_or(0) + 1;
                    file_count += child.file_count.unwrap_or(0);
                    if let Some(ref child_types) = child.type_sizes {
                        for (t, s) in child_types {
                            *type_sizes.entry(t.clone()).or_insert(0) += s;
                        }
                    }
                } else {
                    file_count += 1;
                    *type_sizes.entry(child.file_type.to_string()).or_insert(0) += child.size;
                }
            }
            node.type_sizes = Some(type_sizes);
            node.dir_count = Some(dir_count);
            node.file_count = Some(file_count);
            return true;
        }
        
        for child in children.iter_mut() {
            if child.is_dir {
                if target_path.starts_with(&format!("{}/", child.path)) || target_path == child.path {
                    if remove_path_and_recalculate(child, target_path) {
                        node.size = children.iter().map(|c| c.size).sum();
                        let mut type_sizes = HashMap::new();
                        let mut dir_count = 0;
                        let mut file_count = 0;
                        for child in children.iter() {
                            if child.is_dir {
                                dir_count += child.dir_count.unwrap_or(0) + 1;
                                file_count += child.file_count.unwrap_or(0);
                                if let Some(ref child_types) = child.type_sizes {
                                    for (t, s) in child_types {
                                        *type_sizes.entry(t.clone()).or_insert(0) += s;
                                    }
                                }
                            } else {
                                file_count += 1;
                                *type_sizes.entry(child.file_type.to_string()).or_insert(0) += child.size;
                            }
                        }
                        node.type_sizes = Some(type_sizes);
                        node.dir_count = Some(dir_count);
                        node.file_count = Some(file_count);
                        return true;
                    }
                }
            }
        }
    }
    false
}

#[tauri::command]
async fn get_directory_children(
    path: String,
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<Vec<FileNode>, String> {
    let guard = scan_state.tree.lock().unwrap();
    if let Some(ref root) = *guard {
        if let Some(node) = find_node_by_path(root, &path) {
            if let Some(ref children) = node.children {
                let pruned: Vec<FileNode> = children.iter().map(|child| {
                    FileNode {
                        name: child.name.clone(),
                        path: child.path.clone(),
                        is_dir: child.is_dir,
                        size: child.size,
                        children: None,
                        file_type: child.file_type,
                        created: child.created,
                        modified: child.modified,
                        type_sizes: child.type_sizes.clone(),
                        dir_count: child.dir_count,
                        file_count: child.file_count,
                    }
                }).collect();
                return Ok(pruned);
            }
        }
    }
    Err("Directory not found or scan not initialized".to_string())
}

#[tauri::command]
async fn select_directory() -> Option<String> {
    let folder = rfd::FileDialog::new()
        .set_title("Select Folder to Scan")
        .pick_folder();
    
    folder.map(|p| p.to_string_lossy().into_owned())
}

#[tauri::command]
async fn cancel_scan() {
    CANCEL.store(true, Ordering::Relaxed);
}

#[tauri::command]
async fn trash_items(
    paths: Vec<String>,
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<(), String> {
    let mut path_bufs = Vec::new();
    for p in &paths {
        let pb = PathBuf::from(p);
        if pb.exists() {
            path_bufs.push(pb.clone());
        }
    }
    
    if !path_bufs.is_empty() {
        trash::delete_all(&path_bufs).map_err(|e| format!("Failed to move to Trash: {}", e))?;
    }

    // Update the stored Rust in-memory tree
    {
        let mut guard = scan_state.tree.lock().unwrap();
        if let Some(ref mut root) = *guard {
            for p in &paths {
                remove_path_and_recalculate(root, p);
            }
        }
    }

    Ok(())
}

#[tauri::command]
async fn start_scan(
    path: String,
    app_handle: AppHandle,
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<ScanResponse, String> {
    CANCEL.store(false, Ordering::Relaxed);
    let root_path = PathBuf::from(&path);
    if !root_path.exists() {
        return Err("Path does not exist".to_string());
    }

    let progress_bytes = Arc::new(AtomicU64::new(0));
    let progress_files = Arc::new(AtomicU64::new(0));
    let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
    let top_level_done = Arc::new(AtomicU64::new(0));
    let visited_dirs = Arc::new(Mutex::new(HashSet::new()));

    // Read top level children
    let entries = fs::read_dir(&root_path)
        .map_err(|e| format!("Failed to read root directory: {}", e))?;

    let mut top_level_paths = Vec::new();
    for entry in entries {
        if let Ok(entry) = entry {
            if let Ok(meta) = entry.metadata() {
                if meta.file_type().is_symlink() {
                    continue;
                }
                top_level_paths.push((entry.path(), meta));
            }
        }
    }

    let top_level_total = top_level_paths.len();

    let _ = app_handle.emit("scan-started", ());

    // Mark the root folder itself as visited to avoid loops
    if let Ok(root_meta) = fs::symlink_metadata(&root_path) {
        let dev = root_meta.dev();
        let ino = root_meta.ino();
        visited_dirs.lock().unwrap().insert((dev, ino));
    }

    let scan_start = std::time::Instant::now();
    let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

    use rayon::prelude::*;

    // Scan in parallel using Rayon
    let children: Vec<FileNode> = top_level_paths.into_par_iter()
        .filter_map(|(p, meta)| {
            scan_path(
                &p,
                Some(meta),
                1,
                &progress_bytes,
                &progress_files,
                &app_handle,
                &last_emit,
                top_level_total,
                &top_level_done,
                &visited_dirs,
                scan_start,
                &blocked_intervals,
            )
        })
        .collect();

    // Check if cancelled
    if CANCEL.load(Ordering::Relaxed) {
        return Ok(ScanResponse {
            tree: None,
            blocked_time_ms: 0,
        });
    }

    let mut total_size: u64 = children.iter().map(|c| c.size).sum();
    let mut sorted_children = children;

    // If scanning the root drive, account for other APFS volumes, local snapshots,
    // and permission-denied directories as "System Overhead & Unscanned Space"
    if path == "/" {
        if let Ok(disk_space) = get_disk_space("/".to_string()).await {
            let used_bytes = disk_space.total.saturating_sub(disk_space.available);
            if used_bytes > total_size {
                let unscanned_bytes = used_bytes - total_size;
                sorted_children.push(FileNode {
                    name: "Unscanned Space & System Overhead".to_string(),
                    path: "/[System Overhead]".to_string(),
                    is_dir: false,
                    size: unscanned_bytes,
                    children: None,
                    file_type: "System",
                    created: None,
                    modified: None,
                    type_sizes: None,
                    dir_count: None,
                    file_count: None,
                });
                total_size = used_bytes;
            }
        }
    }

    sorted_children.sort_by(|a, b| b.size.cmp(&a.size));

    let max_children = 500;
    if sorted_children.len() > max_children {
        let size_kept: u64 = sorted_children[..max_children].iter().map(|c| c.size).sum();
        let remaining_size = total_size.saturating_sub(size_kept);
        
        sorted_children.truncate(max_children);
        
        if remaining_size > 0 {
            let path_other = if path.ends_with('/') {
                format!("{}[Other]", path)
            } else {
                format!("{}/[Other]", path)
            };
            sorted_children.push(FileNode {
                name: "[Other]".to_string(),
                path: path_other,
                is_dir: false,
                size: remaining_size,
                children: None,
                file_type: "Other",
                created: None,
                modified: None,
                type_sizes: None,
                dir_count: None,
                file_count: None,
            });
        }
    }

    let root_name = root_path.file_name()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_else(|| root_path.to_string_lossy().into_owned());

    // Final emit
    let _ = app_handle.emit("scan-progress", ScanProgress {
        current_path: "Scan complete".to_string(),
        files_scanned: progress_files.load(Ordering::Relaxed),
        bytes_scanned: progress_bytes.load(Ordering::Relaxed),
        top_level_total,
        top_level_done: top_level_total,
    });

    let mut intervals = blocked_intervals.lock().unwrap();
    let blocked_time_ms = calculate_blocked_time(&mut intervals);

    let (root_created, root_modified) = fs::metadata(&root_path).ok()
        .map(|meta| {
            let c = meta.created().ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64);
            let m = meta.modified().ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64);
            (c, m)
        })
        .unwrap_or((None, None));

    let mut type_sizes = HashMap::new();
    let mut dir_count = 0;
    let mut file_count = 0;
    for child in &sorted_children {
        if child.is_dir {
            dir_count += child.dir_count.unwrap_or(0) + 1;
            file_count += child.file_count.unwrap_or(0);
            if let Some(ref child_types) = child.type_sizes {
                for (t, s) in child_types {
                    *type_sizes.entry(t.clone()).or_insert(0) += s;
                }
            }
        } else {
            file_count += 1;
            *type_sizes.entry(child.file_type.to_string()).or_insert(0) += child.size;
        }
    }

    let full_tree = FileNode {
        name: root_name,
        path: path.clone(),
        is_dir: true,
        size: total_size,
        children: Some(sorted_children),
        file_type: "Folder",
        created: root_created,
        modified: root_modified,
        type_sizes: Some(type_sizes),
        dir_count: Some(dir_count),
        file_count: Some(file_count),
    };

    // Store in state
    {
        let mut guard = scan_state.tree.lock().unwrap();
        *guard = Some(full_tree.clone());
    }

    let pruned_tree = prune_tree_for_frontend(&full_tree);

    Ok(ScanResponse {
        tree: Some(pruned_tree),
        blocked_time_ms,
    })
}

#[tauri::command]
async fn get_disk_space(path: String) -> Result<DiskSpace, String> {
    #[cfg(target_os = "macos")]
    {
        use objc::{msg_send, sel, sel_impl};
        use objc::runtime::Object;
        use std::ffi::CString;
        use std::mem;

        let path_c = CString::new(path.clone()).map_err(|e| e.to_string())?;
        unsafe {
            let ns_url_class = objc::class!(NSURL);
            let ns_string_class = objc::class!(NSString);
            let ns_array_class = objc::class!(NSArray);

            // 1. Create NSString for the path
            let ns_path: *mut Object = msg_send![ns_string_class, alloc];
            let ns_path: *mut Object = msg_send![ns_path, initWithUTF8String: path_c.as_ptr()];
            if ns_path.is_null() {
                return Err("Failed to allocate NSString path".to_string());
            }

            // 2. Create NSURL using fileURLWithPath:
            let ns_url: *mut Object = msg_send![ns_url_class, fileURLWithPath: ns_path];
            if ns_url.is_null() {
                let _: () = msg_send![ns_path, release];
                return Err("Failed to create NSURL".to_string());
            }

            // 3. Create NSString keys
            let key_total_c = CString::new("NSURLVolumeTotalCapacityKey").unwrap();
            let key_total: *mut Object = msg_send![ns_string_class, alloc];
            let key_total: *mut Object = msg_send![key_total, initWithUTF8String: key_total_c.as_ptr()];

            let key_avail_c = CString::new("NSURLVolumeAvailableCapacityForImportantUsageKey").unwrap();
            let key_avail: *mut Object = msg_send![ns_string_class, alloc];
            let key_avail: *mut Object = msg_send![key_avail, initWithUTF8String: key_avail_c.as_ptr()];

            if key_total.is_null() || key_avail.is_null() {
                let _: () = msg_send![ns_path, release];
                if !key_total.is_null() { let _: () = msg_send![key_total, release]; }
                if !key_avail.is_null() { let _: () = msg_send![key_avail, release]; }
                return Err("Failed to allocate NSString keys".to_string());
            }

            // 4. Create NSArray of keys
            let keys_arr: [*const Object; 2] = [key_total, key_avail];
            let ns_keys: *mut Object = msg_send![ns_array_class, arrayWithObjects:keys_arr.as_ptr() count:2];

            // 5. Call resourceValuesForKeys:error: on the NSURL
            let error: *mut Object = std::ptr::null_mut();
            let values_dict: *mut Object = msg_send![ns_url, resourceValuesForKeys:ns_keys error:&error];

            let mut total: u64 = 0;
            let mut available: u64 = 0;

            if !values_dict.is_null() {
                let total_val: *mut Object = msg_send![values_dict, objectForKey:key_total];
                let avail_val: *mut Object = msg_send![values_dict, objectForKey:key_avail];

                if !total_val.is_null() {
                    total = msg_send![total_val, unsignedLongLongValue];
                }
                if !avail_val.is_null() {
                    available = msg_send![avail_val, unsignedLongLongValue];
                }
            }

            // Release allocated NSStrings
            let _: () = msg_send![ns_path, release];
            let _: () = msg_send![key_total, release];
            let _: () = msg_send![key_avail, release];

            // 6. Robust fallback to statvfs in case NSURL returns 0 or fails
            if total == 0 || available == 0 {
                let mut stats: libc::statvfs = mem::zeroed();
                if libc::statvfs(path_c.as_ptr(), &mut stats) == 0 {
                    total = stats.f_blocks as u64 * stats.f_frsize as u64;
                    available = stats.f_bavail as u64 * stats.f_frsize as u64;
                } else {
                    return Err("Failed to query disk space via statvfs".to_string());
                }
            }

            Ok(DiskSpace { total, available })
        }
    }

    #[cfg(not(target_os = "macos"))]
    {
        use std::ffi::CString;
        use std::mem;

        let c_path = CString::new(path).map_err(|e| e.to_string())?;
        unsafe {
            let mut stats: libc::statvfs = mem::zeroed();
            if libc::statvfs(c_path.as_ptr(), &mut stats) == 0 {
                let total = stats.f_blocks as u64 * stats.f_frsize as u64;
                let available = stats.f_bavail as u64 * stats.f_frsize as u64;
                Ok(DiskSpace { total, available })
            } else {
                Err("Failed to query disk space via statvfs".to_string())
            }
        }
    }
}

#[derive(Serialize)]
struct DiskSpace {
    total: u64,
    available: u64,
}

#[tauri::command]
async fn open_item(path: String) -> Result<(), String> {
    let path_buf = PathBuf::from(&path);
    if !path_buf.exists() {
        return Err("Path does not exist".to_string());
    }
    open::that(&path_buf).map_err(|e| format!("Failed to open item: {}", e))
}

#[tauri::command]
async fn quicklook_item(path: String, app: AppHandle) {
    #[cfg(target_os = "macos")]
    {
        use objc::{msg_send, sel, sel_impl};
        use std::ffi::CString;

        let path_c = CString::new(path).unwrap();
        let _ = app.run_on_main_thread(move || {
            unsafe {
                let ns_workspace: *mut objc::runtime::Object = msg_send![objc::class!(NSWorkspace), sharedWorkspace];
                if !ns_workspace.is_null() {
                    let ns_string_class = objc::class!(NSString);
                    
                    let ns_path: *mut objc::runtime::Object = msg_send![ns_string_class, alloc];
                    let ns_path: *mut objc::runtime::Object = msg_send![
                        ns_path,
                        initWithUTF8String: path_c.as_ptr()
                    ];
                    
                    let empty_c = CString::new("").unwrap();
                    let ns_empty: *mut objc::runtime::Object = msg_send![ns_string_class, alloc];
                    let ns_empty: *mut objc::runtime::Object = msg_send![
                        ns_empty,
                        initWithUTF8String: empty_c.as_ptr()
                    ];

                    let _: bool = msg_send![
                        ns_workspace,
                        selectFile: ns_path
                        inFileViewerRootedAtPath: ns_empty
                    ];
                    
                    let _: () = msg_send![ns_path, release];
                    let _: () = msg_send![ns_empty, release];
                }
            }
        });
    }
}

#[tauri::command]
fn quicklook_preview(path: String) -> Result<(), String> {
    use std::process::Command;
    Command::new("qlmanage")
        .arg("-p")
        .arg(path)
        .spawn()
        .map_err(|e| format!("Failed to trigger QuickLook: {}", e))?;
    Ok(())
}

#[tauri::command]
fn get_home_dir() -> Result<String, String> {
    dirs::home_dir()
        .map(|p| p.to_string_lossy().into_owned())
        .ok_or_else(|| "Failed to resolve home directory".to_string())
}

struct AppMenuState {
    move_to_trash_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    select_folder_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    scan_whole_disk_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    mode_free_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    mode_pro_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    demo_data_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    open_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    reveal_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    quick_view_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    copy_path_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
}

#[tauri::command]
fn purchase_pro_appstore() {
    #[cfg(target_os = "macos")]
    {
        use std::ffi::CString;
        let product_id = CString::new("com.wwarby.spectraspace.pro_annual").unwrap();
        unsafe {
            storekit_purchase(product_id.as_ptr());
        }
    }
}

#[tauri::command]
fn restore_purchases_appstore() {
    #[cfg(target_os = "macos")]
    {
        unsafe {
            storekit_restore_purchases();
        }
    }
}

#[derive(Serialize)]
struct SystemTelemetryInfo {
    os_version: String,
    device_model: String,
    device_arch: String,
}

#[tauri::command]
fn open_url(url: String) {
    let _ = open::that(url);
}

#[tauri::command]
fn get_system_telemetry() -> SystemTelemetryInfo {
    use std::process::Command;
    
    let os_version = Command::new("sw_vers")
        .arg("-productVersion")
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "macOS Unknown".to_string());
        
    let device_model = Command::new("sysctl")
        .args(&["-n", "hw.model"])
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "Mac".to_string());

    let device_arch = Command::new("sysctl")
        .args(&["-n", "hw.machine"])
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "Unknown".to_string());

    SystemTelemetryInfo {
        os_version,
        device_model,
        device_arch,
    }
}

#[tauri::command]
fn update_menu_state(app: AppHandle, has_selection: bool) {
    let state = app.state::<AppMenuState>();
    
    let trash_item = {
        let guard = state.move_to_trash_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = trash_item {
        let _ = item.set_enabled(has_selection);
    }

    let open_item = {
        let guard = state.open_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = open_item {
        let _ = item.set_enabled(has_selection);
    }

    let reveal_item = {
        let guard = state.reveal_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = reveal_item {
        let _ = item.set_enabled(has_selection);
    }

    let quick_view_item = {
        let guard = state.quick_view_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = quick_view_item {
        let _ = item.set_enabled(has_selection);
    }

    let copy_path_item = {
        let guard = state.copy_path_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = copy_path_item {
        let _ = item.set_enabled(has_selection);
    }
}

#[tauri::command]
fn update_pro_status(app: AppHandle, is_pro: bool) {
    let state = app.state::<AppMenuState>();
    let select_folder = {
        let guard = state.select_folder_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = select_folder {
        let _ = item.set_enabled(true);
    }
    let scan_disk = {
        let guard = state.scan_whole_disk_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = scan_disk {
        let _ = item.set_enabled(true);
    }

    // Update CheckMenuItem states
    let free_item = {
        let guard = state.mode_free_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = free_item {
        let _ = item.set_checked(!is_pro);
    }
    let pro_item = {
        let guard = state.mode_pro_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = pro_item {
        let _ = item.set_checked(is_pro);
    }
}

#[tauri::command]
fn update_demo_data_status(app: AppHandle, is_demo: bool) {
    let state = app.state::<AppMenuState>();
    let item = {
        let guard = state.demo_data_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = item {
        let _ = item.set_checked(is_demo);
    }
}

#[tauri::command]
fn get_sentry_environment() -> String {
    let is_dev = std::env::var("SPECTRASPACE_DEV").unwrap_or_default() == "1";
    if is_dev {
        return "development".into();
    }
    
    #[cfg(target_os = "macos")]
    {
        if let Ok(mut exe_path) = std::env::current_exe() {
            let _ = exe_path.pop(); // Pop binary name
            let _ = exe_path.pop(); // Pop MacOS directory
            let receipt_path = exe_path.join("_MASReceipt").join("receipt");
            if receipt_path.exists() {
                if let Ok(data) = std::fs::read(&receipt_path) {
                    let data_str = String::from_utf8_lossy(&data);
                    if data_str.contains("ProductionSandbox") {
                        return "beta".into();
                    }
                }
            }
        }
    }
    
    "production".into()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let dsn = std::env::var("SENTRY_DSN")
        .unwrap_or_else(|_| option_env!("SENTRY_DSN").unwrap_or("https://b0ebea87d2f8afe63275b7ffe5978205@o4511557685084160.ingest.de.sentry.io/4511557769625680").to_string());
    
    let env = get_sentry_environment();
    let _sentry_guard = if !dsn.is_empty() {
        Some(sentry::init((
            dsn,
            sentry::ClientOptions {
                release: Some(concat!("spectra-space@", env!("CARGO_PKG_VERSION")).into()),
                environment: Some(env.into()),
                ..Default::default()
            }
        )))
    } else {
        None
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppMenuState {
            move_to_trash_item: Mutex::new(None),
            select_folder_item: Mutex::new(None),
            scan_whole_disk_item: Mutex::new(None),
            mode_free_item: Mutex::new(None),
            mode_pro_item: Mutex::new(None),
            demo_data_item: Mutex::new(None),
            open_menu_item: Mutex::new(None),
            reveal_menu_item: Mutex::new(None),
            quick_view_menu_item: Mutex::new(None),
            copy_path_menu_item: Mutex::new(None),
        })
        .manage(ScanResultState {
            tree: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            select_directory,
            cancel_scan,
            trash_items,
            open_item,
            start_scan,
            get_disk_space,
            quicklook_item,
            quicklook_preview,
            update_menu_state,
            update_pro_status,
            update_demo_data_status,
            get_home_dir,
            purchase_pro_appstore,
            restore_purchases_appstore,
            get_system_telemetry,
            open_url,
            get_sentry_environment,
            get_directory_children
        ])
        .setup(|app| {
            unsafe {
                APP_HANDLE = Some(app.handle().clone());
            }

            #[cfg(target_os = "macos")]
            unsafe {
                storekit_init(rust_storekit_callback);
            }

            // SpectraSpace menu
            let about_item = MenuItem::with_id(app, "about", "About SpectraSpace", true, None::<&str>)?;
            let quit_item = PredefinedMenuItem::quit(app, None)?;
            let app_submenu = Submenu::with_items(
                app,
                "SpectraSpace",
                true,
                &[&about_item, &PredefinedMenuItem::separator(app)?, &quit_item]
            )?;

            // File menu - file operations
            let open_menu_item = MenuItem::with_id(app, "open", "Open", false, Some("CmdOrCtrl+O"))?;
            let reveal_menu_item = MenuItem::with_id(app, "reveal", "Reveal in Finder", false, Some("CmdOrCtrl+R"))?;
            let quick_view_menu_item = MenuItem::with_id(app, "quick_view", "Quick View", false, None::<&str>)?;
            let copy_path_menu_item = MenuItem::with_id(app, "copy_path", "Copy Full Path", false, Some("Option+CmdOrCtrl+C"))?;

            // File menu - scanning operations
            let scan_home_item = MenuItem::with_id(app, "scan_home", "Scan Home Directory", true, Some("CmdOrCtrl+H"))?;
            let select_folder_item = MenuItem::with_id(app, "select_folder", "Select Folder to Scan...", true, Some("CmdOrCtrl+Shift+O"))?;
            let scan_disk_item = MenuItem::with_id(app, "scan_whole_disk", "Scan Whole Hard Drive", true, Some("CmdOrCtrl+D"))?;
            let move_to_trash_item = MenuItem::with_id(app, "move_to_trash", "Move to Trash", false, Some("CmdOrCtrl+Backspace"))?;
            let reset_warnings_item = MenuItem::with_id(app, "reset_warnings", "Reset Warnings", true, None::<&str>)?;
            
            // Checkable items for Developer -> User Experience menu
            let mode_free_item = CheckMenuItemBuilder::new("Free")
                .id("experience-free")
                .checked(true)
                .build(app)?;
            let mode_pro_item = CheckMenuItemBuilder::new("Pro")
                .id("experience-pro")
                .checked(false)
                .build(app)?;
            let demo_data_item = CheckMenuItemBuilder::new("Use Demo Data")
                .id("dev-demo-data")
                .checked(false)
                .build(app)?;
            
            // Store items in the AppMenuState
            {
                let state = app.handle().state::<AppMenuState>();
                *state.move_to_trash_item.lock().unwrap() = Some(move_to_trash_item.clone());
                *state.select_folder_item.lock().unwrap() = Some(select_folder_item.clone());
                *state.scan_whole_disk_item.lock().unwrap() = Some(scan_disk_item.clone());
                *state.mode_free_item.lock().unwrap() = Some(mode_free_item.clone());
                *state.mode_pro_item.lock().unwrap() = Some(mode_pro_item.clone());
                *state.demo_data_item.lock().unwrap() = Some(demo_data_item.clone());
                *state.open_menu_item.lock().unwrap() = Some(open_menu_item.clone());
                *state.reveal_menu_item.lock().unwrap() = Some(reveal_menu_item.clone());
                *state.quick_view_menu_item.lock().unwrap() = Some(quick_view_menu_item.clone());
                *state.copy_path_menu_item.lock().unwrap() = Some(copy_path_menu_item.clone());
            }

            let file_submenu = Submenu::with_items(
                app,
                "File",
                true,
                &[
                    &open_menu_item,
                    &reveal_menu_item,
                    &quick_view_menu_item,
                    &copy_path_menu_item,
                    &move_to_trash_item,
                    &PredefinedMenuItem::separator(app)?,
                    &scan_home_item,
                    &select_folder_item,
                    &scan_disk_item,
                    &PredefinedMenuItem::separator(app)?,
                    &reset_warnings_item
                ]
            )?;

            // Edit menu (renamed to "Edit\u{200B}" to avoid native OS dictation/emoji/autofill items)
            let select_all_item = MenuItem::with_id(app, "select_all", "Select All", true, Some("CmdOrCtrl+A"))?;
            let edit_submenu = Submenu::with_items(
                app,
                "Edit\u{200B}",
                true,
                &[&select_all_item]
            )?;

            // Language submenu - available to all users as a top-level menu
            let change_lang_submenu = Submenu::with_id_and_items(
                app,
                "change_lang_menu",
                "Language",
                true,
                &[
                    &MenuItem::with_id(app, "lang-en", "English", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-zh", "Chinese (中文)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ja", "Japanese (日本語)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-de", "German (Deutsch)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-fr", "French (Français)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ko", "Korean (한국어)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-es", "Spanish (Español)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-it", "Italian (Italiano)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-pt", "Portuguese (Português)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ru", "Russian (Русский)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-nl", "Dutch (Nederlands)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sv", "Swedish (Svenska)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ar", "Arabic (العربية)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-da", "Danish (Dansk)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-fi", "Finnish (Suomi)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-no", "Norwegian (Norsk)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-tr", "Turkish (Türkçe)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-pl", "Polish (Polski)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-th", "Thai (ไทย)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-vi", "Vietnamese (Tiếng Việt)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-id", "Indonesian (Bahasa Indonesia)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ms", "Malay (Bahasa Melayu)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-el", "Greek (Ελληνικά)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-hu", "Hungarian (Magyar)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-cs", "Czech (Čeština)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ro", "Romanian (Română)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-uk", "Ukrainian (Українська)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-hr", "Croatian (Hrvatski)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sk", "Slovak (Slovenčina)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ca", "Catalan (Català)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-he", "Hebrew (עברית)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-hi", "Hindi (हिन्दी)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-bg", "Bulgarian (Български)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-et", "Estonian (Eesti)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-lv", "Latvian (Latviešu)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-lt", "Lithuanian (Lietuvių)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sl", "Slovenian (Slovenščina)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sr", "Serbian (Српски)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-cy", "Welsh (Cymraeg)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-is", "Icelandic (Íslenska)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ga", "Irish (Gaeilge)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-lb", "Luxembourgish (Lëtzebuergesch)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-af", "Afrikaans", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-tl", "Filipino (Tagalog)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ta", "Tamil (தமிழ்)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-te", "Telugu (తెలుగు)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-eu", "Basque (Euskara)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-gl", "Galician (Galego)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-mt", "Maltese (Malti)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-bn", "Bengali (বাংলা)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-gu", "Gujarati (ગુજરાતી)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-kn", "Kannada (ಕನ್ನಡ)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-mk", "Macedonian (Македонски)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ml", "Malayalam (മലയാളം)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-mr", "Marathi (मराठी)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-or", "Odia (ଓଡ଼ିଆ)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-pa", "Punjabi (ਪੰਜਾਬੀ)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sq", "Albanian (Shqip)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sw", "Swahili (Kiswahili)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ur", "Urdu (اردو)", true, None::<&str>)?,
                ]
            )?;

            // Check if developer mode is enabled via environment variable
            let is_dev_mode = std::env::var("SPECTRASPACE_DEV").unwrap_or_default() == "1";
            
            // Build menu
            let menu = if is_dev_mode {
                let experience_submenu = Submenu::with_id_and_items(
                    app,
                    "experience_menu",
                    "User Experience",
                    true,
                    &[&mode_free_item, &mode_pro_item]
                )?;
                let resize_1440 = MenuItem::with_id(app, "dev-resize-1440-900", "1440 x 900 px", true, None::<&str>)?;
                let resize_2560 = MenuItem::with_id(app, "dev-resize-2560-1600", "2560 x 1600 px", true, None::<&str>)?;
                let resize_submenu = Submenu::with_id_and_items(
                    app,
                    "resize_menu",
                    "Resize to",
                    true,
                    &[&resize_1440, &resize_2560]
                )?;
                let restart_item = MenuItem::with_id(app, "dev-restart", "Restart Application", true, Some("CmdOrCtrl+Alt+R"))?;
                let dev_submenu = Submenu::with_id_and_items(
                    app,
                    "dev_menu",
                    "Developer",
                    true,
                    &[
                        &experience_submenu,
                        &demo_data_item,
                        &PredefinedMenuItem::separator(app)?,
                        &resize_submenu,
                        &PredefinedMenuItem::separator(app)?,
                        &restart_item
                    ]
                )?;
                Menu::with_items(app, &[&app_submenu, &file_submenu, &edit_submenu, &change_lang_submenu, &dev_submenu])?
            } else {
                Menu::with_items(app, &[&app_submenu, &file_submenu, &edit_submenu, &change_lang_submenu])?
            };
            
            app.set_menu(menu)?;
 
            // Listen to menu events
            app.on_menu_event(move |app_handle, event| {
                let id = event.id().as_ref();
                if id == "about" {
                    let _ = app_handle.emit("menu-about", ());
                } else if id == "open" {
                    let _ = app_handle.emit("menu-open", ());
                } else if id == "reveal" {
                    let _ = app_handle.emit("menu-reveal", ());
                } else if id == "quick_view" {
                    let _ = app_handle.emit("menu-quick-view", ());
                } else if id == "copy_path" {
                    let _ = app_handle.emit("menu-copy-path", ());
                } else if id == "scan_home" {
                    let _ = app_handle.emit("menu-scan-home", ());
                } else if id == "select_folder" {
                    let _ = app_handle.emit("menu-select-folder", ());
                } else if id == "scan_whole_disk" {
                    let _ = app_handle.emit("menu-scan-whole-disk", ());
                } else if id == "select_all" {
                    let _ = app_handle.emit("menu-select-all", ());
                } else if id == "move_to_trash" {
                    let _ = app_handle.emit("menu-move-to-trash", ());
                } else if id == "reset_warnings" {
                    let _ = app_handle.emit("menu-reset-warnings", ());
                } else if id == "experience-free" {
                    let _ = app_handle.emit("menu-set-pro", false);
                } else if id == "experience-pro" {
                    let _ = app_handle.emit("menu-set-pro", true);
                } else if id == "dev-demo-data" {
                    let state = app_handle.state::<AppMenuState>();
                    let checked = {
                        let guard = state.demo_data_item.lock().unwrap();
                        guard.as_ref().map(|x| x.is_checked().unwrap_or(false)).unwrap_or(false)
                    };
                    let _ = app_handle.emit("menu-set-demo-data", checked);
                } else if id == "dev-resize-1440-900" {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.set_size(tauri::Size::Logical(tauri::LogicalSize {
                            width: 1440.0,
                            height: 900.0,
                        }));
                    }
                } else if id == "dev-resize-2560-1600" {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.set_size(tauri::Size::Logical(tauri::LogicalSize {
                            width: 2560.0,
                            height: 1600.0,
                        }));
                    }
                } else if id == "dev-restart" {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.reload();
                    }
                } else if id.starts_with("lang-") {
                    let lang_code = &id[5..];
                    let _ = app_handle.emit("menu-change-lang", lang_code.to_string());
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn test_classify_file() {
        assert_eq!(classify_file(Path::new("video.mp4")), "Media");
        assert_eq!(classify_file(Path::new("image.PNG")), "Media");
        assert_eq!(classify_file(Path::new("document.pdf")), "Document");
        assert_eq!(classify_file(Path::new("archive.tar.gz")), "Archive");
        assert_eq!(classify_file(Path::new("code.rs")), "Code");
        assert_eq!(classify_file(Path::new("system.dylib")), "System");
        assert_eq!(classify_file(Path::new("unknown_file.xyz")), "Other");
    }

    #[test]
    fn test_get_disk_space() {
        let res = tauri::async_runtime::block_on(get_disk_space("/".to_string()));
        assert!(res.is_ok());
        let disk_space = res.unwrap();
        assert!(disk_space.total > 0);
        assert!(disk_space.available > 0);
        assert!(disk_space.total >= disk_space.available);
    }

    #[test]
    fn test_get_system_telemetry() {
        let telemetry = get_system_telemetry();
        assert!(!telemetry.os_version.is_empty());
        assert!(!telemetry.device_model.is_empty());
        assert!(!telemetry.device_arch.is_empty());
    }

    #[test]
    fn test_scan_path() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        // Create a temporary directory structure for testing
        let temp_dir = std::env::temp_dir().join("spectra_space_test_dir");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();
        
        let file1 = temp_dir.join("test_media.mp4");
        std::fs::write(&file1, "dummy media content").unwrap(); // 19 bytes
        
        let sub_dir = temp_dir.join("subdir");
        std::fs::create_dir(&sub_dir).unwrap();
        
        let file2 = sub_dir.join("test_code.rs");
        std::fs::write(&file2, "fn main() {}").unwrap(); // 12 bytes

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(Mutex::new(HashSet::new()));

        let result = scan_path(
            &temp_dir,
            0,
            &progress_bytes,
            &progress_files,
            handle,
            &last_emit,
            1,
            &top_level_done,
            &visited_dirs,
        );

        assert!(result.is_some());
        let root_node = result.unwrap();
        assert_eq!(root_node.name, "spectra_space_test_dir");
        assert!(root_node.is_dir);
        assert_eq!(root_node.size, 19 + 12);
        assert_eq!(root_node.children.len(), 2);
        
        // Clean up
        let _ = std::fs::remove_dir_all(&temp_dir);
    }
}

