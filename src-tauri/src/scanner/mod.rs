pub mod node;
pub mod core;

use std::path::PathBuf;
use std::fs;
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex};
use std::sync::atomic::AtomicU64;
use std::collections::{HashMap, HashSet};
use tauri::{AppHandle, Emitter, Manager};

use self::node::{FileNode, ScanResponse, DiskSpace, ScanProgress};
pub use self::core::CANCEL;
use self::core::{scan_path, prune_tree_for_frontend, find_node_by_path, remove_path_and_recalculate, calculate_blocked_time};

pub struct ScanResultState {
    pub tree: Mutex<Option<FileNode>>,
}

impl ScanResultState {
    pub fn new() -> Self {
        Self {
            tree: Mutex::new(None),
        }
    }
}

#[tauri::command]
pub async fn get_directory_children(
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
pub async fn select_directory() -> Option<String> {
    let folder = rfd::FileDialog::new()
        .set_title("Select Folder to Scan")
        .pick_folder();
    
    folder.map(|p| p.to_string_lossy().into_owned())
}

#[tauri::command]
pub async fn cancel_scan() {
    CANCEL.store(true, Ordering::Relaxed);
}

#[tauri::command]
pub async fn trash_items(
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
pub async fn start_scan(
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

#[tauri::command]
pub async fn open_item(path: String) -> Result<(), String> {
    let path_buf = PathBuf::from(&path);
    if !path_buf.exists() {
        return Err("Path does not exist".to_string());
    }
    open::that(&path_buf).map_err(|e| format!("Failed to open item: {}", e))
}

#[tauri::command]
pub async fn quicklook_item(path: String, app: AppHandle) {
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
pub fn quicklook_preview(path: String) -> Result<(), String> {
    use std::process::Command;
    Command::new("qlmanage")
        .arg("-p")
        .arg(path)
        .spawn()
        .map_err(|e| format!("Failed to trigger QuickLook: {}", e))?;
    Ok(())
}

#[tauri::command]
pub fn get_home_dir() -> Result<String, String> {
    dirs::home_dir()
        .map(|p| p.to_string_lossy().into_owned())
        .ok_or_else(|| "Failed to resolve home directory".to_string())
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
}
