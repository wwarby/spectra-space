use std::sync::Mutex;
use tauri::{AppHandle, Manager};
use tauri::menu::{CheckMenuItem, MenuItem};

pub struct AppMenuState {
    pub move_to_trash_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub select_folder_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub scan_whole_disk_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub mode_free_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub mode_pro_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub demo_data_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub sandbox_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub open_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub reveal_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub quick_view_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub copy_path_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
}

impl AppMenuState {
    pub fn new() -> Self {
        Self {
            move_to_trash_item: Mutex::new(None),
            select_folder_item: Mutex::new(None),
            scan_whole_disk_item: Mutex::new(None),
            mode_free_item: Mutex::new(None),
            mode_pro_item: Mutex::new(None),
            demo_data_item: Mutex::new(None),
            sandbox_item: Mutex::new(None),
            open_menu_item: Mutex::new(None),
            reveal_menu_item: Mutex::new(None),
            quick_view_menu_item: Mutex::new(None),
            copy_path_menu_item: Mutex::new(None),
        }
    }
}

#[tauri::command]
pub fn update_menu_state(app: AppHandle, has_selection: bool, has_single_selection: bool) {
    let state = app.state::<AppMenuState>();
    
    let trash_item = {
        let guard = state.move_to_trash_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = trash_item {
        let _ = item.set_enabled(has_selection);
    }

    let open_item = {
        let guard = state.open_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = open_item {
        let _ = item.set_enabled(has_single_selection);
    }

    let reveal_item = {
        let guard = state.reveal_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = reveal_item {
        let _ = item.set_enabled(has_single_selection);
    }

    let quick_view_item = {
        let guard = state.quick_view_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = quick_view_item {
        let _ = item.set_enabled(has_single_selection);
    }

    let copy_path_item = {
        let guard = state.copy_path_menu_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = copy_path_item {
        let _ = item.set_enabled(has_single_selection);
    }
}

#[tauri::command]
pub fn update_pro_status(app: AppHandle, is_pro: bool) {
    let state = app.state::<AppMenuState>();
    let select_folder = {
        let guard = state.select_folder_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = select_folder {
        let _ = item.set_enabled(true);
    }
    let scan_disk = {
        let guard = state.scan_whole_disk_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = scan_disk {
        let _ = item.set_enabled(true);
    }

    // Update CheckMenuItem states
    let free_item = {
        let guard = state.mode_free_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = free_item {
        let _ = item.set_checked(!is_pro);
    }
    let pro_item = {
        let guard = state.mode_pro_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = pro_item {
        let _ = item.set_checked(is_pro);
    }
}

#[tauri::command]
pub fn update_demo_data_status(app: AppHandle, is_demo: bool) {
    let state = app.state::<AppMenuState>();
    let item = {
        let guard = state.demo_data_item.lock().unwrap();
        guard.clone()
    };
    if let Some(item) = item {
        let _ = item.set_checked(is_demo);
    }
}
