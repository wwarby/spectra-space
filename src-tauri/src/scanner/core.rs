//! Walking the file system and querying the resulting tree.

use compact_str::CompactString;
use rayon::prelude::*;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::os::unix::fs::MetadataExt;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::Instant;
use tauri::Emitter;

use super::node::{DirectoryData, FileNode, FileType, FileTypeSizes, InMemoryNode, ScanProgress};

/// Set to stop the scan in progress.
pub static CANCEL: AtomicBool = AtomicBool::new(false);

/// Directories hold at most this many children; the smallest are merged into "[Other]".
const MAX_CHILDREN: usize = 500;

/// A `read_dir` slower than this is assumed to have been waiting on a macOS permission prompt.
const BLOCKED_THRESHOLD_MS: u64 = 400;

/// The (device, inode) pairs already scanned, sharded so that threads rarely contend.
pub struct VisitedDirs {
    shards: [Mutex<HashSet<(u64, u64)>>; 16],
}

impl Default for VisitedDirs {
    fn default() -> Self {
        Self::new()
    }
}

impl VisitedDirs {
    pub fn new() -> Self {
        Self {
            shards: std::array::from_fn(|_| Mutex::new(HashSet::new())),
        }
    }

    /// Returns false if the directory had been seen before.
    pub fn insert(&self, key: (u64, u64)) -> bool {
        let hash = key.0 ^ key.1;
        let shard_idx = (hash % 16) as usize;
        let mut shard = self.shards[shard_idx].lock().unwrap();
        shard.insert(key)
    }
}

/// Maps type names to sizes, leaving out types that use no space.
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

fn join_path(parent: &str, name: &str) -> String {
    if parent.ends_with('/') {
        format!("{parent}{name}")
    } else {
        format!("{parent}/{name}")
    }
}

/// Converts a node without its children. Timestamps become milliseconds, as JavaScript expects.
fn to_shallow_file_node(node: &InMemoryNode, path: String) -> FileNode {
    let to_millis = |secs: u32| (secs > 0).then_some(secs as u64 * 1000);
    let data = node.dir_data.as_ref();
    FileNode {
        name: node.name.to_string(),
        path,
        is_dir: node.is_dir,
        size: node.size,
        children: None,
        file_type: node.file_type.as_str(),
        created: to_millis(node.created),
        modified: to_millis(node.modified),
        type_sizes: data.map(|d| convert_type_sizes(&d.type_sizes)),
        dir_count: data.map(|d| d.dir_count as u64),
        file_count: data.map(|d| d.file_count as u64),
    }
}

/// Converts a node and its immediate children.
pub fn to_file_node(node: &InMemoryNode, absolute_path: &str) -> FileNode {
    let mut result = to_shallow_file_node(node, absolute_path.to_string());
    if node.dir_data.is_some() {
        result.children = Some(convert_children(node, absolute_path));
    }
    result
}

/// Converts a node's immediate children.
pub fn convert_children(node: &InMemoryNode, parent_path: &str) -> Vec<FileNode> {
    node.dir_data.as_ref().map_or_else(Vec::new, |data| {
        data.children
            .iter()
            .map(|child| to_shallow_file_node(child, join_path(parent_path, &child.name)))
            .collect()
    })
}

/// Total time covered by the given (start, end) intervals, counting overlaps once.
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

/// Picks a file type from the extension, without allocating for ordinary lengths.
pub fn classify_file(path: &Path) -> &'static str {
    let ext = match path.extension().and_then(|s| s.to_str()) {
        Some(e) => e,
        None => return "Other",
    };

    let mut buf = [0u8; 16];
    if !ext.is_empty() && ext.len() < 16 {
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

/// Creation and modification times in seconds since the epoch, 0 if unknown.
pub fn timestamps(meta: &fs::Metadata) -> (u32, u32) {
    let secs = |time: std::io::Result<std::time::SystemTime>| {
        time.ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map_or(0, |d| d.as_secs() as u32)
    };
    (secs(meta.created()), secs(meta.modified()))
}

/// A file-like entry that stands for space with no single file behind it.
pub fn placeholder(name: &str, size: u64, file_type: FileType) -> InMemoryNode {
    InMemoryNode {
        name: CompactString::new(name),
        is_dir: false,
        size,
        file_type,
        created: 0,
        modified: 0,
        dir_data: None,
    }
}

/// Builds a directory from its children: largest first, capped at `MAX_CHILDREN`.
/// Counts cover every child, including those merged into "[Other]".
pub fn build_directory(
    name: CompactString,
    mut children: Vec<InMemoryNode>,
    (created, modified): (u32, u32),
) -> InMemoryNode {
    let size = children.iter().map(|c| c.size).sum();
    let (dir_count, file_count) = count_children(&children);

    children.sort_by_key(|c| std::cmp::Reverse(c.size));
    if children.len() > MAX_CHILDREN {
        let hidden: u64 = children[MAX_CHILDREN..].iter().map(|c| c.size).sum();
        children.truncate(MAX_CHILDREN);
        if hidden > 0 {
            children.push(placeholder("[Other]", hidden, FileType::Other));
        }
    }
    children.shrink_to_fit();

    let mut type_sizes = FileTypeSizes::default();
    children.iter().for_each(|c| type_sizes.add_child(c));

    InMemoryNode {
        name,
        is_dir: true,
        size,
        file_type: FileType::Folder,
        created,
        modified,
        dir_data: Some(Box::new(DirectoryData {
            children,
            type_sizes,
            dir_count,
            file_count,
        })),
    }
}

/// Number of directories and files below a set of siblings.
fn count_children(children: &[InMemoryNode]) -> (u32, u32) {
    children.iter().fold((0, 0), |(dirs, files), child| {
        match (child.is_dir, child.dir_data.as_ref()) {
            (true, Some(d)) => (dirs + d.dir_count + 1, files + d.file_count),
            (true, None) => (dirs, files),
            (false, _) => (dirs, files + 1),
        }
    })
}

/// The entries of a directory that a scan should visit. Symbolic links are skipped.
pub fn scannable_entries(entries: fs::ReadDir) -> Vec<(PathBuf, fs::Metadata)> {
    entries
        .flatten()
        .filter_map(|entry| entry.metadata().ok().map(|meta| (entry.path(), meta)))
        .filter(|(_, meta)| !meta.file_type().is_symlink())
        .collect()
}

/// State shared by every thread of one scan.
pub struct ScanContext<R: tauri::Runtime> {
    app_handle: tauri::AppHandle<R>,
    pub bytes: AtomicU64,
    pub files: AtomicU64,
    pub top_level_total: usize,
    pub top_level_done: AtomicU64,
    pub visited_dirs: VisitedDirs,
    started: Instant,
    last_emit: Mutex<Instant>,
    blocked_intervals: Mutex<Vec<(u64, u64)>>,
}

impl<R: tauri::Runtime> ScanContext<R> {
    pub fn new(app_handle: tauri::AppHandle<R>, top_level_total: usize) -> Self {
        Self {
            app_handle,
            bytes: AtomicU64::new(0),
            files: AtomicU64::new(0),
            top_level_total,
            top_level_done: AtomicU64::new(0),
            visited_dirs: VisitedDirs::new(),
            started: Instant::now(),
            last_emit: Mutex::new(Instant::now()),
            blocked_intervals: Mutex::new(Vec::new()),
        }
    }

    /// Sends the current totals to the interface.
    pub fn emit_progress(&self, current_path: String) {
        let _ = self.app_handle.emit(
            "scan-progress",
            ScanProgress {
                current_path,
                files_scanned: self.files.load(Ordering::Relaxed),
                bytes_scanned: self.bytes.load(Ordering::Relaxed),
                top_level_total: self.top_level_total,
                top_level_done: self.top_level_done.load(Ordering::Relaxed) as usize,
            },
        );
    }

    /// Counts a file, reporting progress at most once a second.
    fn count_file(&self, path: &Path, size: u64) {
        self.bytes.fetch_add(size, Ordering::Relaxed);
        if !self
            .files
            .fetch_add(1, Ordering::Relaxed)
            .is_multiple_of(100)
        {
            return;
        }
        if let Ok(mut last_emit) = self.last_emit.try_lock() {
            if last_emit.elapsed().as_millis() > 1000 {
                *last_emit = Instant::now();
                self.emit_progress(path.to_string_lossy().into_owned());
            }
        }
    }

    /// Notes a directory read slow enough to have been a permission prompt.
    fn record_read(&self, read_start: Instant) {
        let elapsed = read_start.elapsed().as_millis() as u64;
        if elapsed > BLOCKED_THRESHOLD_MS {
            let start = read_start
                .saturating_duration_since(self.started)
                .as_millis() as u64;
            self.blocked_intervals
                .lock()
                .unwrap()
                .push((start, start + elapsed));
        }
    }

    /// Time the scan spent waiting on permission prompts.
    pub fn blocked_time_ms(&self) -> u64 {
        calculate_blocked_time(&mut self.blocked_intervals.lock().unwrap())
    }
}

/// Scans a file or directory, going into subdirectories in parallel.
/// Returns `None` if it can't be read at all or the scan was cancelled. A directory that can't
/// be listed, has been seen already or is virtual comes back empty.
pub fn scan_path<R: tauri::Runtime>(
    path: &Path,
    metadata: Option<fs::Metadata>,
    depth: usize,
    ctx: &ScanContext<R>,
) -> Option<InMemoryNode> {
    if CANCEL.load(Ordering::Relaxed) {
        return None;
    }

    let metadata = match metadata {
        Some(m) => m,
        None => fs::symlink_metadata(path).ok()?,
    };
    let name = CompactString::new(
        path.file_name()
            .unwrap_or(path.as_os_str())
            .to_string_lossy(),
    );

    if !metadata.is_dir() {
        let size = metadata.len();
        ctx.count_file(path, size);
        let (created, modified) = timestamps(&metadata);
        return Some(InMemoryNode {
            name,
            is_dir: false,
            size,
            file_type: FileType::from_name(classify_file(path)),
            created,
            modified,
            dir_data: None,
        });
    }

    let skip = (depth > 0 && is_virtual_dir(path))
        || !ctx.visited_dirs.insert((metadata.dev(), metadata.ino()));
    if skip {
        return Some(build_directory(name, Vec::new(), (0, 0)));
    }

    let read_start = Instant::now();
    let Ok(entries) = fs::read_dir(path) else {
        return Some(build_directory(name, Vec::new(), (0, 0)));
    };
    ctx.record_read(read_start);
    ctx.files.fetch_add(1, Ordering::Relaxed);

    let children = scannable_entries(entries)
        .into_par_iter()
        .filter_map(|(p, meta)| scan_path(&p, Some(meta), depth + 1, ctx))
        .collect();

    Some(build_directory(name, children, timestamps(&metadata)))
}

/// Splits a path into its components below the root, or `None` if it is outside the root.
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

/// Finds the node at the given components below `node`.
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

/// Removes a node and updates the totals of every directory above it.
pub fn remove_by_components(node: &mut InMemoryNode, components: &[String]) -> bool {
    if components.is_empty() {
        return false;
    }

    if let Some(ref mut data) = node.dir_data {
        if components.len() == 1 {
            let target_name = &components[0];
            let original_len = data.children.len();
            data.children.retain(|child| child.name != *target_name);
            if data.children.len() != original_len {
                recalculate_node(node);
                return true;
            }
        } else {
            let next_dir_name = &components[0];
            for child in data.children.iter_mut() {
                if child.is_dir
                    && child.name == *next_dir_name
                    && remove_by_components(child, &components[1..])
                {
                    recalculate_node(node);
                    return true;
                }
            }
        }
    }
    false
}

fn recalculate_node(node: &mut InMemoryNode) {
    if let Some(ref mut data) = node.dir_data {
        node.size = data.children.iter().map(|c| c.size).sum();
        data.type_sizes = FileTypeSizes::default();
        for child in &data.children {
            data.type_sizes.add_child(child);
        }
        (data.dir_count, data.file_count) = count_children(&data.children);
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

        let ctx = ScanContext::new(handle.clone(), 1);

        let result = scan_path(&temp_dir, None, 0, &ctx);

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

        let ctx = ScanContext::new(handle.clone(), 1);

        let result = scan_path(&temp_dir, None, 0, &ctx);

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

        let ctx = ScanContext::new(handle.clone(), 1);

        let metadata = std::fs::symlink_metadata(&temp_dir).unwrap();
        ctx.visited_dirs.insert((metadata.dev(), metadata.ino()));

        let result = scan_path(&temp_dir, Some(metadata), 1, &ctx);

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

        let ctx = ScanContext::new(handle.clone(), 1);

        let result = scan_path(&temp_dir, None, 0, &ctx);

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

        let ctx = ScanContext::new(handle.clone(), 1);

        let result = scan_path(&temp_dir, None, 0, &ctx);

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

    #[test]
    fn truncated_directories_still_count_every_file() {
        let files = (0..505)
            .map(|i| placeholder(&format!("f{i}"), 1, FileType::Code))
            .collect();
        let dir = build_directory(CompactString::new("dir"), files, (0, 0));
        let data = dir.dir_data.unwrap();
        assert_eq!(dir.size, 505);
        assert_eq!(data.file_count, 505);
        assert_eq!(data.type_sizes.code, 500);
        assert_eq!(data.type_sizes.other, 5);
    }

    #[test]
    fn children_are_sorted_largest_first() {
        let files = [3, 9, 1].map(|n| placeholder("f", n, FileType::Other));
        let dir = build_directory(CompactString::new("dir"), files.into(), (0, 0));
        let sizes: Vec<u64> = dir
            .dir_data
            .unwrap()
            .children
            .iter()
            .map(|c| c.size)
            .collect();
        assert_eq!(sizes, [9, 3, 1]);
    }

    #[test]
    fn symbolic_links_are_not_scanned() {
        let dir = std::env::temp_dir().join(format!("spectra_links_{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("real.txt"), "x").unwrap();
        std::os::unix::fs::symlink(dir.join("real.txt"), dir.join("link.txt")).unwrap();
        let entries = scannable_entries(fs::read_dir(&dir).unwrap());
        fs::remove_dir_all(&dir).unwrap();
        assert_eq!(entries.len(), 1);
        assert!(entries[0].0.ends_with("real.txt"));
    }

    #[test]
    fn relative_components_stay_inside_the_root() {
        let components = |root, path| get_relative_components(root, path);
        assert_eq!(components("/a", "/a"), Some(vec![]));
        assert_eq!(
            components("/a", "/a/b/c"),
            Some(vec!["b".into(), "c".into()])
        );
        assert_eq!(components("/", "/a"), Some(vec!["a".into()]));
        assert_eq!(components("/a", "/ab"), None);
    }

    #[test]
    fn child_paths_at_the_disk_root_have_one_slash() {
        let file = placeholder("f", 1, FileType::Other);
        let root = build_directory(CompactString::new("/"), vec![file], (0, 0));
        assert_eq!(convert_children(&root, "/")[0].path, "/f");
        assert_eq!(convert_children(&root, "/a")[0].path, "/a/f");
    }

    #[test]
    fn virtual_directories_match_by_location() {
        assert!(is_virtual_dir(Path::new("/dev")));
        assert!(is_virtual_dir(Path::new("/Users/me/Library/CloudStorage")));
        assert!(!is_virtual_dir(Path::new("/Users/me/dev")));
    }
}
