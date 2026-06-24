use serde::{Serialize, Deserialize};
use hmac::{Hmac, Mac, KeyInit};
use sha2::{Sha256, Digest};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LicenseState {
    pub key: String,
    pub status: LicenseStatus,
    pub instance_id: Option<String>,
    pub validated_at: Option<i64>,     // Unix timestamp
    pub activation_limit: Option<u32>,
    pub activation_usage: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum LicenseStatus {
    Active,
    Inactive,
    Expired,
    Disabled,
    Unknown,
}

#[derive(Deserialize)]
struct LSKeyData {
    status: String,
    key: String,
    activation_limit: Option<u32>,
    activation_usage: Option<u32>,
}

#[derive(Deserialize)]
struct LSInstanceData {
    id: String,
}

#[derive(Deserialize)]
struct LSResponse {
    #[allow(dead_code)]
    valid: Option<bool>,
    #[allow(dead_code)]
    activated: Option<bool>,
    #[allow(dead_code)]
    deactivated: Option<bool>,
    error: Option<String>,
    license_key: Option<LSKeyData>,
    instance: Option<LSInstanceData>,
}

fn get_machine_id() -> String {
    let output = std::process::Command::new("ioreg")
        .args(&["-rd1", "-c", "IOPlatformExpertDevice"])
        .output();
    
    let mut serial = "unknown_serial".to_string();
    if let Ok(out) = output {
        let stdout = String::from_utf8_lossy(&out.stdout);
        for line in stdout.lines() {
            if line.contains("IOPlatformSerialNumber") {
                if let Some(pos) = line.find('=') {
                    let parts = &line[pos + 1..];
                    let trimmed = parts.replace("\"", "").trim().to_string();
                    if !trimmed.is_empty() {
                        serial = trimmed;
                        break;
                    }
                }
            }
        }
    }
    
    let mut hasher = Sha256::new();
    hasher.update(serial.as_bytes());
    let hash = hasher.finalize();
    
    hash.iter().map(|b| format!("{:02x}", b)).collect()
}

fn is_migration_key(key: &str) -> bool {
    let clean = key.replace("-", "").to_uppercase();
    clean.len() == 25 && clean.starts_with("SPECT")
}

fn validate_hmac_license(key: &str) -> Option<LicenseState> {
    let clean_key = key.replace("-", "").to_uppercase();
    
    // 1. Try to parse new 5x5 format first (e.g. SPECT-XXXXX-XXXXX-XXXXX-XXXXX)
    if clean_key.len() == 25 && clean_key.starts_with("SPECT") {
        let b32_txn = &clean_key[5..16];
        let provided_hmac = &clean_key[16..25];
        
        if let Ok(txn_num) = crockford_decode(b32_txn) {
            let transaction_id = txn_num.to_string();
            
            type HmacSha256 = Hmac<Sha256>;
            let secret = option_env!("LICENSE_HMAC_SECRET").unwrap_or("spectra-space-migration-secret-salt-2026");
            let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).ok()?;
            
            let payload = format!("appstore:{}", transaction_id);
            mac.update(payload.as_bytes());
            let result = mac.finalize();
            let code_bytes = result.into_bytes();
            
            let calculated_hmac: String = code_bytes.iter().map(|b| format!("{:02x}", b)).collect();
            let calculated_hmac_slice = &calculated_hmac[..9].to_uppercase();
            
            if provided_hmac == calculated_hmac_slice {
                let now = std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .map(|d| d.as_secs() as i64)
                    .unwrap_or(0);
                    
                return Some(LicenseState {
                    key: key.to_string(),
                    status: LicenseStatus::Active,
                    instance_id: Some(format!("appstore_{}", transaction_id)),
                    validated_at: Some(now),
                    activation_limit: Some(10),
                    activation_usage: Some(1),
                });
            }
        }
    }
    
    // Invalid signature / fallback disabled state
    Some(LicenseState {
        key: key.to_string(),
        status: LicenseStatus::Disabled,
        instance_id: None,
        validated_at: None,
        activation_limit: None,
        activation_usage: None,
    })
}

pub async fn validate_license_key(key: &str) -> Result<LicenseState, String> {
    let client = reqwest::Client::new();
    let res = client.post("https://api.lemonsqueezy.com/v1/licenses/validate")
        .header("Accept", "application/json")
        .form(&[("license_key", key)])
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let ls_res = res.json::<LSResponse>().await.map_err(|e| e.to_string())?;
    if let Some(err) = ls_res.error {
        return Err(err);
    }

    if let Some(key_data) = ls_res.license_key {
        let status = match key_data.status.as_str() {
            "active" => LicenseStatus::Active,
            "inactive" => LicenseStatus::Inactive,
            "expired" => LicenseStatus::Expired,
            "disabled" => LicenseStatus::Disabled,
            _ => LicenseStatus::Unknown,
        };
        
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);
        
        Ok(LicenseState {
            key: key_data.key,
            status,
            instance_id: ls_res.instance.map(|i| i.id),
            validated_at: Some(now),
            activation_limit: key_data.activation_limit,
            activation_usage: key_data.activation_usage,
        })
    } else {
        Err("Invalid API response structure".to_string())
    }
}

pub async fn activate_license_key(key: &str, instance_name: &str) -> Result<LicenseState, String> {
    if is_migration_key(key) {
        if let Some(state) = validate_hmac_license(key) {
            if state.status == LicenseStatus::Active {
                return Ok(state);
            } else {
                return Err("Invalid App Store migration key signature".to_string());
            }
        }
    }

    let client = reqwest::Client::new();
    let res = client.post("https://api.lemonsqueezy.com/v1/licenses/activate")
        .header("Accept", "application/json")
        .form(&[
            ("license_key", key),
            ("instance_name", instance_name)
        ])
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let ls_res = res.json::<LSResponse>().await.map_err(|e| e.to_string())?;
    if let Some(err) = ls_res.error {
        return Err(err);
    }

    if let Some(key_data) = ls_res.license_key {
        let status = match key_data.status.as_str() {
            "active" => LicenseStatus::Active,
            "inactive" => LicenseStatus::Inactive,
            "expired" => LicenseStatus::Expired,
            "disabled" => LicenseStatus::Disabled,
            _ => LicenseStatus::Unknown,
        };
        
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);
            
        Ok(LicenseState {
            key: key_data.key,
            status,
            instance_id: ls_res.instance.map(|i| i.id),
            validated_at: Some(now),
            activation_limit: key_data.activation_limit,
            activation_usage: key_data.activation_usage,
        })
    } else {
        Err("Invalid API response structure".to_string())
    }
}

pub async fn deactivate_license_key(key: &str, instance_id: &str) -> Result<(), String> {
    if is_migration_key(key) {
        return Ok(());
    }

    let client = reqwest::Client::new();
    let res = client.post("https://api.lemonsqueezy.com/v1/licenses/deactivate")
        .header("Accept", "application/json")
        .form(&[
            ("license_key", key),
            ("instance_id", instance_id)
        ])
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let ls_res = res.json::<LSResponse>().await.map_err(|e| e.to_string())?;
    if let Some(err) = ls_res.error {
        return Err(err);
    }
    
    Ok(())
}

pub fn load_cached_license() -> Option<LicenseState> {
    let entry = keyring::Entry::new("com.wwarby.spectraspace", "license_state").ok()?;
    let password = entry.get_password().ok()?;
    serde_json::from_str(&password).ok()
}

pub fn save_cached_license(state: &LicenseState) {
    if let Ok(entry) = keyring::Entry::new("com.wwarby.spectraspace", "license_state") {
        if let Ok(json_str) = serde_json::to_string(state) {
            let _ = entry.set_password(&json_str);
        }
    }
}

pub fn clear_cached_license() {
    if let Ok(entry) = keyring::Entry::new("com.wwarby.spectraspace", "license_state") {
        let _ = entry.delete_credential();
    }
}

pub fn is_license_valid(state: &LicenseState) -> bool {
    if state.status != LicenseStatus::Active {
        return false;
    }
    
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
        
    if let Some(val_at) = state.validated_at {
        let diff = now - val_at;
        if diff >= 0 && diff < 604_800 {
            return true;
        }
    }
    
    false
}

/// Crockford Base32 alphabet — avoids ambiguous characters (no I, L, O, U).
const CROCKFORD: &[u8; 32] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/// Encode a u64 as Crockford Base32, zero-padded to `width` chars.
fn crockford_encode(mut n: u64, width: usize) -> String {
    let mut chars = vec![b'0'; width];
    for i in (0..width).rev() {
        chars[i] = CROCKFORD[(n % 32) as usize];
        n /= 32;
    }
    String::from_utf8(chars).unwrap_or_default()
}

/// Decode a Crockford Base32 string back to u64.
fn crockford_decode(s: &str) -> Result<u64, String> {
    let mut n: u64 = 0;
    for c in s.chars() {
        let pos = CROCKFORD.iter().position(|&b| b == c.to_ascii_uppercase() as u8)
            .ok_or_else(|| format!("Invalid Crockford char: {}", c))? as u64;
        n = n.checked_mul(32)
            .and_then(|v| v.checked_add(pos))
            .ok_or_else(|| "Overflow decoding claim code".to_string())?;
    }
    Ok(n)
}

/// Generate a `SSMC-XXXXXXXXXXX-XXXX` claim code from a numeric Apple transaction ID.
/// 
/// Format:
///   - `SSMC-` prefix (SpectraSpace Migration Code)
///   - 11-char Crockford base32 of the transaction ID (covers up to ~2^55)
///   - 4-char uppercase hex HMAC-SHA256 checksum of `appstore:<txnId>`
///
/// The website decodes the base32 portion to recover the transaction ID,
/// recomputes the HMAC checksum to verify authenticity, then proceeds with
/// the existing Apple App Store Server API validation.
#[tauri::command]
pub fn get_claim_code(transaction_id: String) -> Result<String, String> {
    let txn_num: u64 = transaction_id.trim().parse()
        .map_err(|_| "Transaction ID must be a numeric string".to_string())?;

    let b32 = crockford_encode(txn_num, 11);

    type HmacSha256 = Hmac<Sha256>;
    let secret = option_env!("LICENSE_HMAC_SECRET").unwrap_or("spectra-space-migration-secret-salt-2026");
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
        .map_err(|e| e.to_string())?;
    let payload = format!("appstore:{}", transaction_id.trim());
    mac.update(payload.as_bytes());
    let result = mac.finalize();
    let hex: String = result.into_bytes().iter().map(|b| format!("{:02x}", b)).collect();
    let checksum = hex[..4].to_uppercase();

    Ok(format!("SSMC-{}-{}", b32, checksum))
}

/// Reverse of `get_claim_code`: parse an SSMC-* code and return the transaction ID string.
/// Returns `None` if the format or HMAC is invalid.
pub fn decode_claim_code(code: &str) -> Option<String> {
    let code = code.trim().to_uppercase();
    let stripped = code.strip_prefix("SSMC-")?;
    let parts: Vec<&str> = stripped.rsplitn(2, '-').collect();
    if parts.len() != 2 { return None; }
    let provided_checksum = parts[0];
    let b32_part = parts[1];
    if b32_part.len() != 11 || provided_checksum.len() != 4 { return None; }

    let txn_num = crockford_decode(b32_part).ok()?;
    let transaction_id = txn_num.to_string();

    // Verify checksum
    type HmacSha256 = Hmac<Sha256>;
    let secret = option_env!("LICENSE_HMAC_SECRET").unwrap_or("spectra-space-migration-secret-salt-2026");
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).ok()?;
    let payload = format!("appstore:{}", transaction_id);
    mac.update(payload.as_bytes());
    let result = mac.finalize();
    let hex: String = result.into_bytes().iter().map(|b| format!("{:02x}", b)).collect();
    let expected_checksum = hex[..4].to_uppercase();

    if provided_checksum == expected_checksum {
        Some(transaction_id)
    } else {
        None
    }
}

#[tauri::command]
pub async fn enter_license_key(key: String) -> Result<LicenseState, String> {
    let machine_id = get_machine_id();
    let state = activate_license_key(&key, &machine_id).await?;
    save_cached_license(&state);
    Ok(state)
}

#[tauri::command]
pub async fn remove_license_key() -> Result<(), String> {
    if let Some(state) = load_cached_license() {
        if let Some(ref inst_id) = state.instance_id {
            let _ = deactivate_license_key(&state.key, inst_id).await;
        }
    }
    clear_cached_license();
    Ok(())
}

#[tauri::command]
pub fn get_license_status() -> Option<LicenseState> {
    load_cached_license()
}

#[tauri::command]
pub async fn revalidate_license() -> Result<LicenseState, String> {
    if let Some(state) = load_cached_license() {
        if is_migration_key(&state.key) {
            if let Some(new_state) = validate_hmac_license(&state.key) {
                save_cached_license(&new_state);
                return Ok(new_state);
            }
        }
        
        let new_state = validate_license_key(&state.key).await?;
        save_cached_license(&new_state);
        Ok(new_state)
    } else {
        Err("No license key configured".to_string())
    }
}
