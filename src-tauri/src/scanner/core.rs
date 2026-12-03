use compact_str::CompactString;
use rayon::prelude::*;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::os::unix::fs::MetadataExt;
use std::path::Path;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use tauri::Emitter;

use super::node::{FileNode, FileType, FileTypeSizes, InMemoryNode, ScanProgress};

pub static CANCEL: AtomicBool = AtomicBool::new(false);

pub struct VisitedDirs {
    shards: [Mutex<HashSet<(u64, u64)>>; 16],
}

impl VisitedDirs {
    pub fn new() -> Self {
        Self {
            shards: std::array::from_fn(|_| Mutex::new(HashSet::new())),
        }
    }

    pub fn insert(&self, key: (u64, u64)) -> bool {
        let hash = key.0 ^ key.1;
        let shard_idx = (hash % 16) as usize;
        let mut shard = self.shards[shard_idx].lock().unwrap();
        shard.insert(key)
    }
}

pub fn convert_type_sizes(sizes: &FileTypeSizes) -> HashMap<String, u64> {
    let mut map = HashMap::new();
    if sizes.audio > 0 {
        map.insert("Audio".to_string(), sizes.audio);
    }
    if sizes.video > 0 {
        map.insert("Video".to_string(), sizes.video);
    }
    if sizes.image > 0 {
        map.insert("Image".to_string(), sizes.image);
    }
    if sizes.document > 0 {
        map.insert("Document".to_string(), sizes.document);
    }
    if sizes.archive > 0 {
        map.insert("Archive".to_string(), sizes.archive);
    }
    if sizes.code > 0 {
        map.insert("Code".to_string(), sizes.code);
    }
    if sizes.system > 0 {
        map.insert("System".to_string(), sizes.system);
    }
    if sizes.other > 0 {
        map.insert("Other".to_string(), sizes.other);
    }
    map
}

pub fn to_file_node(node: &InMemoryNode, absolute_path: &str) -> FileNode {
    let children = node.dir_data.as_ref().map(|data| {
        data.children
            .iter()
            .map(|child| {
                let child_path = if absolute_path.ends_with('/') {
                    format!("{}{}", absolute_path, child.name)
                } else {
                    format!("{}/{}", absolute_path, child.name)
                };
                FileNode {
                    name: child.name.to_string(),
                    path: child_path,
                    is_dir: child.is_dir,
                    size: child.size,
                    children: None,
                    file_type: child.file_type.as_str(),
                    created: if child.created > 0 {
                        Some(child.created as u64 * 1000)
                    } else {
                        None
                    },
                    modified: if child.modified > 0 {
                        Some(child.modified as u64 * 1000)
                    } else {
                        None
                    },
                    type_sizes: child
                        .dir_data
                        .as_ref()
                        .map(|d| convert_type_sizes(&d.type_sizes)),
                    dir_count: child.dir_data.as_ref().map(|d| d.dir_count as u64),
                    file_count: child.dir_data.as_ref().map(|d| d.file_count as u64),
                }
            })
            .collect()
    });

    FileNode {
        name: node.name.to_string(),
        path: absolute_path.to_string(),
        is_dir: node.is_dir,
        size: node.size,
        children,
        file_type: node.file_type.as_str(),
        created: if node.created > 0 {
            Some(node.created as u64 * 1000)
        } else {
            None
        },
        modified: if node.modified > 0 {
            Some(node.modified as u64 * 1000)
        } else {
            None
        },
        type_sizes: node
            .dir_data
            .as_ref()
            .map(|d| convert_type_sizes(&d.type_sizes)),
        dir_count: node.dir_data.as_ref().map(|d| d.dir_count as u64),
        file_count: node.dir_data.as_ref().map(|d| d.file_count as u64),
    }
}

pub fn convert_children(node: &InMemoryNode, parent_path: &str) -> Vec<FileNode> {
    if let Some(ref data) = node.dir_data {
        data.children
            .iter()
            .map(|child| {
                let child_path = if parent_path.ends_with('/') {
                    format!("{}{}", parent_path, child.name)
                } else {
                    format!("{}/{}", parent_path, child.name)
                };
                FileNode {
                    name: child.name.to_string(),
                    path: child_path,
                    is_dir: child.is_dir,
                    size: child.size,
                    children: None,
                    file_type: child.file_type.as_str(),
                    created: if child.created > 0 {
                        Some(child.created as u64 * 1000)
                    } else {
                        None
                    },
                    modified: if child.modified > 0 {
                        Some(child.modified as u64 * 1000)
                    } else {
                        None
                    },
                    type_sizes: child
                        .dir_data
                        .as_ref()
                        .map(|d| convert_type_sizes(&d.type_sizes)),
                    dir_count: child.dir_data.as_ref().map(|d| d.dir_count as u64),
                    file_count: child.dir_data.as_ref().map(|d| d.file_count as u64),
                }
            })
            .collect()
    } else {
        Vec::new()
    }
}

pub fn calculate_blocked_time(intervals: &mut [(u64, u64)]) -> u64 {
    if intervals.is_empty() {
        return 0;
    }
    intervals.sort_by_key(|k| k.0);

    let mut total_blocked = 0;
    let mut current_start = intervals[0].0;
    let mut current_end = intervals[0].1;

    for &(start, end) in intervals.iter().skip(1) {
        if start <= current_end {
            if end > current_end {
                current_end = end;
            }
        } else {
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
        "mp3" | "wav" | "flac" | "m4a" | "aac" | "wma" | "ogg" | "mid" | "midi" | "aif"
        | "aiff" | "opus" => "Audio",

        "mp4" | "mkv" | "avi" | "mov" | "webm" | "m4v" | "flv" | "3gp" | "wmv" | "mpeg" | "mpg"
        | "ogv" => "Video",

        "png" | "jpg" | "jpeg" | "gif" | "webp" | "heic" | "heif" | "bmp" | "tiff" | "tif"
        | "svg" | "ico" | "psd" | "ai" | "raw" | "nef" | "cr2" | "eps" | "exr" | "hdr" | "tga"
        | "dds" | "sketch" | "fig" => "Image",

        "pdf" | "docx" | "doc" | "xlsx" | "xls" | "pptx" | "ppt" | "pages" | "numbers" | "key"
        | "txt" | "md" | "rtf" | "csv" | "epub" | "mobi" | "azw" | "odt" | "ods" | "odp"
        | "tex" | "log" | "rtfd" | "rst" | "asciidoc" | "adoc" | "pages-tef" | "numbers-tef"
        | "key-tef" => "Document",

        "zip" | "tar" | "gz" | "rar" | "7z" | "dmg" | "iso" | "pkg" | "tgz" | "bz2" | "xz"
        | "z" | "lz" | "lzma" | "cab" | "ar" | "wim" | "img" | "cdr" | "toast" | "vcd"
        | "sparseimage" | "sparsebundle" | "txz" | "tbz2" | "tar-gz" | "tar-bz2" | "tar-xz" => {
            "Archive"
        }

        "rs" | "js" | "ts" | "jsx" | "tsx" | "py" | "go" | "cpp" | "c" | "h" | "hpp" | "cc"
        | "html" | "css" | "java" | "swift" | "json" | "yaml" | "yml" | "xml" | "sh" | "rb"
        | "php" | "vue" | "svelte" | "less" | "sass" | "scss" | "wasm" | "cs" | "fs" | "kt"
        | "kts" | "scala" | "pl" | "pm" | "t" | "lua" | "r" | "ex" | "exs" | "erl" | "hrl"
        | "hs" | "clj" | "cljs" | "cljc" | "edn" | "groovy" | "gradle" | "properties" | "toml"
        | "sql" | "sqlite" | "dockerfile" | "makefile" | "mk" | "cmake" | "ps1" | "bat" | "cmd"
        | "bash" | "zsh" | "diff" | "patch" => "Code",

        "sys" | "dll" | "so" | "dylib" | "app" | "ini" | "plist" | "config" | "bin" | "exe"
        | "msi" | "deb" | "rpm" | "run" | "elf" | "dat" | "tmp" | "bak" | "lock" | "pid"
        | "sock" | "swap" | "swp" | "lnk" | "desktop" | "manifest" | "local" | "env" | "prefs"
        | "ttf" | "otf" | "woff" | "woff2" | "eot" | "fon" | "theme" | "masreceipt" => "System",

        _ => "Other",
    }
}

/// Device nodes, other mounted volumes and cloud mounts, which must not count towards a scan.
/// Matched by location so that an ordinary folder such as ~/dev is still scanned.
pub fn is_virtual_dir(path: &Path) -> bool {
    const VIRTUAL: [&str; 4] = ["/dev", "/Volumes", "/Network", "/System/Volumes"];
    VIRTUAL.iter().any(|v| path == Path::new(v)) || path.ends_with("Library/CloudStorage")
}

#[allow(clippy::too_many_arguments)]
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
    visited_dirs: &Arc<VisitedDirs>,
    scan_start: std::time::Instant,
    blocked_intervals: &Arc<Mutex<Vec<(u64, u64)>>>,
) -> Option<InMemoryNode> {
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
    let name_str = path
        .file_name()
        .map(|s| s.to_string_lossy())
        .unwrap_or_else(|| path.to_string_lossy());
    let name = CompactString::new(&name_str);

    if !is_dir {
        let size = metadata.len();
        let file_type = FileType::from_str(classify_file(path));

        progress_bytes.fetch_add(size, Ordering::Relaxed);
        let files = progress_files.fetch_add(1, Ordering::Relaxed);

        if files % 100 == 0 {
            let now = std::time::Instant::now();
            if let Ok(mut emit_lock) = last_emit.try_lock() {
                if now
                    .checked_duration_since(*emit_lock)
                    .map_or(false, |d| d.as_millis() > 1000)
                {
                    *emit_lock = now;
                    let _ = app_handle.emit(
                        "scan-progress",
                        ScanProgress {
                            current_path: path.to_string_lossy().into_owned(),
                            files_scanned: files,
                            bytes_scanned: progress_bytes.load(Ordering::Relaxed),
                            top_level_total,
                            top_level_done: top_level_done.load(Ordering::Relaxed) as usize,
                        },
                    );
                }
            }
        }

        let created = metadata
            .created()
            .ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| d.as_secs() as u32)
            .unwrap_or(0);

        let modified = metadata
            .modified()
            .ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| d.as_secs() as u32)
            .unwrap_or(0);

        return Some(InMemoryNode {
            name,
            is_dir: false,
            size,
            file_type,
            created,
            modified,
            dir_data: None,
        });
    }

    if depth > 0 {
        if is_virtual_dir(path) {
            return Some(InMemoryNode {
                name,
                is_dir: true,
                size: 0,
                file_type: FileType::Folder,
                created: 0,
                modified: 0,
                dir_data: Some(Box::new(super::node::DirectoryData {
                    children: Vec::new(),
                    type_sizes: FileTypeSizes::default(),
                    dir_count: 0,
                    file_count: 0,
                })),
            });
        }
    }

    let dev = metadata.dev();
    let ino = metadata.ino();
    if !visited_dirs.insert((dev, ino)) {
        return Some(InMemoryNode {
            name,
            is_dir: true,
            size: 0,
            file_type: FileType::Folder,
            created: 0,
            modified: 0,
            dir_data: Some(Box::new(super::node::DirectoryData {
                children: Vec::new(),
                type_sizes: FileTypeSizes::default(),
                dir_count: 0,
                file_count: 0,
            })),
        });
    }

    let read_start = std::time::Instant::now();
    let entries = match fs::read_dir(path) {
        Ok(read) => read,
        Err(_) => {
            return Some(InMemoryNode {
                name,
                is_dir: true,
                size: 0,
                file_type: FileType::Folder,
                created: 0,
                modified: 0,
                dir_data: Some(Box::new(super::node::DirectoryData {
                    children: Vec::new(),
                    type_sizes: FileTypeSizes::default(),
                    dir_count: 0,
                    file_count: 0,
                })),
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

    let children: Vec<InMemoryNode> = paths
        .into_par_iter()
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
                &blocked_intervals,
            )
        })
        .collect();

    let size: u64 = children.iter().map(|c| c.size).sum();

    let mut dir_count = 0;
    let mut file_count = 0;
    for child in &children {
        if child.is_dir {
            if let Some(ref d) = child.dir_data {
                dir_count += d.dir_count + 1;
                file_count += d.file_count;
            }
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

    let created = metadata
        .created()
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_secs() as u32)
        .unwrap_or(0);

    let modified = metadata
        .modified()
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_secs() as u32)
        .unwrap_or(0);

    let mut type_sizes = FileTypeSizes::default();
    for child in &sorted_children {
        if child.is_dir {
            if let Some(ref d) = child.dir_data {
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

    Some(InMemoryNode {
        name,
        is_dir: true,
        size,
        file_type: FileType::Folder,
        created,
        modified,
        dir_data: Some(Box::new(super::node::DirectoryData {
            children: sorted_children,
            type_sizes,
            dir_count,
            file_count,
        })),
    })
}

pub fn get_relative_components(root_path: &str, target_path: &str) -> Option<Vec<String>> {
    if target_path == root_path {
        return Some(Vec::new());
    }

    let prefix = if root_path.ends_with('/') {
        root_path.to_string()
    } else {
        format!("{}/", root_path)
    };

    if target_path.starts_with(&prefix) {
        let relative = &target_path[prefix.len()..];
        let components: Vec<String> = relative
            .split('/')
            .filter(|s| !s.is_empty())
            .map(|s| s.to_string())
            .collect();
        Some(components)
    } else {
        None
    }
}

pub fn find_node_by_components<'a>(
    node: &'a InMemoryNode,
    components: &[String],
) -> Option<&'a InMemoryNode> {
    if components.is_empty() {
        return Some(node);
    }

    if let Some(ref data) = node.dir_data {
        let next_name = &components[0];
        for child in &data.children {
            if child.name == *next_name {
                if components.len() == 1 {
                    return Some(child);
                } else if child.is_dir {
                    return find_node_by_components(child, &components[1..]);
                }
            }
        }
    }
    None
}

pub fn remove_by_components(node: &mut InMemoryNode, components: &[String]) -> bool {
    if components.is_empty() {
        return false;
    }

    if let Some(ref mut data) = node.dir_data {
        if components.len() == 1 {
            let target_name = &components[0];
            let original_len = data.children.len();
            data.children.retain(|child| &child.name != target_name);
            if data.children.len() != original_len {
                recalculate_node(node);
                return true;
            }
        } else {
            let next_dir_name = &components[0];
            for child in data.children.iter_mut() {
                if child.is_dir && &child.name == next_dir_name {
                    if remove_by_components(child, &components[1..]) {
                        recalculate_node(node);
                        return true;
                    }
                }
            }
        }
    }
    false
}

fn recalculate_node(node: &mut InMemoryNode) {
    if let Some(ref mut data) = node.dir_data {
        node.size = data.children.iter().map(|c| c.size).sum();
        let mut type_sizes = FileTypeSizes::default();
        let mut dir_count = 0;
        let mut file_count = 0;
        for child in &data.children {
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
        data.type_sizes = type_sizes;
        data.dir_count = dir_count;
        data.file_count = file_count;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn test_classify_file() {
        assert_eq!(classify_file(Path::new("video.mp4")), "Video");
        assert_eq!(classify_file(Path::new("image.PNG")), "Image");
        assert_eq!(classify_file(Path::new("document.pdf")), "Document");
        assert_eq!(classify_file(Path::new("archive.tar.gz")), "Archive");
        assert_eq!(classify_file(Path::new("code.rs")), "Code");
        assert_eq!(classify_file(Path::new("system.dylib")), "System");
        assert_eq!(classify_file(Path::new("unknown_file.xyz")), "Other");
    }

    #[test]
    fn test_calculate_blocked_time() {
        let mut disjoint = vec![(0, 10), (15, 25)];
        assert_eq!(calculate_blocked_time(&mut disjoint), 20);

        let mut overlapping = vec![(0, 10), (5, 15), (20, 25)];
        assert_eq!(calculate_blocked_time(&mut overlapping), 20);

        let mut nested = vec![(0, 20), (5, 15)];
        assert_eq!(calculate_blocked_time(&mut nested), 20);

        let mut empty = vec![];
        assert_eq!(calculate_blocked_time(&mut empty), 0);
    }

    #[test]
    fn test_find_node_by_components() {
        let leaf = InMemoryNode {
            name: CompactString::new("leaf.txt"),
            is_dir: false,
            size: 100,
            file_type: FileType::Document,
            created: 0,
            modified: 0,
            dir_data: None,
        };

        let dir = InMemoryNode {
            name: CompactString::new("dir"),
            is_dir: true,
            size: 100,
            file_type: FileType::Folder,
            created: 0,
            modified: 0,
            dir_data: Some(Box::new(super::super::node::DirectoryData {
                children: vec![leaf],
                type_sizes: FileTypeSizes::default(),
                dir_count: 0,
                file_count: 1,
            })),
        };

        let root = InMemoryNode {
            name: CompactString::new("root"),
            is_dir: true,
            size: 100,
            file_type: FileType::Folder,
            created: 0,
            modified: 0,
            dir_data: Some(Box::new(super::super::node::DirectoryData {
                children: vec![dir],
                type_sizes: FileTypeSizes::default(),
                dir_count: 1,
                file_count: 1,
            })),
        };

        let found = find_node_by_components(&root, &["dir".to_string()]);
        assert!(found.is_some());
        assert_eq!(found.unwrap().name, "dir");

        let found_leaf =
            find_node_by_components(&root, &["dir".to_string(), "leaf.txt".to_string()]);
        assert!(found_leaf.is_some());
        assert_eq!(found_leaf.unwrap().name, "leaf.txt");

        let not_found = find_node_by_components(&root, &["non_existent".to_string()]);
        assert!(not_found.is_none());
    }

    #[test]
    fn test_remove_by_components() {
        let child1 = InMemoryNode {
            name: CompactString::new("child1.txt"),
            is_dir: false,
            size: 50,
            file_type: FileType::Document,
            created: 0,
            modified: 0,
            dir_data: None,
        };

        let child2 = InMemoryNode {
            name: CompactString::new("child2.txt"),
            is_dir: false,
            size: 30,
            file_type: FileType::Document,
            created: 0,
            modified: 0,
            dir_data: None,
        };

        let mut root = InMemoryNode {
            name: CompactString::new("root"),
            is_dir: true,
            size: 80,
            file_type: FileType::Folder,
            created: 0,
            modified: 0,
            dir_data: Some(Box::new(super::super::node::DirectoryData {
                children: vec![child1, child2],
                type_sizes: FileTypeSizes {
                    document: 80,
                    ..Default::default()
                },
                dir_count: 0,
                file_count: 2,
            })),
        };

        let removed = remove_by_components(&mut root, &["child1.txt".to_string()]);
        assert!(removed);
        assert_eq!(root.size, 30);
        assert_eq!(root.dir_data.as_ref().unwrap().file_count, 1);
        assert_eq!(root.dir_data.as_ref().unwrap().children.len(), 1);
        assert_eq!(root.dir_data.as_ref().unwrap().type_sizes.document, 30);
    }

    #[test]
    fn test_scan_path() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("spectra_space_test_dir_optimize");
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
        let visited_dirs = Arc::new(VisitedDirs::new());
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
        assert_eq!(root_node.name, "spectra_space_test_dir_optimize");
        assert!(root_node.is_dir);
        assert_eq!(root_node.size, 19 + 12);
        assert_eq!(root_node.dir_data.as_ref().unwrap().children.len(), 2);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_to_file_node() {
        let child = InMemoryNode {
            name: CompactString::new("child.txt"),
            is_dir: false,
            size: 10,
            file_type: FileType::Other,
            created: 12345,
            modified: 67890,
            dir_data: None,
        };
        let dir = InMemoryNode {
            name: CompactString::new("dir"),
            is_dir: true,
            size: 10,
            file_type: FileType::Folder,
            created: 0,
            modified: 0,
            dir_data: Some(Box::new(super::super::node::DirectoryData {
                children: vec![child],
                type_sizes: FileTypeSizes::default(),
                dir_count: 0,
                file_count: 1,
            })),
        };
        let converted = to_file_node(&dir, "/root/dir");
        assert_eq!(converted.name, "dir");
        assert_eq!(converted.path, "/root/dir");
        assert!(converted.children.is_some());
        let children = converted.children.unwrap();
        assert_eq!(children.len(), 1);
        assert_eq!(children[0].name, "child.txt");
        assert_eq!(children[0].path, "/root/dir/child.txt");
        assert_eq!(children[0].created.unwrap(), 12345000);
        assert!(children[0].children.is_none());
    }

    #[test]
    fn test_scan_path_virtual_dir_skipping() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_virtual_skipping_opt");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();

        let volumes_dir = temp_dir.join("Library/CloudStorage");
        std::fs::create_dir_all(&volumes_dir).unwrap();
        let dummy_file = volumes_dir.join("dummy.txt");
        let dev_dir = temp_dir.join("dev");
        std::fs::create_dir(&dev_dir).unwrap();
        std::fs::write(dev_dir.join("code.txt"), "1234").unwrap();
        std::fs::write(&dummy_file, "some data").unwrap();

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(VisitedDirs::new());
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
        let children = &root.dir_data.as_ref().unwrap().children;
        // Cloud mounts are skipped, but an ordinary folder named "dev" is not
        assert_eq!(
            children.iter().find(|c| c.name == "Library").unwrap().size,
            0
        );
        assert_eq!(children.iter().find(|c| c.name == "dev").unwrap().size, 4);
        assert!(is_virtual_dir(Path::new("/dev")));
        assert!(is_virtual_dir(Path::new("/System/Volumes")));
        assert!(!is_virtual_dir(Path::new("/Users/me/dev")));

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_scan_path_loop_detection() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_loop_detection_opt");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(VisitedDirs::new());
        let scan_start = std::time::Instant::now();
        let blocked_intervals = Arc::new(Mutex::new(Vec::new()));

        let metadata = std::fs::symlink_metadata(&temp_dir).unwrap();
        visited_dirs.insert((metadata.dev(), metadata.ino()));

        let result = scan_path(
            &temp_dir,
            Some(metadata),
            1,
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
        assert_eq!(root.dir_data.as_ref().unwrap().children.len(), 0);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_scan_path_child_counts() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_child_counts_opt");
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
        let visited_dirs = Arc::new(VisitedDirs::new());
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
        assert_eq!(root.dir_data.as_ref().unwrap().dir_count, 1);
        assert_eq!(root.dir_data.as_ref().unwrap().file_count, 2);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_scan_path_truncation() {
        let app = tauri::test::mock_app();
        let handle = app.handle();

        let temp_dir = std::env::temp_dir().join("test_truncation_opt");
        if temp_dir.exists() {
            let _ = std::fs::remove_dir_all(&temp_dir);
        }
        std::fs::create_dir(&temp_dir).unwrap();

        for i in 0..505 {
            let file_path = temp_dir.join(format!("file_{}.txt", i));
            std::fs::write(&file_path, "a").unwrap();
        }

        let progress_bytes = Arc::new(AtomicU64::new(0));
        let progress_files = Arc::new(AtomicU64::new(0));
        let last_emit = Arc::new(Mutex::new(std::time::Instant::now()));
        let top_level_done = Arc::new(AtomicU64::new(0));
        let visited_dirs = Arc::new(VisitedDirs::new());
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
        let children = &root.dir_data.as_ref().unwrap().children;

        assert_eq!(children.len(), 501);
        let other_item = children.last().unwrap();
        assert_eq!(other_item.name, "[Other]");
        assert_eq!(other_item.size, 5);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_visited_dirs_sharding() {
        use std::sync::Arc;
        let visited = Arc::new(VisitedDirs::new());

        // Single thread checks
        assert!(visited.insert((1, 10)));
        assert!(!visited.insert((1, 10)));
        assert!(visited.insert((2, 20)));

        // Concurrency check
        let mut handles = vec![];
        for i in 0..100 {
            let v = Arc::clone(&visited);
            handles.push(std::thread::spawn(move || {
                let res1 = v.insert((3, i));
                let res2 = v.insert((3, i));
                assert!(res1); // first insert should succeed
                assert!(!res2); // duplicate insert should fail
            }));
        }
        for h in handles {
            h.join().unwrap();
        }
    }
}
