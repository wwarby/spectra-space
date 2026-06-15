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

use compact_str::CompactString;

#[derive(Copy, Clone, Debug, PartialEq, Eq, serde::Serialize)]
#[repr(u8)]
pub enum FileType {
    Folder = 0,
    Media = 1,
    Document = 2,
    Archive = 3,
    Code = 4,
    System = 5,
    Other = 6,
}

impl FileType {
    pub fn from_str(s: &str) -> Self {
        match s {
            "Folder" => FileType::Folder,
            "Media" => FileType::Media,
            "Document" => FileType::Document,
            "Archive" => FileType::Archive,
            "Code" => FileType::Code,
            "System" => FileType::System,
            _ => FileType::Other,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            FileType::Folder => "Folder",
            FileType::Media => "Media",
            FileType::Document => "Document",
            FileType::Archive => "Archive",
            FileType::Code => "Code",
            FileType::System => "System",
            FileType::Other => "Other",
        }
    }
}

// Memory-optimized internal representation of category sizes
#[derive(Clone, Default)]
pub struct FileTypeSizes {
    pub media: u64,
    pub document: u64,
    pub archive: u64,
    pub code: u64,
    pub system: u64,
    pub other: u64,
}

// Memory-optimized representation of directory-specific data
#[derive(Clone)]
pub struct DirectoryData {
    pub children: Vec<InMemoryNode>,
    pub type_sizes: FileTypeSizes,
    pub dir_count: u32,
    pub file_count: u32,
}

// Memory-optimized internal representation of the scanned file tree
#[derive(Clone)]
pub struct InMemoryNode {
    pub name: CompactString,
    pub is_dir: bool,
    pub size: u64,
    pub file_type: FileType,
    pub created: u32,
    pub modified: u32,
    pub dir_data: Option<Box<DirectoryData>>,
}
