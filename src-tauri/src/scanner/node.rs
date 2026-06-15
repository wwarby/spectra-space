use std::collections::HashMap;
use serde::Serialize;

#[derive(Serialize, Clone)]
pub struct FileNode {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size: u64,
    pub children: Option<Vec<FileNode>>,
    pub file_type: &'static str,
    pub created: Option<u64>,
    pub modified: Option<u64>,
    pub type_sizes: Option<HashMap<String, u64>>,
    pub dir_count: Option<u64>,
    pub file_count: Option<u64>,
}

#[derive(Serialize, Clone)]
pub struct ScanProgress {
    pub current_path: String,
    pub files_scanned: u64,
    pub bytes_scanned: u64,
    pub top_level_total: usize,
    pub top_level_done: usize,
}

#[derive(Serialize)]
pub struct ScanResponse {
    pub tree: Option<FileNode>,
    pub blocked_time_ms: u64,
}

#[derive(Serialize)]
pub struct DiskSpace {
    pub total: u64,
    pub available: u64,
}
