//! The native menu bar.

use std::sync::Mutex;
use tauri::menu::{
    CheckMenuItem, CheckMenuItemBuilder, IsMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem,
    Submenu,
};
use tauri::{App, AppHandle, Emitter, Manager};

/// Language codes, matching the files in `src/locales`, and their menu labels.
const LANGUAGES: [(&str, &str); 60] = [
    ("en", "English"),
    ("zh", "Chinese (中文)"),
    ("ja", "Japanese (日本語)"),
    ("de", "German (Deutsch)"),
    ("fr", "French (Français)"),
    ("ko", "Korean (한국어)"),
    ("es", "Spanish (Español)"),
    ("it", "Italian (Italiano)"),
    ("pt", "Portuguese (Português)"),
    ("ru", "Russian (Русский)"),
    ("nl", "Dutch (Nederlands)"),
    ("sv", "Swedish (Svenska)"),
    ("ar", "Arabic (العربية)"),
    ("da", "Danish (Dansk)"),
    ("fi", "Finnish (Suomi)"),
    ("no", "Norwegian (Norsk)"),
    ("tr", "Turkish (Türkçe)"),
    ("pl", "Polish (Polski)"),
    ("th", "Thai (ไทย)"),
    ("vi", "Vietnamese (Tiếng Việt)"),
    ("id", "Indonesian (Bahasa Indonesia)"),
    ("ms", "Malay (Bahasa Melayu)"),
    ("el", "Greek (Ελληνικά)"),
    ("hu", "Hungarian (Magyar)"),
    ("cs", "Czech (Čeština)"),
    ("ro", "Romanian (Română)"),
    ("uk", "Ukrainian (Українська)"),
    ("hr", "Croatian (Hrvatski)"),
    ("sk", "Slovak (Slovenčina)"),
    ("ca", "Catalan (Català)"),
    ("he", "Hebrew (עברית)"),
    ("hi", "Hindi (हिन्दी)"),
    ("bg", "Bulgarian (Български)"),
    ("et", "Estonian (Eesti)"),
    ("lv", "Latvian (Latviešu)"),
    ("lt", "Lithuanian (Lietuvių)"),
    ("sl", "Slovenian (Slovenščina)"),
    ("sr", "Serbian (Српски)"),
    ("cy", "Welsh (Cymraeg)"),
    ("is", "Icelandic (Íslenska)"),
    ("ga", "Irish (Gaeilge)"),
    ("lb", "Luxembourgish (Lëtzebuergesch)"),
    ("af", "Afrikaans"),
    ("tl", "Filipino (Tagalog)"),
    ("ta", "Tamil (தமிழ்)"),
    ("te", "Telugu (తెలుగు)"),
    ("eu", "Basque (Euskara)"),
    ("gl", "Galician (Galego)"),
    ("mt", "Maltese (Malti)"),
    ("bn", "Bengali (বাংলা)"),
    ("gu", "Gujarati (ગુજરાતી)"),
    ("kn", "Kannada (ಕನ್ನಡ)"),
    ("mk", "Macedonian (Македонски)"),
    ("ml", "Malayalam (മലയാളം)"),
    ("mr", "Marathi (मराठी)"),
    ("or", "Odia (ଓଡ଼ିଆ)"),
    ("pa", "Punjabi (ਪੰਜਾਬੀ)"),
    ("sq", "Albanian (Shqip)"),
    ("sw", "Swahili (Kiswahili)"),
    ("ur", "Urdu (اردو)"),
];

/// Menu items whose state changes while the app runs.
pub struct AppMenuState {
    pub move_to_trash_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub demo_data_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub open_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub reveal_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub quick_view_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    pub copy_path_menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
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
        }
    }
}

/// Builds the menu bar and starts handling its events.
pub fn setup(app: &App) -> tauri::Result<()> {
    // SpectraSpace menu
    let about_item = MenuItem::with_id(app, "about", "About SpectraSpace", true, None::<&str>)?;
    let updates_item = MenuItem::with_id(
        app,
        "check_for_updates",
        "Check for Updates…",
        true,
        None::<&str>,
    )?;
    let quit_item = PredefinedMenuItem::quit(app, None)?;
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
    let open_menu_item = MenuItem::with_id(app, "open", "Open", false, Some("CmdOrCtrl+O"))?;
    let reveal_menu_item = MenuItem::with_id(
        app,
        "reveal",
        "Reveal in Finder",
        false,
        Some("CmdOrCtrl+R"),
    )?;
    let quick_view_menu_item =
        MenuItem::with_id(app, "quick_view", "Quick View", false, None::<&str>)?;
    let copy_path_menu_item = MenuItem::with_id(
        app,
        "copy_path",
        "Copy Full Path",
        false,
        Some("Option+CmdOrCtrl+C"),
    )?;

    // File menu - scanning operations
    let scan_home_item = MenuItem::with_id(
        app,
        "scan_home",
        "Scan Home Directory",
        true,
        Some("CmdOrCtrl+H"),
    )?;
    let select_folder_item = MenuItem::with_id(
        app,
        "select_folder",
        "Select Folder to Scan...",
        true,
        Some("CmdOrCtrl+Shift+O"),
    )?;
    let scan_disk_item = MenuItem::with_id(
        app,
        "scan_whole_disk",
        "Scan Whole Hard Drive",
        true,
        Some("CmdOrCtrl+D"),
    )?;
    let move_to_trash_item = MenuItem::with_id(
        app,
        "move_to_trash",
        "Move to Trash",
        false,
        Some("CmdOrCtrl+Backspace"),
    )?;
    let reset_warnings_item =
        MenuItem::with_id(app, "reset_warnings", "Reset Warnings", true, None::<&str>)?;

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
        "File",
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

    // Edit menu (renamed to "Edit\u{200B}" to avoid native OS dictation/emoji/autofill items)
    let select_all_item =
        MenuItem::with_id(app, "select_all", "Select All", true, Some("CmdOrCtrl+A"))?;
    let edit_submenu = Submenu::with_items(app, "Edit\u{200B}", true, &[&select_all_item])?;

    let language_items = LANGUAGES
        .iter()
        .map(|(code, name)| {
            MenuItem::with_id(app, format!("lang-{code}"), name, true, None::<&str>)
        })
        .collect::<Result<Vec<_>, _>>()?;
    let language_refs: Vec<&dyn IsMenuItem<tauri::Wry>> =
        language_items.iter().map(|item| item as _).collect();
    let change_lang_submenu =
        Submenu::with_id_and_items(app, "change_lang_menu", "Language", true, &language_refs)?;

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
    use super::LANGUAGES;

    #[test]
    fn languages_match_the_locale_files() {
        let mut files: Vec<String> = std::fs::read_dir("../src/locales")
            .unwrap()
            .map(|e| e.unwrap().path())
            .map(|p| p.file_stem().unwrap().to_string_lossy().into_owned())
            .collect();
        let mut codes: Vec<String> = LANGUAGES.iter().map(|(c, _)| c.to_string()).collect();
        files.sort();
        codes.sort();
        assert_eq!(codes, files);
    }
}
