use serde::Serialize;

#[derive(Serialize)]
pub struct SystemTelemetryInfo {
    pub os_version: String,
    pub device_model: String,
    pub device_arch: String,
}

#[tauri::command]
pub fn open_url(url: String) {
    let _ = open::that(url);
}

#[tauri::command]
pub fn get_system_telemetry() -> SystemTelemetryInfo {
    use std::process::Command;
    
    let os_version = Command::new("sw_vers")
        .arg("-productVersion")
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "macOS Unknown".to_string());
        
    let device_model = Command::new("sysctl")
        .args(&["-n", "hw.model"])
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "Mac".to_string());

    let device_arch = Command::new("sysctl")
        .args(&["-n", "hw.machine"])
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "Unknown".to_string());

    SystemTelemetryInfo {
        os_version,
        device_model,
        device_arch,
    }
}

#[tauri::command]
pub fn get_sentry_environment() -> String {
    let is_dev = cfg!(debug_assertions);
    if is_dev {
        return "development".into();
    }
    
    #[cfg(target_os = "macos")]
    {
        if let Ok(mut exe_path) = std::env::current_exe() {
            let _ = exe_path.pop(); // Pop binary name
            let _ = exe_path.pop(); // Pop MacOS directory
            let receipt_path = exe_path.join("_MASReceipt").join("receipt");
            if receipt_path.exists() {
                if let Ok(data) = std::fs::read(&receipt_path) {
                    let data_str = String::from_utf8_lossy(&data);
                    if data_str.contains("ProductionSandbox") {
                        return "beta".into();
                    }
                }
            }
        }
    }
    
    "production".into()
}

#[tauri::command]
pub fn check_app_sandboxed() -> bool {
    crate::is_sandboxed()
}

#[tauri::command]
pub fn trigger_rust_error() -> Result<(), String> {
    let backtrace = std::backtrace::Backtrace::force_capture();
    Err(format!(
        "Rust Runtime Exception: std::io::Error {{ kind: PermissionDenied, message: \"Access to '/Users/wwarby/Library/Application Support/com.wwarby.spectraspace' was denied by the OS Sandbox.\" }}\n\nRust Backtrace:\n{}",
        backtrace
    ))
}

#[tauri::command]
pub fn relaunch_app(app: tauri::AppHandle) {
    app.restart();
}


