use std::ffi::{c_char, CStr};
use tauri::{AppHandle, Emitter};
use crate::safe_println;

#[cfg(target_os = "macos")]
extern "C" {
    pub fn storekit_init(callback: extern "C" fn(*const c_char, *const c_char));
    pub fn storekit_purchase(product_id: *const c_char);
    pub fn storekit_restore_purchases();
    pub fn storekit_fetch_price();
}

pub static mut APP_HANDLE: Option<AppHandle> = None;

fn get_appstore_purchase_file_path() -> Option<std::path::PathBuf> {
    let mut path = dirs::data_dir()?;
    path.push("com.wwarby.spectraspace");
    let _ = std::fs::create_dir_all(&path);
    path.push("appstore_purchase.txt");
    Some(path)
}

fn load_appstore_purchase() -> Option<String> {
    if let Some(path) = get_appstore_purchase_file_path() {
        if path.exists() {
            if let Ok(tx_id) = std::fs::read_to_string(path) {
                let trimmed = tx_id.trim().to_string();
                if !trimmed.is_empty() {
                    return Some(trimmed);
                }
            }
        }
    }

    let entry = keyring::Entry::new("com.wwarby.spectraspace", "appstore_purchase").ok()?;
    entry.get_password().ok()
}

fn save_appstore_purchase(tx_id: &str) {
    if let Ok(entry) = keyring::Entry::new("com.wwarby.spectraspace", "appstore_purchase") {
        let _ = entry.set_password(tx_id);
    }

    if let Some(path) = get_appstore_purchase_file_path() {
        let _ = std::fs::write(path, tx_id);
    }
}

#[cfg(target_os = "macos")]
pub extern "C" fn rust_storekit_callback(event: *const c_char, payload: *const c_char) {
    unsafe {
        if let Some(ref handle) = APP_HANDLE {
            let event_str = CStr::from_ptr(event).to_string_lossy().into_owned();
            let payload_str = CStr::from_ptr(payload).to_string_lossy().into_owned();
            safe_println!("SpectraSpace StoreKit Callback: event={}, payload={}", event_str, payload_str);
            if event_str == "purchased" || event_str == "restored" {
                save_appstore_purchase(&payload_str);
                let _ = handle.emit("pro-purchased-success", payload_str);
            } else if event_str == "failed" || event_str == "restore_failed" {
                let _ = handle.emit("pro-purchased-failed", payload_str);
            } else if event_str == "restore_finished" {
                let _ = handle.emit("pro-restore-finished", payload_str);
            } else if event_str == "price_loaded" {
                let _ = handle.emit("pro-price-loaded", payload_str);
            }
        }
    }
}

#[tauri::command]
pub fn purchase_pro_appstore() {
    #[cfg(target_os = "macos")]
    {
        use std::ffi::CString;
        let product_id = CString::new("com.wwarby.spectraspace.pro_lifetime").unwrap();
        unsafe {
            storekit_purchase(product_id.as_ptr());
        }
    }
}

#[tauri::command]
pub fn restore_purchases_appstore() {
    #[cfg(target_os = "macos")]
    {
        unsafe {
            storekit_restore_purchases();
        }
    }
}

#[tauri::command]
pub fn fetch_pro_price() {
    #[cfg(target_os = "macos")]
    {
        unsafe {
            storekit_fetch_price();
        }
    }
}

#[tauri::command]
pub fn get_appstore_purchase() -> Option<String> {
    load_appstore_purchase()
}


