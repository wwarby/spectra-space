//! The native menu bar.

use std::collections::HashMap;
use std::sync::Mutex;
use tauri::menu::{
    CheckMenuItem, CheckMenuItemBuilder, IsMenuItem, Menu, MenuEvent, MenuItem, MenuItemKind,
    PredefinedMenuItem, Submenu,
};
use tauri::{App, AppHandle, Emitter, Manager};

/// The languages the interface is in, shared with it. Names are each language's own.
const LANGUAGES: &str = include_str!("../../src/languages.json");

#[derive(serde::Deserialize)]
struct Language {
    code: String,
    name: String,
}

fn languages() -> Vec<Language> {
    serde_json::from_str(LANGUAGES).expect("src/languages.json is a list of languages")
}

/// The menu bar in English. The interface sends the same names in other languages.
fn english(key: &str) -> &'static str {
    match key {
        "about_title" => "About SpectraSpace",
        "menu_check_updates" => "Check for Updates…",
        "menu_quit" => "Quit SpectraSpace",
        "menu_file" => "File",
        "open" => "Open",
        "reveal_in_finder" => "Reveal in Finder",
        "quick_view" => "Quick View",
        "copy_full_path" => "Copy Full Path",
        "move_to_trash" => "Move to Trash",
        "scan_home" => "Scan Home Directory",
        "menu_select_folder" => "Select Folder to Scan…",
        "scan_disk" => "Scan Whole Hard Drive",
        "menu_reset_warnings" => "Reset Warnings",
        "menu_edit" => "Edit",
        "menu_select_all" => "Select All",
        "language" => "Language",
        "language_auto" => "Automatic",
        _ => unreachable!("no menu item is called {key}"),
    }
}

/// A label as the menu needs it: an ampersand would otherwise mark a keyboard shortcut.
fn menu_text(key: &str, label: &str) -> String {
    let text = label.replace('&', "&&");
    if key == "menu_edit" {
        // Keeps macOS from adding its dictation, emoji and autofill items
        text + "\u{200B}"
    } else {
        text
    }
}

/// Menu items whose state changes while the app runs.
pub struct AppMenuState {
    pub move_to_trash_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub demo_data_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub open_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub reveal_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub quick_view_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub copy_path_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    /// Every item with a translated label, by the name of its text
    labelled: Mutex<Vec<(&'static str, MenuItemKind<tauri::Wry>)>>,
    /// The language items by code, with "auto" for following the system
    languages: Mutex<Vec<(String, CheckMenuItem<tauri::Wry>)>>,
}

impl Default for AppMenuState {
    fn default() -> Self {
        Self::new()
    }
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
            labelled: Mutex::new(Vec::new()),
            languages: Mutex::new(Vec::new()),
        }
    }
}

/// Builds the menu bar and starts handling its events.
pub fn setup(app: &App) -> tauri::Result<()> {
    let label = |key: &str| menu_text(key, english(key));

    // SpectraSpace menu
    let about_item = MenuItem::with_id(app, "about", label("about_title"), true, None::<&str>)?;
    let updates_item = MenuItem::with_id(
        app,
        "check_for_updates",
        label("menu_check_updates"),
        true,
        None::<&str>,
    )?;
    let quit_item = PredefinedMenuItem::quit(app, Some(&label("menu_quit")))?;
    let app_submenu = Submenu::with_items(
        app,
        "SpectraSpace",
        true,
        &[
            &about_item,
            &updates_item,
            &PredefinedMenuItem::separator(app)?,
            &quit_item,
        ],
    )?;

    // File menu - file operations
    let open_menu_item = MenuItem::with_id(app, "open", label("open"), false, Some("CmdOrCtrl+O"))?;
    let reveal_menu_item = MenuItem::with_id(
        app,
        "reveal",
        label("reveal_in_finder"),
        false,
        Some("CmdOrCtrl+R"),
    )?;
    let quick_view_menu_item =
        MenuItem::with_id(app, "quick_view", label("quick_view"), false, None::<&str>)?;
    let copy_path_menu_item = MenuItem::with_id(
        app,
        "copy_path",
        label("copy_full_path"),
        false,
        Some("Option+CmdOrCtrl+C"),
    )?;

    // File menu - scanning operations
    let scan_home_item = MenuItem::with_id(
        app,
        "scan_home",
        label("scan_home"),
        true,
        Some("CmdOrCtrl+H"),
    )?;
    let select_folder_item = MenuItem::with_id(
        app,
        "select_folder",
        label("menu_select_folder"),
        true,
        Some("CmdOrCtrl+Shift+O"),
    )?;
    let scan_disk_item = MenuItem::with_id(
        app,
        "scan_whole_disk",
        label("scan_disk"),
        true,
        Some("CmdOrCtrl+D"),
    )?;
    let move_to_trash_item = MenuItem::with_id(
        app,
        "move_to_trash",
        label("move_to_trash"),
        false,
        Some("CmdOrCtrl+Backspace"),
    )?;
    let reset_warnings_item = MenuItem::with_id(
        app,
        "reset_warnings",
        label("menu_reset_warnings"),
        true,
        None::<&str>,
    )?;

    let demo_data_item = CheckMenuItemBuilder::new("Use Demo Data")
        .id("dev-demo-data")
        .checked(false)
        .build(app)?;
    // Store items in the AppMenuState
    {
        let state = app.handle().state::<AppMenuState>();
        *state.move_to_trash_item.lock().unwrap() = Some(move_to_trash_item.clone());
        *state.demo_data_item.lock().unwrap() = Some(demo_data_item.clone());
        *state.open_menu_item.lock().unwrap() = Some(open_menu_item.clone());
        *state.reveal_menu_item.lock().unwrap() = Some(reveal_menu_item.clone());
        *state.quick_view_menu_item.lock().unwrap() = Some(quick_view_menu_item.clone());
        *state.copy_path_menu_item.lock().unwrap() = Some(copy_path_menu_item.clone());
    }

    let file_submenu = Submenu::with_items(
        app,
        label("menu_file"),
        true,
        &[
            &open_menu_item,
            &reveal_menu_item,
            &quick_view_menu_item,
            &copy_path_menu_item,
            &move_to_trash_item,
            &PredefinedMenuItem::separator(app)?,
            &scan_home_item,
            &select_folder_item,
            &scan_disk_item,
            &PredefinedMenuItem::separator(app)?,
            &reset_warnings_item,
        ],
    )?;

    // Edit menu (renamed to label("menu_edit") to avoid native OS dictation/emoji/autofill items)
    let select_all_item = MenuItem::with_id(
        app,
        "select_all",
        label("menu_select_all"),
        true,
        Some("CmdOrCtrl+A"),
    )?;
    let edit_submenu = Submenu::with_items(app, label("menu_edit"), true, &[&select_all_item])?;

    let auto_item = CheckMenuItem::with_id(
        app,
        "lang-auto",
        label("language_auto"),
        true,
        true,
        None::<&str>,
    )?;
    let mut language_items = vec![("auto".to_owned(), auto_item.clone())];
    for Language { code, name } in languages() {
        let id = format!("lang-{code}");
        let item = CheckMenuItem::with_id(app, id, name, true, false, None::<&str>)?;
        language_items.push((code, item));
    }
    let separator = PredefinedMenuItem::separator(app)?;
    let mut language_refs: Vec<&dyn IsMenuItem<tauri::Wry>> =
        language_items.iter().map(|(_, item)| item as _).collect();
    language_refs.insert(1, &separator);
    let change_lang_submenu = Submenu::with_id_and_items(
        app,
        "change_lang_menu",
        label("language"),
        true,
        &language_refs,
    )?;

    {
        let state = app.handle().state::<AppMenuState>();
        *state.labelled.lock().unwrap() = vec![
            ("about_title", about_item.kind()),
            ("menu_check_updates", updates_item.kind()),
            ("menu_quit", quit_item.kind()),
            ("menu_file", file_submenu.kind()),
            ("open", open_menu_item.kind()),
            ("reveal_in_finder", reveal_menu_item.kind()),
            ("quick_view", quick_view_menu_item.kind()),
            ("copy_full_path", copy_path_menu_item.kind()),
            ("move_to_trash", move_to_trash_item.kind()),
            ("scan_home", scan_home_item.kind()),
            ("menu_select_folder", select_folder_item.kind()),
            ("scan_disk", scan_disk_item.kind()),
            ("menu_reset_warnings", reset_warnings_item.kind()),
            ("menu_edit", edit_submenu.kind()),
            ("menu_select_all", select_all_item.kind()),
            ("language", change_lang_submenu.kind()),
            ("language_auto", auto_item.kind()),
        ];
        *state.languages.lock().unwrap() = language_items;
    }

    // Check if developer mode is enabled via debug profile
    let is_dev_mode = cfg!(debug_assertions);

    // Build menu
    let menu = if is_dev_mode {
        let resize_1440 = MenuItem::with_id(
            app,
            "dev-resize-1440-900",
            "1440 x 900 px",
            true,
            None::<&str>,
        )?;
        let resize_2560 = MenuItem::with_id(
            app,
            "dev-resize-2560-1600",
            "2560 x 1600 px",
            true,
            None::<&str>,
        )?;
        let resize_submenu = Submenu::with_id_and_items(
            app,
            "resize_menu",
            "Resize to",
            true,
            &[&resize_1440, &resize_2560],
        )?;
        let restart_item = MenuItem::with_id(
            app,
            "dev-restart",
            "Restart Application",
            true,
            Some("CmdOrCtrl+Alt+R"),
        )?;
        let dev_submenu = Submenu::with_id_and_items(
            app,
            "dev_menu",
            "Developer",
            true,
            &[
                &demo_data_item,
                &PredefinedMenuItem::separator(app)?,
                &resize_submenu,
                &PredefinedMenuItem::separator(app)?,
                &restart_item,
            ],
        )?;
        Menu::with_items(
            app,
            &[
                &app_submenu,
                &file_submenu,
                &edit_submenu,
                &change_lang_submenu,
                &dev_submenu,
            ],
        )?
    } else {
        Menu::with_items(
            app,
            &[
                &app_submenu,
                &file_submenu,
                &edit_submenu,
                &change_lang_submenu,
            ],
        )?
    };

    app.set_menu(menu)?;
    app.on_menu_event(handle_menu_event);
    Ok(())
}

/// Sends a menu choice to the interface, or handles it here if it is a developer option.
fn handle_menu_event(app: &AppHandle, event: MenuEvent) {
    let id = event.id().as_ref();
    match id {
        "about" | "check_for_updates" | "open" | "reveal" | "quick_view" | "copy_path"
        | "scan_home" | "select_folder" | "scan_whole_disk" | "select_all" | "move_to_trash"
        | "reset_warnings" => {
            let _ = app.emit(&format!("menu-{}", id.replace('_', "-")), ());
        }
        "dev-demo-data" => {
            let state = app.state::<AppMenuState>();
            let item = state.demo_data_item.lock().unwrap().clone();
            let checked = item.is_some_and(|i| i.is_checked().unwrap_or(false));
            let _ = app.emit("menu-set-demo-data", checked);
        }
        "dev-resize-1440-900" => resize_window(app, 1440.0, 900.0),
        "dev-resize-2560-1600" => resize_window(app, 2560.0, 1600.0),
        "dev-restart" => {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.reload();
            }
        }
        _ => {
            if let Some(code) = id.strip_prefix("lang-") {
                // Choosing the ticked item would untick it, so set every tick
                tick_language(app, code);
                let _ = app.emit("menu-change-lang", code);
            }
        }
    }
}

fn resize_window(app: &AppHandle, width: f64, height: f64) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_size(tauri::LogicalSize::new(width, height));
    }
}

/// Enables the menu items that act on the current selection.
#[tauri::command]
pub fn update_menu_state(app: AppHandle, has_selection: bool, has_single_selection: bool) {
    let state = app.state::<AppMenuState>();
    for (item, enabled) in [
        (&state.move_to_trash_item, has_selection),
        (&state.open_menu_item, has_single_selection),
        (&state.reveal_menu_item, has_single_selection),
        (&state.quick_view_menu_item, has_single_selection),
        (&state.copy_path_menu_item, has_single_selection),
    ] {
        // Clone so that the lock isn't held while the main thread updates the menu
        let item = item.lock().unwrap().clone();
        if let Some(item) = item {
            let _ = item.set_enabled(enabled);
        }
    }
}

/// Ticks the language in use, or "auto".
fn tick_language(app: &AppHandle, choice: &str) {
    // Clone so that the lock isn't held while the main thread updates the menu
    let items = app
        .state::<AppMenuState>()
        .languages
        .lock()
        .unwrap()
        .clone();
    for (code, item) in items {
        let _ = item.set_checked(code == choice);
    }
}

/// Puts the menu bar in the interface's language. `choice` is None when following the system.
#[tauri::command]
pub fn update_menu_language(
    app: AppHandle,
    choice: Option<String>,
    labels: HashMap<String, String>,
) {
    tick_language(&app, choice.as_deref().unwrap_or("auto"));
    let items = app.state::<AppMenuState>().labelled.lock().unwrap().clone();
    for (key, item) in items {
        let Some(label) = labels.get(key) else {
            continue;
        };
        let text = menu_text(key, label);
        let _ = match item {
            MenuItemKind::MenuItem(item) => item.set_text(text),
            MenuItemKind::Submenu(item) => item.set_text(text),
            MenuItemKind::Predefined(item) => item.set_text(text),
            MenuItemKind::Check(item) => item.set_text(text),
            MenuItemKind::Icon(item) => item.set_text(text),
        };
    }
}

/// Ticks or unticks the developer menu's demo data item.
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

#[cfg(test)]
mod tests {
    use super::{english, languages, menu_text};

    #[test]
    fn languages_match_the_locale_files() {
        let mut files: Vec<String> = std::fs::read_dir("../src/locales")
            .unwrap()
            .map(|e| e.unwrap().path())
            .map(|p| p.file_stem().unwrap().to_string_lossy().into_owned())
            .collect();
        let mut codes: Vec<String> = languages().into_iter().map(|l| l.code).collect();
        files.sort();
        codes.sort();
        assert_eq!(codes, files);
    }

    #[test]
    fn english_labels_match_the_locale_file() {
        let text = std::fs::read_to_string("../src/locales/en.json").unwrap();
        let locale: serde_json::Value = serde_json::from_str(&text).unwrap();
        for key in [
            "about_title",
            "menu_check_updates",
            "menu_quit",
            "menu_file",
            "open",
            "reveal_in_finder",
            "quick_view",
            "copy_full_path",
            "move_to_trash",
            "scan_home",
            "menu_select_folder",
            "scan_disk",
            "menu_reset_warnings",
            "menu_edit",
            "menu_select_all",
            "language",
            "language_auto",
        ] {
            assert_eq!(locale[key], english(key), "{key}");
        }
    }

    #[test]
    fn menu_text_keeps_ampersands_and_marks_the_edit_menu() {
        assert_eq!(menu_text("scan_disk", "Drag & drop"), "Drag && drop");
        assert_eq!(menu_text("menu_edit", "Edit"), "Edit\u{200B}");
    }
}
