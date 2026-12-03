use std::sync::Mutex;
use tauri::menu::{CheckMenuItem, MenuItem};
use tauri::{AppHandle, Manager};

pub struct AppMenuState {
    pub move_to_trash_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub demo_data_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub open_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub reveal_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub quick_view_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub copy_path_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
}

impl AppMenuState {
    pub fn new() -> Self {
        Self {
            move_to_trash_item: Mutex::new(None),
            demo_data_item: Mutex::new(None),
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
