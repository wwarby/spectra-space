use std::ffi::{c_char, CStr};
use tauri::{AppHandle, Emitter};

#[cfg(target_os = "macos")]
extern "C" {
    pub fn storekit_init(callback: extern "C" fn(*const c_char, *const c_char));
    pub fn storekit_purchase(product_id: *const c_char);
    pub fn storekit_restore_purchases();
}

pub static mut APP_HANDLE: Option<AppHandle> = None;

#[cfg(target_os = "macos")]
pub extern "C" fn rust_storekit_callback(event: *const c_char, payload: *const c_char) {
    unsafe {
        if let Some(ref handle) = APP_HANDLE {
            let event_str = CStr::from_ptr(event).to_string_lossy().into_owned();
            let payload_str = CStr::from_ptr(payload).to_string_lossy().into_owned();
            println!("SpectraSpace StoreKit Callback: event={}, payload={}", event_str, payload_str);
            if event_str == "purchased" || event_str == "restored" {
                let _ = handle.emit("pro-purchased-success", payload_str);
            } else if event_str == "failed" || event_str == "restore_failed" {
                let _ = handle.emit("pro-purchased-failed", payload_str);
            } else if event_str == "restore_finished" {
                let _ = handle.emit("pro-restore-finished", payload_str);
            }
        }
    }
}

#[tauri::command]
pub fn purchase_pro_appstore() {
    #[cfg(target_os = "macos")]
    {
        use std::ffi::CString;
        let product_id = CString::new("com.wwarby.spectraspace.pro_annual").unwrap();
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
