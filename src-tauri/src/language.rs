//! The system's preferred languages.

use std::ffi::{c_char, CStr};

extern "C" {
    fn get_macos_preferred_languages() -> *mut c_char;
}

/// The languages from System Settings, in order, as tags such as "de-AT".
pub fn preferred_languages() -> Vec<String> {
    // SAFETY: the function returns NULL or a string from strdup, which is copied and then freed.
    unsafe {
        let list = get_macos_preferred_languages();
        if list.is_null() {
            return Vec::new();
        }
        let tags = CStr::from_ptr(list).to_string_lossy().into_owned();
        libc::free(list.cast());
        tags.lines().map(str::to_owned).collect()
    }
}

/// Gives the interface the system's languages before it starts. The web view's own list is short,
/// and is English for an app that macOS thinks is only in English.
pub fn plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    let tags = serde_json::json!(preferred_languages());
    tauri::plugin::Builder::new("system-languages")
        .js_init_script(format!("window.__SYSTEM_LANGUAGES__ = {tags};"))
        .build()
}

#[cfg(test)]
mod tests {
    #[test]
    fn the_system_has_a_preferred_language() {
        let tags = super::preferred_languages();
        assert!(!tags.is_empty());
        assert!(tags.iter().all(|tag| tag.len() >= 2));
    }
}
