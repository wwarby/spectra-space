//! SpectraSpace, a disk space visualiser for macOS.

pub mod language;
pub mod menu;
pub mod scanner;

use menu::{update_demo_data_status, update_menu_language, update_menu_state, AppMenuState};
use scanner::{
    cancel_scan, clear_scan_state, get_directory_children, get_disk_space, get_duplicate_files,
    get_extension_kind, get_home_dir, open_item, open_url, quicklook_item, quicklook_preview,
    select_directory, start_scan, trash_items, ScanResultState,
};

/// Starts the app.
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(language::plugin())
        .manage(AppMenuState::new())
        .manage(ScanResultState::new())
        .invoke_handler(tauri::generate_handler![
            select_directory,
            cancel_scan,
            trash_items,
            open_item,
            open_url,
            start_scan,
            get_disk_space,
            quicklook_item,
            quicklook_preview,
            update_menu_state,
            update_menu_language,
            update_demo_data_status,
            get_home_dir,
            get_directory_children,
            clear_scan_state,
            get_extension_kind,
            get_duplicate_files
        ])
        .setup(|app| {
            menu::setup(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
