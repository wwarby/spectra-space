use std::path::{Path, PathBuf};
use std::fs;
use std::sync::atomic::{AtomicBool, Ordering, AtomicU64};
use std::sync::{Arc, Mutex};
use std::collections::{HashSet, HashMap};
use std::os::unix::fs::MetadataExt;
use tauri::Emitter;
use rayon::prelude::*;

use super::node::{FileNode, ScanProgress};

pub static CANCEL: AtomicBool = AtomicBool::new(false);

pub fn calculate_blocked_time(intervals: &mut [(u64, u64)]) -> u64 {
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

pub fn classify_file(path: &Path) -> &'static str {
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
pub fn scan_path<R: tauri::Runtime>(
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

pub fn prune_tree_for_frontend(node: &FileNode) -> FileNode {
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

pub fn find_node_by_path<'a>(node: &'a FileNode, target_path: &str) -> Option<&'a FileNode> {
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

pub fn remove_path_and_recalculate(node: &mut FileNode, target_path: &str) -> bool {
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
    fn test_calculate_blocked_time() {
        // Disjoint intervals
        let mut disjoint = vec![(0, 10), (15, 25)];
        assert_eq!(calculate_blocked_time(&mut disjoint), 20);

        // Overlapping intervals
        let mut overlapping = vec![(0, 10), (5, 15), (20, 25)];
        assert_eq!(calculate_blocked_time(&mut overlapping), 20);

        // Nested intervals
        let mut nested = vec![(0, 20), (5, 15)];
        assert_eq!(calculate_blocked_time(&mut nested), 20);

        // Empty intervals
        let mut empty = vec![];
        assert_eq!(calculate_blocked_time(&mut empty), 0);
    }

    #[test]
    fn test_find_node_by_path() {
        let leaf = FileNode {
            name: "leaf.txt".to_string(),
            path: "/root/dir/leaf.txt".to_string(),
            is_dir: false,
            size: 100,
            children: None,
            file_type: "Document",
            created: None,
            modified: None,
            type_sizes: None,
            dir_count: None,
            file_count: None,
        };

        let dir = FileNode {
            name: "dir".to_string(),
            path: "/root/dir".to_string(),
            is_dir: true,
            size: 100,
            children: Some(vec![leaf]),
            file_type: "Folder",
            created: None,
            modified: None,
            type_sizes: Some(HashMap::new()),
            dir_count: Some(0),
            file_count: Some(1),
        };

        let root = FileNode {
            name: "root".to_string(),
            path: "/root".to_string(),
            is_dir: true,
            size: 100,
            children: Some(vec![dir]),
            file_type: "Folder",
            created: None,
            modified: None,
            type_sizes: Some(HashMap::new()),
            dir_count: Some(1),
            file_count: Some(1),
        };

        let found = find_node_by_path(&root, "/root/dir");
        assert!(found.is_some());
        assert_eq!(found.unwrap().name, "dir");

        let not_found = find_node_by_path(&root, "/root/non_existent");
        assert!(not_found.is_none());
    }

    #[test]
    fn test_remove_path_and_recalculate() {
        let child1 = FileNode {
            name: "child1.txt".to_string(),
            path: "/root/child1.txt".to_string(),
            is_dir: false,
            size: 50,
            children: None,
            file_type: "Document",
            created: None,
            modified: None,
            type_sizes: None,
            dir_count: None,
            file_count: None,
        };

        let child2 = FileNode {
            name: "child2.txt".to_string(),
            path: "/root/child2.txt".to_string(),
            is_dir: false,
            size: 30,
            children: None,
            file_type: "Document",
            created: None,
            modified: None,
            type_sizes: None,
            dir_count: None,
            file_count: None,
        };

        let mut root = FileNode {
            name: "root".to_string(),
            path: "/root".to_string(),
            is_dir: true,
            size: 80,
            children: Some(vec![child1, child2]),
            file_type: "Folder",
            created: None,
            modified: None,
            type_sizes: Some([("Document".to_string(), 80)].iter().cloned().collect()),
            dir_count: Some(0),
            file_count: Some(2),
        };

        let removed = remove_path_and_recalculate(&mut root, "/root/child1.txt");
        assert!(removed);
        assert_eq!(root.size, 30);
        assert_eq!(root.file_count.unwrap(), 1);
        assert_eq!(root.children.as_ref().unwrap().len(), 1);
        assert_eq!(root.type_sizes.as_ref().unwrap().get("Document").unwrap(), &30);
    }

    #[test]
    fn test_scan_path() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        // Create a temporary directory structure for testing
        let temp_dir = std::env::temp_dir().join("spectra_space_test_dir_refactor");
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
        let scan_start = std::time::Instant::now();
        let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

        let result = scan_path(
            &temp_dir,
            None,
            0,
            &progress_bytes,
            &progress_files,
            handle,
            &last_emit,
            1,
            &top_level_done,
            &visited_dirs,
            scan_start,
            &blocked_intervals,
        );

        assert!(result.is_some());
        let root_node = result.unwrap();
        assert_eq!(root_node.name, "spectra_space_test_dir_refactor");
        assert!(root_node.is_dir);
        assert_eq!(root_node.size, 19 + 12);
        assert_eq!(root_node.children.as_ref().unwrap().len(), 2);
        
        // Clean up
        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_prune_tree_for_frontend() {
        let child = FileNode {
            name: "child.txt".to_string(),
            path: "/root/dir/child.txt".to_string(),
            is_dir: false,
            size: 10,
            children: None,
            file_type: "Other",
            created: None,
            modified: None,
            type_sizes: None,
            dir_count: None,
            file_count: None,
        };
        let dir = FileNode {
            name: "dir".to_string(),
            path: "/root/dir".to_string(),
            is_dir: true,
            size: 10,
            children: Some(vec![child]),
            file_type: "Folder",
            created: None,
            modified: None,
            type_sizes: Some(HashMap::new()),
            dir_count: Some(0),
            file_count: Some(1),
        };
        let pruned = prune_tree_for_frontend(&dir);
        assert_eq!(pruned.name, "dir");
        assert!(pruned.children.is_some());
        let pruned_children = pruned.children.unwrap();
        assert_eq!(pruned_children.len(), 1);
        assert_eq!(pruned_children[0].name, "child.txt");
        assert!(pruned_children[0].children.is_none());
    }

    #[test]
    fn test_scan_path_virtual_dir_skipping() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_virtual_skipping");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();
        
        let volumes_dir = temp_dir.join("Volumes");
        std::fs::create_dir(&volumes_dir).unwrap();
        let dummy_file = volumes_dir.join("dummy.txt");
        std::fs::write(&dummy_file, "some data").unwrap();

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(Mutex::new(HashSet::new()));
        let scan_start = std::time::Instant::now();
        let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

        // Scan the parent, volumes_dir will be at depth 1 (depth > 0)
        let result = scan_path(
            &temp_dir,
            None,
            0,
            &progress_bytes,
            &progress_files,
            handle,
            &last_emit,
            1,
            &top_level_done,
            &visited_dirs,
            scan_start,
            &blocked_intervals,
        );

        assert!(result.is_some());
        let root = result.unwrap();
        let children = root.children.as_ref().unwrap();
        let volumes_node = children.iter().find(|c| c.name == "Volumes").unwrap();
        assert_eq!(volumes_node.size, 0);
        assert_eq!(volumes_node.children.as_ref().unwrap().len(), 0);
        
        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_scan_path_loop_detection() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_loop_detection");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(Mutex::new(HashSet::new()));
        let scan_start = std::time::Instant::now();
        let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

        // Add the path to visited_dirs manually
        let metadata = std::fs::symlink_metadata(&temp_dir).unwrap();
        visited_dirs.lock().unwrap().insert((metadata.dev(), metadata.ino()));

        let result = scan_path(
            &temp_dir,
            Some(metadata),
            1, // depth
            &progress_bytes,
            &progress_files,
            handle,
            &last_emit,
            1,
            &top_level_done,
            &visited_dirs,
            scan_start,
            &blocked_intervals,
        );

        assert!(result.is_some());
        let root = result.unwrap();
        assert_eq!(root.size, 0);
        assert_eq!(root.children.as_ref().unwrap().len(), 0);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_scan_path_child_counts() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_child_counts");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();

        let sub_dir = temp_dir.join("subdir");
        std::fs::create_dir(&sub_dir).unwrap();

        let file1 = temp_dir.join("file1.txt");
        std::fs::write(&file1, "1").unwrap();

        let file2 = sub_dir.join("file2.txt");
        std::fs::write(&file2, "12").unwrap();

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(Mutex::new(HashSet::new()));
        let scan_start = std::time::Instant::now();
        let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

        let result = scan_path(
            &temp_dir,
            None,
            0,
            &progress_bytes,
            &progress_files,
            handle,
            &last_emit,
            1,
            &top_level_done,
            &visited_dirs,
            scan_start,
            &blocked_intervals,
        );

        assert!(result.is_some());
        let root = result.unwrap();
        // Should have 1 subdirectory recursively, and 2 files total
        assert_eq!(root.dir_count.unwrap(), 1);
        assert_eq!(root.file_count.unwrap(), 2);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_scan_path_truncation() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_truncation");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();

        // Create 505 files
        for i in 0..505 {
            let file_path = temp_dir.join(format!("file_{}.txt", i));
            std::fs::write(&file_path, "a").unwrap(); // 1 byte
        }

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(Mutex::new(HashSet::new()));
        let scan_start = std::time::Instant::now();
        let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

        let result = scan_path(
            &temp_dir,
            None,
            0,
            &progress_bytes,
            &progress_files,
            handle,
            &last_emit,
            1,
            &top_level_done,
            &visited_dirs,
            scan_start,
            &blocked_intervals,
        );

        assert!(result.is_some());
        let root = result.unwrap();
        let children = root.children.as_ref().unwrap();
        
        // Max children is 500, plus 1 "[Other]" item = 501 total children
        assert_eq!(children.len(), 501);
        
        // Verify the last child is indeed "[Other]"
        let other_item = children.last().unwrap();
        assert_eq!(other_item.name, "[Other]");
        assert_eq!(other_item.size, 5); // 505 - 500 kept = 5 bytes left

        let _ = std::fs::remove_dir_all(&temp_dir);
    }
}
