//! Commands the interface calls to scan, inspect and delete files.

pub mod core;
pub mod node;

use compact_str::CompactString;
use rayon::prelude::*;
use std::collections::{HashMap, HashSet};
use std::ffi::{c_char, CStr, CString};
use std::fs;
use std::os::unix::fs::MetadataExt;
use std::path::{Path, PathBuf};
use std::sync::atomic::Ordering;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};

pub use self::core::CANCEL;
use self::core::{
    build_directory, convert_children, find_node_by_components, get_relative_components,
    placeholder, remove_by_components, scan_path, scannable_entries, timestamps, to_file_node,
    ScanContext,
};
use self::node::{DiskSpace, FileNode, FileType, InMemoryNode, ScanResponse};

/// The last completed scan. Kept here so that folders can be sent to the interface on demand.
pub struct ScanResultState {
    pub tree: Mutex<Option<InMemoryNode>>,
    pub root_path: Mutex<String>,
}

impl Default for ScanResultState {
    fn default() -> Self {
        Self::new()
    }
}

impl ScanResultState {
    pub fn new() -> Self {
        Self {
            tree: Mutex::new(None),
            root_path: Mutex::new(String::new()),
        }
    }
}

/// Returns a scanned folder's children.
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

/// Shows the folder picker. Returns `None` if it is cancelled.
#[tauri::command]
pub async fn select_directory(default_path: Option<String>) -> Option<String> {
    let mut dialog = rfd::FileDialog::new().set_title("Select Folder to Scan");

    if let Some(ref path_str) = default_path {
        if !path_str.is_empty() {
            dialog = dialog.set_directory(PathBuf::from(path_str));
        }
    }

    let folder = dialog.pick_folder();
    folder.map(|p| p.to_string_lossy().into_owned())
}

/// Stops the scan in progress.
#[tauri::command]
pub async fn cancel_scan() {
    CANCEL.store(true, Ordering::Relaxed);
}

/// Frees the last scan.
#[tauri::command]
pub async fn clear_scan_state(scan_state: tauri::State<'_, ScanResultState>) -> Result<(), String> {
    let mut guard = scan_state.tree.lock().unwrap();
    *guard = None;
    let mut rpath_guard = scan_state.root_path.lock().unwrap();
    rpath_guard.clear();
    Ok(())
}

/// Moves items to the Trash, then removes them from the scanned tree.
pub fn trash_items_internal(
    paths: Vec<String>,
    tree: &mut Option<InMemoryNode>,
    root_path_str: &str,
) -> Result<(), String> {
    let existing: Vec<PathBuf> = paths
        .iter()
        .map(PathBuf::from)
        .filter(|p| p.symlink_metadata().is_ok())
        .collect();
    if !existing.is_empty() {
        trash::delete_all(&existing).map_err(|e| format!("Failed to move to Trash: {}", e))?;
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

/// Moves items to the Trash.
#[tauri::command]
pub async fn trash_items(
    paths: Vec<String>,
    scan_state: tauri::State<'_, ScanResultState>,
) -> Result<(), String> {
    let mut guard = scan_state.tree.lock().unwrap();
    let root_path_str = scan_state.root_path.lock().unwrap().clone();
    trash_items_internal(paths, &mut guard, &root_path_str)
}

/// Scans a folder, emitting `scan-progress` events as it goes.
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

    let entries =
        fs::read_dir(&root_path).map_err(|e| format!("Failed to read root directory: {}", e))?;
    let top_level = scannable_entries(entries);

    let _ = app_handle.emit("scan-started", ());
    let ctx = ScanContext::new(app_handle, top_level.len());

    // Mark the root itself as visited to avoid loops
    let root_meta = fs::symlink_metadata(&root_path).ok();
    if let Some(ref meta) = root_meta {
        ctx.visited_dirs.insert((meta.dev(), meta.ino()));
    }

    let mut children: Vec<InMemoryNode> = top_level
        .into_par_iter()
        .filter_map(|(p, meta)| {
            let node = scan_path(&p, Some(meta), 1, &ctx);
            ctx.top_level_done.fetch_add(1, Ordering::Relaxed);
            node
        })
        .collect();

    if CANCEL.load(Ordering::Relaxed) {
        return Ok(ScanResponse {
            tree: None,
            blocked_time_ms: 0,
        });
    }

    // A whole-disk scan can't see other APFS volumes, snapshots or protected folders,
    // so show the difference from the disk's used space as one entry
    if path == "/" {
        if let Ok(disk) = get_disk_space("/".to_string()).await {
            let used = disk.total.saturating_sub(disk.available);
            let scanned: u64 = children.iter().map(|c| c.size).sum();
            if used > scanned {
                children.push(placeholder(
                    "[System Overhead]",
                    used - scanned,
                    FileType::System,
                ));
            }
        }
    }

    ctx.emit_progress("Scan complete".to_string());

    let root_name = root_path
        .file_name()
        .unwrap_or(root_path.as_os_str())
        .to_string_lossy();
    let times = fs::metadata(&root_path).map_or((0, 0), |meta| timestamps(&meta));
    let full_tree = build_directory(CompactString::new(root_name), children, times);

    let pruned_tree = to_file_node(&full_tree, &path);

    // Store in state
    *scan_state.tree.lock().unwrap() = Some(full_tree);
    *scan_state.root_path.lock().unwrap() = path;

    Ok(ScanResponse {
        tree: Some(pruned_tree),
        blocked_time_ms: ctx.blocked_time_ms(),
    })
}

extern "C" {
    fn get_macos_disk_space(path: *const c_char, total: *mut u64, available: *mut u64) -> bool;
    fn get_macos_extension_kind(ext: *const c_char) -> *mut c_char;
}

/// Capacity and free space of the volume holding a path.
#[tauri::command]
pub async fn get_disk_space(path: String) -> Result<DiskSpace, String> {
    let c_path = CString::new(path).map_err(|e| e.to_string())?;
    let (mut total, mut available) = (0u64, 0u64);
    // SAFETY: c_path is a valid C string and both out-pointers outlive the call.
    let ok = unsafe { get_macos_disk_space(c_path.as_ptr(), &mut total, &mut available) };

    // Some volumes (network shares, for example) don't report "important usage" capacity.
    if !ok || total == 0 || available == 0 {
        // SAFETY: statvfs is plain old data and c_path is a valid C string.
        let mut stats: libc::statvfs = unsafe { std::mem::zeroed() };
        if unsafe { libc::statvfs(c_path.as_ptr(), &mut stats) } != 0 {
            return Err("Failed to query disk space via statvfs".to_string());
        }
        total = stats.f_blocks as u64 * stats.f_frsize as u64;
        available = stats.f_bavail as u64 * stats.f_frsize as u64;
    }
    Ok(DiskSpace { total, available })
}

/// Opens a file or folder with its default app.
#[tauri::command]
pub async fn open_item(path: String) -> Result<(), String> {
    let path_buf = PathBuf::from(&path);
    if !path_buf.exists() {
        return Err("Path does not exist".to_string());
    }
    open::that(&path_buf).map_err(|e| format!("Failed to open item: {}", e))
}

/// Opens a web page in the default browser.
#[tauri::command]
pub fn open_url(url: String) -> Result<(), String> {
    if !url.starts_with("https://") {
        return Err("Only https URLs can be opened".to_string());
    }
    open::that(url).map_err(|e| e.to_string())
}

/// Reveals items in Finder.
#[tauri::command]
pub async fn quicklook_item(paths: Vec<String>) -> Result<(), String> {
    std::process::Command::new("open")
        .arg("-R")
        .args(paths)
        .spawn()
        .map_err(|e| format!("Failed to reveal item in Finder: {}", e))?;
    Ok(())
}

/// Shows a Quick Look preview.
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

/// The user's home folder.
#[tauri::command]
pub fn get_home_dir() -> Result<String, String> {
    std::env::home_dir()
        .map(|p| p.to_string_lossy().into_owned())
        .ok_or_else(|| "Could not resolve home directory".to_string())
}

/// Finder's description of a file extension, such as "PNG image".
#[tauri::command]
pub fn get_extension_kind(ext: String) -> String {
    if let Ok(c_ext) = CString::new(ext) {
        // SAFETY: the returned pointer is either null or a malloc'd C string we own.
        unsafe {
            let ptr = get_macos_extension_kind(c_ext.as_ptr());
            if !ptr.is_null() {
                let kind = CStr::from_ptr(ptr).to_string_lossy().into_owned();
                libc::free(ptr.cast());
                return kind;
            }
        }
    }
    "Document".to_string()
}

/// Files smaller than this are ignored when looking for duplicates.
const MIN_DUPLICATE_SIZE: u64 = 1024 * 1024;

/// A file that might have duplicates. `id` is its (device, inode) pair.
struct Candidate {
    path: PathBuf,
    size: u64,
    modified: u32,
    id: (u64, u64),
}

/// Compares two files byte for byte.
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

/// One copy of a duplicated file.
#[derive(serde::Serialize, Clone)]
pub struct DuplicateFile {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub modified: u64,
}

/// Files with identical contents.
#[derive(serde::Serialize, Clone)]
pub struct DuplicateGroup {
    pub size: u64,
    pub files: Vec<DuplicateFile>,
}

/// Lists the files under `dir` that are large enough to consider, skipping hidden files and
/// folders that belong to the system or to developer tools.
fn collect_candidates(dir: &Path, is_root: bool) -> Vec<Candidate> {
    if !is_root {
        if let Some(name) = dir.file_name().and_then(|n| n.to_str()) {
            let is_excluded = name.starts_with('.')
                || name == "node_modules"
                || name == "target"
                || name == "Library";
            if is_excluded || self::core::is_virtual_dir(dir) {
                return Vec::new();
            }
        }
    }

    let Ok(entries) = fs::read_dir(dir) else {
        return Vec::new();
    };

    scannable_entries(entries)
        .into_par_iter()
        .flat_map(|(path, meta)| {
            if meta.is_dir() {
                return collect_candidates(&path, false);
            }
            let hidden = path
                .file_name()
                .is_some_and(|n| n.to_string_lossy().starts_with('.'));
            if !meta.is_file() || meta.len() < MIN_DUPLICATE_SIZE || hidden {
                return Vec::new();
            }
            vec![Candidate {
                size: meta.len(),
                modified: timestamps(&meta).1,
                id: (meta.dev(), meta.ino()),
                path,
            }]
        })
        .collect()
}

/// Hashes the start of a file, to rule out most differing files cheaply.
fn first_block_hash(path: &Path) -> std::io::Result<u64> {
    use std::hash::Hasher;
    use std::io::Read;

    let mut buf = [0; 4096];
    let n = fs::File::open(path)?.read(&mut buf)?;

    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    hasher.write(&buf[..n]);
    Ok(hasher.finish())
}

/// Finds identical files under `path`: grouped by size, then by a hash of the first block,
/// then confirmed byte for byte. Groups that waste the most space come first.
pub fn find_duplicates(path: &Path) -> Vec<DuplicateGroup> {
    let mut candidates = collect_candidates(path, true);
    // Hard links share their storage, so deleting one would free nothing
    let mut seen = HashSet::new();
    candidates.retain(|c| seen.insert(c.id));

    let mut by_size: HashMap<u64, Vec<Candidate>> = HashMap::new();
    for candidate in candidates {
        by_size.entry(candidate.size).or_default().push(candidate);
    }

    let mut groups = Vec::new();
    for (size, same_size) in by_size.into_iter().filter(|(_, c)| c.len() > 1) {
        let mut by_hash: HashMap<u64, Vec<Candidate>> = HashMap::new();
        for candidate in same_size {
            if let Ok(hash) = first_block_hash(&candidate.path) {
                by_hash.entry(hash).or_default().push(candidate);
            }
        }

        for same_hash in by_hash.into_values().filter(|c| c.len() > 1) {
            let mut identical: Vec<Vec<Candidate>> = Vec::new();
            for candidate in same_hash {
                let group = identical
                    .iter_mut()
                    .find(|g| files_are_identical(&candidate.path, &g[0].path).unwrap_or(false));
                match group {
                    Some(group) => group.push(candidate),
                    None => identical.push(vec![candidate]),
                }
            }
            groups.extend(
                identical
                    .into_iter()
                    .filter(|g| g.len() > 1)
                    .map(|g| DuplicateGroup {
                        size,
                        files: g.into_iter().map(DuplicateFile::from).collect(),
                    }),
            );
        }
    }

    groups.sort_by_key(|g| std::cmp::Reverse(g.size * (g.files.len() as u64 - 1)));
    groups
}

impl From<Candidate> for DuplicateFile {
    fn from(candidate: Candidate) -> Self {
        Self {
            name: candidate
                .path
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_default(),
            path: candidate.path.to_string_lossy().into_owned(),
            size: candidate.size,
            modified: candidate.modified as u64,
        }
    }
}

/// Finds identical files in a folder.
#[tauri::command]
pub async fn get_duplicate_files(path: String) -> Vec<DuplicateGroup> {
    find_duplicates(Path::new(&path))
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
        let groups = find_duplicates(&temp_dir);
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
        assert!(
            trash_res.is_ok(),
            "trash_items_internal returned error: {:?}",
            trash_res
        );

        // 3. Verify that the file was deleted/moved to trash
        assert!(
            !PathBuf::from(&path_to_trash).exists(),
            "File was not removed: {:?}",
            path_to_trash
        );
        assert!(
            PathBuf::from(&path_to_keep).exists(),
            "Keep file was mistakenly removed: {:?}",
            path_to_keep
        );

        // Clean up
        let _ = fs::remove_dir_all(&temp_dir);
    }

    /// A temporary folder that is removed when the test ends.
    struct TempDir(PathBuf);

    impl TempDir {
        fn new(name: &str) -> Self {
            let id = std::process::id();
            let dir = std::env::temp_dir().join(format!("spectra_{name}_{id}"));
            fs::create_dir_all(&dir).unwrap();
            Self(dir)
        }

        /// Writes a file large enough to be considered, starting with `start` and ending with `end`.
        fn write(&self, name: &str, start: u8, end: u8) -> PathBuf {
            let mut data = vec![0u8; MIN_DUPLICATE_SIZE as usize];
            data[0] = start;
            *data.last_mut().unwrap() = end;
            let path = self.0.join(name);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(&path, data).unwrap();
            path
        }
    }

    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    #[test]
    fn files_differing_only_at_the_end_are_not_duplicates() {
        let dir = TempDir::new("differ");
        dir.write("a", 1, 1);
        dir.write("b", 1, 2);
        dir.write("c", 2, 1);
        assert!(find_duplicates(&dir.0).is_empty());
    }

    #[test]
    fn hard_links_are_not_duplicates() {
        let dir = TempDir::new("hardlink");
        let file = dir.write("a", 1, 1);
        fs::hard_link(&file, dir.0.join("b")).unwrap();
        assert!(find_duplicates(&dir.0).is_empty());
    }

    #[test]
    fn symbolic_links_are_not_duplicates() {
        let dir = TempDir::new("symlink");
        let file = dir.write("a", 1, 1);
        std::os::unix::fs::symlink(&file, dir.0.join("b")).unwrap();
        assert!(find_duplicates(&dir.0).is_empty());
    }

    #[test]
    fn small_hidden_and_tool_files_are_ignored() {
        let dir = TempDir::new("ignored");
        for name in [
            ".hidden",
            "node_modules/a",
            "target/a",
            "Library/a",
            ".git/a",
        ] {
            dir.write(name, 1, 1);
        }
        for name in ["small1", "small2"] {
            fs::write(dir.0.join(name), "same").unwrap();
        }
        assert!(find_duplicates(&dir.0).is_empty());
    }

    #[test]
    fn the_most_wasteful_group_comes_first() {
        let dir = TempDir::new("order");
        for name in ["a1", "a2"] {
            dir.write(name, 1, 1);
        }
        for name in ["b1", "sub/b2", "sub/b3"] {
            dir.write(name, 2, 2);
        }
        let groups = find_duplicates(&dir.0);
        let counts: Vec<usize> = groups.iter().map(|g| g.files.len()).collect();
        assert_eq!(counts, [3, 2]);
        assert!(groups[0]
            .files
            .iter()
            .all(|f| f.modified > 0 && f.size == MIN_DUPLICATE_SIZE));
    }

    #[test]
    fn a_missing_folder_has_no_duplicates() {
        assert!(find_duplicates(Path::new("/nonexistent/folder")).is_empty());
    }

    #[test]
    fn trashing_a_missing_file_still_updates_the_tree() {
        let file = placeholder("gone.txt", 10, FileType::Document);
        let root = build_directory(CompactString::new("root"), vec![file], (0, 0));
        let mut tree = Some(root);
        trash_items_internal(vec!["/root-x/gone.txt".into()], &mut tree, "/root-x").unwrap();
        let root = tree.unwrap();
        assert_eq!(root.size, 0);
        assert!(root.dir_data.unwrap().children.is_empty());
    }

    #[test]
    fn only_https_urls_are_opened() {
        for url in [
            "http://example.com",
            "file:///etc/passwd",
            "javascript:alert(1)",
        ] {
            assert!(open_url(url.to_string()).is_err());
        }
    }

    #[test]
    fn opening_a_missing_path_fails() {
        let result = tauri::async_runtime::block_on(open_item("/nonexistent/file".into()));
        assert_eq!(result.unwrap_err(), "Path does not exist");
    }

    #[test]
    fn disk_space_of_an_invalid_path_is_an_error() {
        let result = tauri::async_runtime::block_on(get_disk_space("bad\0path".into()));
        assert!(result.is_err());
    }

    #[test]
    fn extension_kinds_come_from_finder() {
        assert!(!get_extension_kind("png".into()).is_empty());
        assert_eq!(get_extension_kind("bad\0ext".into()), "Document");
    }

    #[test]
    fn home_directory_exists() {
        assert!(Path::new(&get_home_dir().unwrap()).is_dir());
    }
}
