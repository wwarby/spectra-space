pub mod node;
pub mod core;

use std::path::{Path, PathBuf};
use std::fs;
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex};
use std::sync::atomic::AtomicU64;
use std::collections::{HashMap, HashSet};
use tauri::{AppHandle, Emitter, Manager};
use compact_str::CompactString;

use self::node::{FileNode, ScanResponse, DiskSpace, FileTypeSizes, InMemoryNode, ScanProgress, DirectoryData, FileType};
pub use self::core::CANCEL;
use self::core::{
    scan_path, to_file_node, convert_children, get_relative_components,
    find_node_by_components, remove_by_components, calculate_blocked_time
};

pub struct ScanResultState {
    pub tree: Mutex<Option<InMemoryNode>>,
    pub root_path: Mutex<String>,
}

impl ScanResultState {
    pub fn new() -> Self {
        Self {
            tree: Mutex::new(None),
            root_path: Mutex::new(String::new()),
        }
    }
}

#[tauri::command]
pub async fn get_directory_children(
    path: String,
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<Vec<FileNode>, String> {
    let root_path = scan_state.root_path.lock().unwrap().clone();
    let guard = scan_state.tree.lock().unwrap();
    if let Some(ref root) = *guard {
        if let Some(components) = get_relative_components(&root_path, &path) {
            if let Some(node) = find_node_by_components(root, &components) {
                let children = convert_children(node, &path);
                return Ok(children);
            }
        }
    }
    Err("Directory not found or scan not initialized".to_string())
}

#[tauri::command]
pub async fn select_directory(default_path: Option<String>) -> Option<String> {
    let mut dialog = rfd::FileDialog::new()
        .set_title("Select Folder to Scan");
        
    if let Some(ref path_str) = default_path {
        if !path_str.is_empty() {
            dialog = dialog.set_directory(PathBuf::from(path_str));
        }
    }
    
    let folder = dialog.pick_folder();
    folder.map(|p| p.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn check_directory_read_permission(path: String) -> bool {
    std::fs::read_dir(path).is_ok()
}

#[tauri::command]
pub async fn cancel_scan() {
    CANCEL.store(true, Ordering::Relaxed);
}

#[tauri::command]
pub async fn clear_scan_state(
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<(), String> {
    let mut guard = scan_state.tree.lock().unwrap();
    *guard = None;
    let mut rpath_guard = scan_state.root_path.lock().unwrap();
    rpath_guard.clear();
    Ok(())
}

pub fn trash_items_internal(
    paths: Vec<String>,
    tree: &mut Option<InMemoryNode>,
    root_path_str: &str,
) -> Result<(), String> {
    eprintln!("DEBUG: trash_items called with paths: {:?}", paths);
    
    // Log to a file in the workspace
    if let Ok(mut log_file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open("/Users/wwarby/GIT/spectra-space/trash_log.txt")
    {
        use std::io::Write;
        let _ = writeln!(log_file, "--- trash_items called ---");
        let _ = writeln!(log_file, "paths: {:?}", paths);
        let _ = writeln!(log_file, "root_path: {:?}", root_path_str);
        for p in &paths {
            let pb = PathBuf::from(p);
            let _ = writeln!(log_file, "path: {:?}, exists: {}", pb, pb.exists());
        }
    }

    let mut path_bufs = Vec::new();
    for p in &paths {
        let pb = PathBuf::from(p);
        if pb.exists() {
            eprintln!("DEBUG: path exists: {:?}", pb);
            path_bufs.push(pb.clone());
        } else {
            eprintln!("DEBUG: path DOES NOT exist: {:?}", pb);
        }
    }
    
    if !path_bufs.is_empty() {
        eprintln!("DEBUG: trashing paths: {:?}", path_bufs);
        let res = trash::delete_all(&path_bufs);
        eprintln!("DEBUG: trash::delete_all result: {:?}", res);
        res.map_err(|e| format!("Failed to move to Trash: {}", e))?;
    } else {
        eprintln!("DEBUG: no paths to trash");
    }

    // Update the stored Rust in-memory tree
    if let Some(ref mut root) = *tree {
        for p in &paths {
            if let Some(components) = get_relative_components(root_path_str, p) {
                remove_by_components(root, &components);
            }
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn trash_items(
    paths: Vec<String>,
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<(), String> {
    let mut guard = scan_state.tree.lock().unwrap();
    let root_path_str = scan_state.root_path.lock().unwrap().clone();
    trash_items_internal(paths, &mut *guard, &root_path_str)
}


#[tauri::command]
pub async fn start_scan(
    path: String,
    app_handle: AppHandle,
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<ScanResponse, String> {
    CANCEL.store(false, Ordering::Relaxed);
    // Explicitly drop any previously cached tree first to free up memory before the new scan starts
    {
        let mut guard = scan_state.tree.lock().unwrap();
        *guard = None;
        let mut rpath_guard = scan_state.root_path.lock().unwrap();
        rpath_guard.clear();
    }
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
    let root_meta = fs::symlink_metadata(&root_path).ok();
    if let Some(m) = root_meta {
        use std::os::unix::fs::MetadataExt;
        let dev = m.dev();
        let ino = m.ino();
        visited_dirs.lock().unwrap().insert((dev, ino));
    }

    let scan_start = std::time::Instant::now();
    let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

    use rayon::prelude::*;

    // Scan in parallel using Rayon
    let children: Vec<InMemoryNode> = top_level_paths.into_par_iter()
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
                sorted_children.push(InMemoryNode {
                    name: CompactString::new("[System Overhead]"),
                    is_dir: false,
                    size: unscanned_bytes,
                    file_type: FileType::System,
                    created: 0,
                    modified: 0,
                    dir_data: None,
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
            sorted_children.push(InMemoryNode {
                name: CompactString::new("[Other]"),
                is_dir: false,
                size: remaining_size,
                file_type: FileType::Other,
                created: 0,
                modified: 0,
                dir_data: None,
            });
        }
    }
    sorted_children.shrink_to_fit();

    let root_name_str = root_path.file_name()
        .map(|s| s.to_string_lossy())
        .unwrap_or_else(|| root_path.to_string_lossy());
    let root_name = CompactString::new(&root_name_str);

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
                .map(|d| d.as_secs() as u32)
                .unwrap_or(0);
            let m = meta.modified().ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs() as u32)
                .unwrap_or(0);
            (c, m)
        })
        .unwrap_or((0, 0));

    let mut type_sizes = FileTypeSizes::default();
    let mut dir_count = 0;
    let mut file_count = 0;
    for child in &sorted_children {
        if child.is_dir {
            if let Some(ref d) = child.dir_data {
                dir_count += d.dir_count + 1;
                file_count += d.file_count;
                type_sizes.audio += d.type_sizes.audio;
                type_sizes.video += d.type_sizes.video;
                type_sizes.image += d.type_sizes.image;
                type_sizes.document += d.type_sizes.document;
                type_sizes.archive += d.type_sizes.archive;
                type_sizes.code += d.type_sizes.code;
                type_sizes.system += d.type_sizes.system;
                type_sizes.other += d.type_sizes.other;
            }
        } else {
            file_count += 1;
            match child.file_type {
                FileType::Audio => type_sizes.audio += child.size,
                FileType::Video => type_sizes.video += child.size,
                FileType::Image => type_sizes.image += child.size,
                FileType::Document => type_sizes.document += child.size,
                FileType::Archive => type_sizes.archive += child.size,
                FileType::Code => type_sizes.code += child.size,
                FileType::System => type_sizes.system += child.size,
                _ => type_sizes.other += child.size,
            }
        }
    }

    let full_tree = InMemoryNode {
        name: root_name,
        is_dir: true,
        size: total_size,
        file_type: FileType::Folder,
        created: root_created,
        modified: root_modified,
        dir_data: Some(Box::new(DirectoryData {
            children: sorted_children,
            type_sizes,
            dir_count,
            file_count,
        })),
    };

    // Store in state
    {
        let mut guard = scan_state.tree.lock().unwrap();
        *guard = Some(full_tree.clone());
        let mut rpath_guard = scan_state.root_path.lock().unwrap();
        *rpath_guard = path.clone();
    }

    let pruned_tree = to_file_node(&full_tree, &path);

    Ok(ScanResponse {
        tree: Some(pruned_tree),
        blocked_time_ms,
    })
}

#[tauri::command]
pub async fn get_disk_space(path: String) -> Result<DiskSpace, String> {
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

            let ns_path: *mut Object = msg_send![ns_string_class, alloc];
            let ns_path: *mut Object = msg_send![ns_path, initWithUTF8String: path_c.as_ptr()];
            if ns_path.is_null() {
                return Err("Failed to allocate NSString path".to_string());
            }

            let ns_url: *mut Object = msg_send![ns_url_class, fileURLWithPath: ns_path];
            if ns_url.is_null() {
                let _: () = msg_send![ns_path, release];
                return Err("Failed to create NSURL".to_string());
            }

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

            let keys_arr: [*const Object; 2] = [key_total, key_avail];
            let ns_keys: *mut Object = msg_send![ns_array_class, arrayWithObjects:keys_arr.as_ptr() count:2];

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

            let _: () = msg_send![ns_path, release];
            let _: () = msg_send![key_total, release];
            let _: () = msg_send![key_avail, release];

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

#[tauri::command]
pub async fn open_item(path: String) -> Result<(), String> {
    let path_buf = PathBuf::from(&path);
    if !path_buf.exists() {
        return Err("Path does not exist".to_string());
    }
    open::that(&path_buf).map_err(|e| format!("Failed to open item: {}", e))
}

#[tauri::command]
pub async fn quicklook_item(path: String, _app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        use std::process::Command;
        Command::new("open")
            .arg("-R")
            .arg(path)
            .spawn()
            .map_err(|e| format!("Failed to reveal item in Finder: {}", e))?;
        Ok(())
    }
    #[cfg(not(target_os = "macos"))]
    {
        Err("Reveal in Finder is only supported on macOS".to_string())
    }
}

#[tauri::command]
pub fn quicklook_preview(path: String) -> Result<(), String> {
    use std::process::Command;
    Command::new("qlmanage")
        .arg("-p")
        .arg(path)
        .spawn()
        .map_err(|e| format!("Failed to trigger QuickLook: {}", e))?;
    Ok(())
}

#[cfg(target_os = "macos")]
fn get_real_home_dir() -> Option<String> {
    use libc::{getpwuid, getuid};
    use std::ffi::CStr;
    unsafe {
        let uid = getuid();
        let passwd = getpwuid(uid);
        if passwd.is_null() {
            return None;
        }
        let home_dir_cstr = CStr::from_ptr((*passwd).pw_dir);
        home_dir_cstr.to_str().ok().map(|s| s.to_string())
    }
}

#[tauri::command]
pub fn get_home_dir() -> Result<String, String> {
    #[cfg(target_os = "macos")]
    {
        if let Some(real_home) = get_real_home_dir() {
            return Ok(real_home);
        }
    }
    dirs::home_dir()
        .map(|p| p.to_string_lossy().into_owned())
        .ok_or_else(|| "Failed to resolve home directory".to_string())
}

#[tauri::command]
pub fn get_extension_kind(ext: String) -> String {
    #[cfg(target_os = "macos")]
    {
        use std::ffi::{CString, CStr};
        
        extern "C" {
            fn get_macos_extension_kind(ext: *const libc::c_char) -> *mut libc::c_char;
        }

        if let Ok(c_ext) = CString::new(ext) {
            unsafe {
                let ptr = get_macos_extension_kind(c_ext.as_ptr());
                if !ptr.is_null() {
                    let kind = CStr::from_ptr(ptr).to_string_lossy().into_owned();
                    libc::free(ptr as *mut libc::c_void);
                    return kind;
                }
            }
        }
    }
    "Document".to_string()
}


fn find_all_files(
    node: &InMemoryNode,
    current_path: &Path,
    files: &mut Vec<(PathBuf, u64, u32)>,
) {
    let node_path = current_path.join(node.name.as_str());
    if node.is_dir {
        if let Some(ref dir_data) = node.dir_data {
            for child in &dir_data.children {
                find_all_files(child, &node_path, files);
            }
        }
    } else {
        if node.size >= 1024 * 1024 {
            files.push((node_path, node.size, node.modified));
        }
    }
}

fn files_are_identical(path1: &Path, path2: &Path) -> std::io::Result<bool> {
    use std::fs::File;
    use std::io::Read;

    let mut f1 = File::open(path1)?;
    let mut f2 = File::open(path2)?;

    let mut buf1 = [0; 4096];
    let mut buf2 = [0; 4096];

    loop {
        let n1 = f1.read(&mut buf1)?;
        let n2 = f2.read(&mut buf2)?;

        if n1 != n2 {
            return Ok(false);
        }
        if n1 == 0 {
            return Ok(true);
        }
        if buf1[..n1] != buf2[..n2] {
            return Ok(false);
        }
    }
}

#[derive(serde::Serialize, Clone)]
pub struct DuplicateFile {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub modified: u64,
}

#[derive(serde::Serialize, Clone)]
pub struct DuplicateGroup {
    pub size: u64,
    pub files: Vec<DuplicateFile>,
}

fn collect_files_from_filesystem(dir: &Path, is_root: bool) -> Vec<(PathBuf, u64, u32)> {
    use rayon::prelude::*;

    // Check if the directory name matches virtual, developer, or library directories to skip early
    if !is_root {
        if let Some(name) = dir.file_name().and_then(|n| n.to_str()) {
            let is_excluded = name.starts_with('.')
                || name == "node_modules"
                || name == "target"
                || name == "Library"
                || name == "dev"
                || name == "proc"
                || name == "sys"
                || name == "Volumes"
                || name == "Network"
                || name == "CloudStorage";
            if is_excluded {
                return Vec::new();
            }
        }
    }

    let entries = match fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return Vec::new(),
    };

    let mut paths = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if let Ok(meta) = fs::symlink_metadata(&path) {
            if meta.is_symlink() {
                continue;
            }
            paths.push((path, meta));
        }
    }

    paths.into_par_iter()
        .flat_map(|(path, meta): (PathBuf, fs::Metadata)| {
            if meta.is_dir() {
                collect_files_from_filesystem(&path, false)
            } else if meta.is_file() {
                let size = meta.len();
                if size >= 1024 * 1024 {
                    // Skip hidden files starting with .
                    if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                        if name.starts_with('.') {
                            return Vec::new();
                        }
                    }
                    let modified = meta.modified()
                        .ok()
                        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                        .map(|d| d.as_secs() as u32)
                        .unwrap_or(0);
                    vec![(path, size, modified)]
                } else {
                    Vec::new()
                }
            } else {
                Vec::new()
            }
        })
        .collect()
}

fn get_first_block_hash(path: &Path) -> std::io::Result<u64> {
    use std::fs::File;
    use std::io::Read;
    use std::collections::hash_map::DefaultHasher;
    use std::hash::Hasher;

    let mut f = File::open(path)?;
    let mut buf = [0; 4096];
    let n = f.read(&mut buf)?;
    
    let mut hasher = DefaultHasher::new();
    hasher.write(&buf[..n]);
    Ok(hasher.finish())
}

pub fn get_duplicate_files_internal(
    tree: &Option<InMemoryNode>,
    root_path_str: &str,
    path: Option<String>,
) -> Result<Vec<DuplicateGroup>, String> {
    let mut all_files = Vec::new();
    
    if let Some(target_path_str) = path {
        if !target_path_str.is_empty() {
            let target_path = PathBuf::from(&target_path_str);
            eprintln!("get_duplicate_files: Scanning filesystem target: {:?}", target_path);
            all_files = collect_files_from_filesystem(&target_path, true);
            eprintln!("get_duplicate_files: Found {} files under {:?}", all_files.len(), target_path);
        }
    } else {
        if let Some(ref root) = *tree {
            let root_path = PathBuf::from(root_path_str);
            let parent_path = root_path.parent().unwrap_or(&root_path);
            find_all_files(root, parent_path, &mut all_files);
        }
    }

    // Group files by size (only consider files larger than 1 MB)
    let mut size_groups: HashMap<u64, Vec<(PathBuf, u32)>> = HashMap::new();
    for (path, size, modified) in all_files {
        if size >= 1024 * 1024 {
            size_groups.entry(size).or_default().push((path, modified));
        }
    }

    let mut duplicate_groups = Vec::new();

    // For each size group with size >= 2, check for identical files using first-block hashing
    for (size, paths) in size_groups {
        if paths.len() < 2 {
            continue;
        }

        // Group files by their first-block hash
        let mut hash_groups: HashMap<u64, Vec<(PathBuf, u32)>> = HashMap::new();
        for (path, modified) in paths {
            if let Ok(hash) = get_first_block_hash(&path) {
                hash_groups.entry(hash).or_default().push((path, modified));
            }
        }

        // For each hash group with >= 2 candidates, do a full comparison check
        for (_hash, candidates) in hash_groups {
            if candidates.len() < 2 {
                continue;
            }

            let mut subgroups: Vec<Vec<(PathBuf, u32)>> = Vec::new();
            for (path, modified) in candidates {
                let mut matched = false;
                for subgroup in &mut subgroups {
                    if let Some((ref representative, _)) = subgroup.first() {
                        if let Ok(true) = files_are_identical(&path, representative) {
                            subgroup.push((path.clone(), modified));
                            matched = true;
                            break;
                        }
                    }
                }
                if !matched {
                    subgroups.push(vec![(path, modified)]);
                }
            }

            for subgroup in subgroups {
                if subgroup.len() >= 2 {
                    let files = subgroup.into_iter().map(|(path, modified)| {
                        let name = path.file_name()
                            .map(|n| n.to_string_lossy().into_owned())
                            .unwrap_or_default();
                        DuplicateFile {
                            path: path.to_string_lossy().into_owned(),
                            name,
                            size,
                            modified: modified as u64,
                        }
                    }).collect();

                    duplicate_groups.push(DuplicateGroup {
                        size,
                        files,
                    });
                }
            }
        }
    }

    // Sort groups by wasted space (size * (num_files - 1)) descending
    duplicate_groups.sort_by(|a, b| {
        let wasted_a = a.size * (a.files.len() as u64 - 1);
        let wasted_b = b.size * (b.files.len() as u64 - 1);
        wasted_b.cmp(&wasted_a)
    });

    Ok(duplicate_groups)
}

#[tauri::command]
pub async fn get_duplicate_files(
    scan_state: tauri::State<'_, ScanResultState>,
    path: Option<String>,
) -> Result<Vec<DuplicateGroup>, String> {
    let guard = scan_state.tree.lock().unwrap();
    let root_path_str = scan_state.root_path.lock().unwrap().clone();
    get_duplicate_files_internal(&*guard, &root_path_str, path)
}


#[tauri::command]
pub fn get_trash_size() -> Result<u64, String> {
    let home = get_real_home_dir()
        .or_else(|| dirs::home_dir().map(|p| p.to_string_lossy().into_owned()));
    if let Some(home_path) = home {
        let trash_path = PathBuf::from(home_path).join(".Trash");
        if trash_path.exists() {
            let mut total_size = 0;
            
            // We want to return an error if we cannot read the Trash directory at all,
            // so the OS prompts the user and we don't silently show "0 B".
            let entries = std::fs::read_dir(&trash_path)
                .map_err(|e| format!("Failed to read Trash directory: {}", e))?;

            for entry in entries.flatten() {
                let path = entry.path();
                if let Ok(metadata) = std::fs::symlink_metadata(&path) {
                    if metadata.is_dir() {
                        let mut sub_size = 0;
                        fn dir_size(dir: &Path, total: &mut u64) {
                            if let Ok(entries) = std::fs::read_dir(dir) {
                                for entry in entries.flatten() {
                                    let path = entry.path();
                                    if let Ok(metadata) = std::fs::symlink_metadata(&path) {
                                        if metadata.is_dir() {
                                            dir_size(&path, total);
                                        } else {
                                            *total += metadata.len();
                                        }
                                    }
                                }
                            }
                        }
                        dir_size(&path, &mut sub_size);
                        total_size += sub_size;
                    } else {
                        total_size += metadata.len();
                    }
                }
            }
            Ok(total_size)
        } else {
            Ok(0)
        }
    } else {
        Err("Could not resolve home directory".to_string())
    }
}

#[tauri::command]
pub fn empty_trash() -> Result<(), String> {
    let home = get_real_home_dir()
        .or_else(|| dirs::home_dir().map(|p| p.to_string_lossy().into_owned()));
    if let Some(home_path) = home {
        let trash_path = PathBuf::from(home_path).join(".Trash");
        if trash_path.exists() {
            if let Ok(entries) = std::fs::read_dir(&trash_path) {
                for entry in entries.flatten() {
                    let path = entry.path();
                    if path.is_dir() {
                        let _ = std::fs::remove_dir_all(&path);
                    } else {
                        let _ = std::fs::remove_file(&path);
                    }
                }
            }
        }
        Ok(())
    } else {
        Err("Could not resolve home directory".to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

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
    fn test_get_trash_size() {
        let home = get_real_home_dir()
            .or_else(|| dirs::home_dir().map(|p| p.to_string_lossy().into_owned()));
        println!("RESOLVED HOME DIR: {:?}", home);
        if let Some(ref h) = home {
            let trash_path = PathBuf::from(h).join(".Trash");
            println!("TRASH PATH: {:?}", trash_path);
            println!("TRASH PATH EXISTS: {:?}", trash_path.exists());
            println!("TRASH PATH READ_DIR OK: {:?}", std::fs::read_dir(&trash_path).is_ok());
            if let Ok(entries) = std::fs::read_dir(&trash_path) {
                for entry in entries.flatten() {
                    println!("TRASH ENTRY: {:?}", entry.path());
                }
            }
        }
        let res = get_trash_size();
        println!("TRASH SIZE RESULT: {:?}", res);
        if let Some(ref h) = home {
            let trash_path = PathBuf::from(h).join(".Trash");
            if std::fs::read_dir(&trash_path).is_err() {
                assert!(res.is_err());
                return;
            }
        }
        assert!(res.is_ok());
    }

    #[test]
    fn test_duplicate_trash_flow() {
        use std::fs::{self, File};
        use std::io::Write;

        let temp_dir = std::env::temp_dir().join("spectra_space_test_dup");
        if temp_dir.exists() {
            let _ = fs::remove_dir_all(&temp_dir);
        }
        fs::create_dir_all(&temp_dir).unwrap();

        // Create two identical files (each > 1MB)
        let file1_path = temp_dir.join("dup1.bin");
        let file2_path = temp_dir.join("dup2.bin");

        let mut data = vec![0u8; 1024 * 1024 + 10]; // 1.00001 MB
        data[0] = 42;
        data[100] = 99;

        let mut f1 = File::create(&file1_path).unwrap();
        f1.write_all(&data).unwrap();
        drop(f1);

        let mut f2 = File::create(&file2_path).unwrap();
        f2.write_all(&data).unwrap();
        drop(f2);

        // 1. Find duplicates
        let tree = None;
        let root_path_str = "";
        let res = get_duplicate_files_internal(&tree, root_path_str, Some(temp_dir.to_string_lossy().to_string()));
        
        assert!(res.is_ok());
        let groups = res.unwrap();
        assert_eq!(groups.len(), 1);
        assert_eq!(groups[0].files.len(), 2);
        
        let path_to_trash = groups[0].files[1].path.clone();
        let path_to_keep = groups[0].files[0].path.clone();

        assert_eq!(path_to_trash, file2_path.to_string_lossy().to_string());
        assert_eq!(path_to_keep, file1_path.to_string_lossy().to_string());

        // Ensure both files exist initially
        assert!(PathBuf::from(&path_to_trash).exists());
        assert!(PathBuf::from(&path_to_keep).exists());

        // 2. Trash one of the duplicate files
        let mut mock_tree = None;
        let trash_res = trash_items_internal(vec![path_to_trash.clone()], &mut mock_tree, "");
        assert!(trash_res.is_ok(), "trash_items_internal returned error: {:?}", trash_res);

        // 3. Verify that the file was deleted/moved to trash
        assert!(!PathBuf::from(&path_to_trash).exists(), "File was not removed: {:?}", path_to_trash);
        assert!(PathBuf::from(&path_to_keep).exists(), "Keep file was mistakenly removed: {:?}", path_to_keep);

        // Clean up
        let _ = fs::remove_dir_all(&temp_dir);
    }
}
