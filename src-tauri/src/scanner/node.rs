//! The scanned tree, as kept in memory and as sent to the interface.

use compact_str::CompactString;
use serde::Serialize;
use std::collections::HashMap;

/// A node as sent to the interface. Children are only included one level deep.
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

/// Payload of the `scan-progress` event.
#[derive(Serialize, Clone)]
pub struct ScanProgress {
    pub current_path: String,
    pub files_scanned: u64,
    pub bytes_scanned: u64,
    pub top_level_total: usize,
    pub top_level_done: usize,
}

/// Result of `start_scan`. `tree` is `None` when the scan was cancelled.
#[derive(Serialize)]
pub struct ScanResponse {
    pub tree: Option<FileNode>,
    pub blocked_time_ms: u64,
}

/// Capacity of a volume in bytes.
#[derive(Serialize)]
pub struct DiskSpace {
    pub total: u64,
    pub available: u64,
}

/// Broad category of a file, used for colours and the storage breakdown.
#[derive(Copy, Clone, Debug, PartialEq, Eq, serde::Serialize)]
#[repr(u8)]
pub enum FileType {
    Folder = 0,
    Audio = 1,
    Video = 2,
    Image = 3,
    Document = 4,
    Archive = 5,
    Code = 6,
    System = 7,
    Other = 8,
}

impl FileType {
    pub fn from_name(s: &str) -> Self {
        match s {
            "Folder" => FileType::Folder,
            "Audio" => FileType::Audio,
            "Video" => FileType::Video,
            "Image" => FileType::Image,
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
            FileType::Audio => "Audio",
            FileType::Video => "Video",
            FileType::Image => "Image",
            FileType::Document => "Document",
            FileType::Archive => "Archive",
            FileType::Code => "Code",
            FileType::System => "System",
            FileType::Other => "Other",
        }
    }
}

/// Bytes used by each file type within a directory
#[derive(Clone, Default)]
pub struct FileTypeSizes {
    pub audio: u64,
    pub video: u64,
    pub image: u64,
    pub document: u64,
    pub archive: u64,
    pub code: u64,
    pub system: u64,
    pub other: u64,
}

impl FileTypeSizes {
    /// Adds a child's size: a directory contributes its own breakdown, a file its single type.
    pub fn add_child(&mut self, child: &InMemoryNode) {
        if child.is_dir {
            if let Some(ref data) = child.dir_data {
                let sizes = &data.type_sizes;
                self.audio += sizes.audio;
                self.video += sizes.video;
                self.image += sizes.image;
                self.document += sizes.document;
                self.archive += sizes.archive;
                self.code += sizes.code;
                self.system += sizes.system;
                self.other += sizes.other;
            }
            return;
        }
        match child.file_type {
            FileType::Audio => self.audio += child.size,
            FileType::Video => self.video += child.size,
            FileType::Image => self.image += child.size,
            FileType::Document => self.document += child.size,
            FileType::Archive => self.archive += child.size,
            FileType::Code => self.code += child.size,
            FileType::System => self.system += child.size,
            FileType::Folder | FileType::Other => self.other += child.size,
        }
    }
}

/// The parts of a node that only directories have, boxed to keep file nodes small
#[derive(Clone)]
pub struct DirectoryData {
    pub children: Vec<InMemoryNode>,
    pub type_sizes: FileTypeSizes,
    pub dir_count: u32,
    pub file_count: u32,
}

/// A file or directory in the scanned tree. Timestamps are seconds since the epoch, 0 if unknown.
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
