pub mod menu;
pub mod scanner;

use menu::{update_demo_data_status, update_menu_state, AppMenuState};
use scanner::{
    cancel_scan, clear_scan_state, get_directory_children, get_disk_space, get_duplicate_files,
    get_extension_kind, get_home_dir, open_item, open_url, quicklook_item, quicklook_preview,
    select_directory, start_scan, trash_items, ScanResultState,
};
use tauri::menu::{CheckMenuItemBuilder, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{Emitter, Manager};

pub fn run() {
    tauri::Builder::default()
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
            update_demo_data_status,
            get_home_dir,
            get_directory_children,
            clear_scan_state,
            get_extension_kind,
            get_duplicate_files
        ])
        .setup(|app| {
            // SpectraSpace menu
            let about_item =
                MenuItem::with_id(app, "about", "About SpectraSpace", true, None::<&str>)?;
            let quit_item = PredefinedMenuItem::quit(app, None)?;
            let app_submenu = Submenu::with_items(
                app,
                "SpectraSpace",
                true,
                &[
                    &about_item,
                    &PredefinedMenuItem::separator(app)?,
                    &quit_item,
                ],
            )?;

            // File menu - file operations
            let open_menu_item =
                MenuItem::with_id(app, "open", "Open", false, Some("CmdOrCtrl+O"))?;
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

            // Language submenu - available to all users as a top-level menu
            let change_lang_submenu = Submenu::with_id_and_items(
                app,
                "change_lang_menu",
                "Language",
                true,
                &[
                    &MenuItem::with_id(app, "lang-en", "English", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-zh", "Chinese (中文)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ja", "Japanese (日本語)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-de", "German (Deutsch)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-fr", "French (Français)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ko", "Korean (한국어)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-es", "Spanish (Español)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-it", "Italian (Italiano)", true, None::<&str>)?,
                    &MenuItem::with_id(
                        app,
                        "lang-pt",
                        "Portuguese (Português)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(app, "lang-ru", "Russian (Русский)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-nl", "Dutch (Nederlands)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sv", "Swedish (Svenska)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ar", "Arabic (العربية)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-da", "Danish (Dansk)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-fi", "Finnish (Suomi)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-no", "Norwegian (Norsk)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-tr", "Turkish (Türkçe)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-pl", "Polish (Polski)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-th", "Thai (ไทย)", true, None::<&str>)?,
                    &MenuItem::with_id(
                        app,
                        "lang-vi",
                        "Vietnamese (Tiếng Việt)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(
                        app,
                        "lang-id",
                        "Indonesian (Bahasa Indonesia)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(
                        app,
                        "lang-ms",
                        "Malay (Bahasa Melayu)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(app, "lang-el", "Greek (Ελληνικά)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-hu", "Hungarian (Magyar)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-cs", "Czech (Čeština)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ro", "Romanian (Română)", true, None::<&str>)?,
                    &MenuItem::with_id(
                        app,
                        "lang-uk",
                        "Ukrainian (Українська)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(app, "lang-hr", "Croatian (Hrvatski)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sk", "Slovak (Slovenčina)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ca", "Catalan (Català)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-he", "Hebrew (עברית)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-hi", "Hindi (हिन्दी)", true, None::<&str>)?,
                    &MenuItem::with_id(
                        app,
                        "lang-bg",
                        "Bulgarian (Български)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(app, "lang-et", "Estonian (Eesti)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-lv", "Latvian (Latviešu)", true, None::<&str>)?,
                    &MenuItem::with_id(
                        app,
                        "lang-lt",
                        "Lithuanian (Lietuvių)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(
                        app,
                        "lang-sl",
                        "Slovenian (Slovenščina)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(app, "lang-sr", "Serbian (Српски)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-cy", "Welsh (Cymraeg)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-is", "Icelandic (Íslenska)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ga", "Irish (Gaeilge)", true, None::<&str>)?,
                    &MenuItem::with_id(
                        app,
                        "lang-lb",
                        "Luxembourgish (Lëtzebuergesch)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(app, "lang-af", "Afrikaans", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-tl", "Filipino (Tagalog)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ta", "Tamil (தமிழ்)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-te", "Telugu (తెలుగు)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-eu", "Basque (Euskara)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-gl", "Galician (Galego)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-mt", "Maltese (Malti)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-bn", "Bengali (বাংলা)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-gu", "Gujarati (ગુજરાતી)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-kn", "Kannada (ಕನ್ನಡ)", true, None::<&str>)?,
                    &MenuItem::with_id(
                        app,
                        "lang-mk",
                        "Macedonian (Македонски)",
                        true,
                        None::<&str>,
                    )?,
                    &MenuItem::with_id(app, "lang-ml", "Malayalam (മലയാളം)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-mr", "Marathi (मराठी)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-or", "Odia (ଓଡ଼ିଆ)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-pa", "Punjabi (ਪੰਜਾਬੀ)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sq", "Albanian (Shqip)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-sw", "Swahili (Kiswahili)", true, None::<&str>)?,
                    &MenuItem::with_id(app, "lang-ur", "Urdu (اردو)", true, None::<&str>)?,
                ],
            )?;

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

            // Listen to menu events
            app.on_menu_event(move |app_handle, event| {
                let id = event.id().as_ref();
                if id == "about" {
                    let _ = app_handle.emit("menu-about", ());
                } else if id == "open" {
                    let _ = app_handle.emit("menu-open", ());
                } else if id == "reveal" {
                    let _ = app_handle.emit("menu-reveal", ());
                } else if id == "quick_view" {
                    let _ = app_handle.emit("menu-quick-view", ());
                } else if id == "copy_path" {
                    let _ = app_handle.emit("menu-copy-path", ());
                } else if id == "scan_home" {
                    let _ = app_handle.emit("menu-scan-home", ());
                } else if id == "select_folder" {
                    let _ = app_handle.emit("menu-select-folder", ());
                } else if id == "scan_whole_disk" {
                    let _ = app_handle.emit("menu-scan-whole-disk", ());
                } else if id == "select_all" {
                    let _ = app_handle.emit("menu-select-all", ());
                } else if id == "move_to_trash" {
                    let _ = app_handle.emit("menu-move-to-trash", ());
                } else if id == "reset_warnings" {
                    let _ = app_handle.emit("menu-reset-warnings", ());
                } else if id == "dev-demo-data" {
                    let state = app_handle.state::<AppMenuState>();
                    let checked = {
                        let guard = state.demo_data_item.lock().unwrap();
                        guard
                            .as_ref()
                            .map(|x| x.is_checked().unwrap_or(false))
                            .unwrap_or(false)
                    };
                    let _ = app_handle.emit("menu-set-demo-data", checked);
                } else if id == "dev-resize-1440-900" {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.set_size(tauri::Size::Logical(tauri::LogicalSize {
                            width: 1440.0,
                            height: 900.0,
                        }));
                    }
                } else if id == "dev-resize-2560-1600" {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.set_size(tauri::Size::Logical(tauri::LogicalSize {
                            width: 2560.0,
                            height: 1600.0,
                        }));
                    }
                } else if id == "dev-restart" {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.reload();
                    }
                } else if id.starts_with("lang-") {
                    let lang_code = &id[5..];
                    let _ = app_handle.emit("menu-change-lang", lang_code.to_string());
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
