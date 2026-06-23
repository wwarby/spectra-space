# Plan: Switch to One-Time Purchase Pricing ($9.99)

Migrate SpectraSpace from a $4.99/year subscription to a $9.99 one-time purchase via Mac App Store (non-consumable IAP) and Lemon Squeezy (direct website download with license key). Add license key validation, freemium model in the unsandboxed build, and a 30-day refund policy with automatic license revocation.

## Context

- No existing subscribers — clean cutover, no grandfathering needed
- No App Store → Direct migration flow needed
- Vercel API routes for backend webhook handling
- Freemium DMG download offered on website (free tier without license key)
- Custom checkout domain: `checkout.spectraspace.app`
- Same bundle ID (`com.wwarby.spectraspace`) for both builds
- **Dynamic pricing** — no hardcoded prices anywhere; derived from Apple's price points at runtime (in-app) and build time (website)

---

## Current State Summary

### Pricing Model
- Annual subscription: `com.wwarby.spectraspace.pro_annual` ($4.99/year)
- StoreKit 1 via Objective-C bridge (`storekit.m` → `storekit.rs` FFI)
- Pro status is **entirely client-side**: `localStorage` + StoreKit events
- Unsandboxed builds auto-unlock all Pro features (no licensing)

### Pro Feature Gates (5 gates, all in frontend)
All checks use `isProRef.current` in `src/hooks/useScanEngine.js`:
1. Custom folder scanning (L265-270)
2. Whole disk scanning (L286-298)
3. Home directory bypass (L248-253)
4. Duplicate finder (L347-351)
5. Treemap & Sunburst views in `src/components/screens/ResultsScreen/ResultsScreen.jsx` (L70-88)

Free users CAN: Scan home directory, use Column/List views, move to trash.

### Build Paths
| Aspect | App Store | DMG (Direct) |
|---|---|---|
| Script | `scripts/deploy_testflight.sh` | `scripts/package_dmg.sh` |
| Entitlements | `Entitlements.plist` (sandbox=true) | `Entitlements.mac.plist` (sandbox=false) |
| Signing | `3rd Party Mac Developer Application` | `Developer ID Application` |
| Output | `.pkg` via `productbuild` | `.dmg` (currently named `SpectraSpacePro_$VERSION.dmg`) |

### Website
- No dedicated pricing page — pricing embedded in Features page comparison table
- All download CTAs → Mac App Store only (`https://apps.apple.com/app/id6779937344`)
- FAQ Q6 specifically justifies the subscription model
- Schema uses `AggregateOffer` (violates project rules — should be flat `Offer` array)
- FAQ schema is broken: `getFAQSchema()` uses wrong keys (`faq_q_1` vs `faq_q1_title`)
- Mobile Pro price shows "$4.00/yr" vs desktop "$4.99/year" (discrepancy)

### Key Files
- `src-tauri/src/storekit.m` — Objective-C StoreKit 1 implementation (146 lines)
- `src-tauri/src/storekit.rs` — Rust FFI bridge (52 lines)
- `src-tauri/src/storekit.h` — C header (10 lines)
- `src-tauri/src/lib.rs` — Main Rust backend (~20KB), contains `is_sandboxed()`
- `src-tauri/src/menu.rs` — Developer menu, `update_pro_status` command
- `src/providers/ProStatusProvider.jsx` — Frontend pro status (150 lines)
- `src/components/organisms/modals/UpgradeModal.jsx` — Upsell modal (97 lines)
- `src/components/organisms/modals/UpgradeSuccessModal.jsx` — Success modal (30 lines)
- `src/providers/ModalProvider.jsx` — Modal registry
- `src/components/screens/WelcomeScreen/WelcomeScreen.jsx` — Upgrade banner
- `src-tauri/Entitlements.plist` — Sandboxed entitlements
- `src-tauri/Entitlements.mac.plist` — Unsandboxed entitlements
- `src-tauri/tauri.conf.json` — Tauri config (v0.1.45)
- `src-tauri/Cargo.toml` — Rust deps (version 0.1.19 — out of sync)
- `website/app/components/pages/FeaturesPage/FeaturesPage.jsx` — Pricing table
- `website/app/components/pages/HomePage/HomePage.jsx` — Download CTAs
- `website/app/components/pages/FAQPage/FAQPage.jsx` — FAQ items
- `website/app/route-helpers.js` — Schema markup (SoftwareApplication, FAQ, Breadcrumb)
- `scripts/upload_localizations.cjs` — Pushes subscription localizations to App Store Connect
- `scripts/version_metadata_localizations.json` — App Store descriptions (39+ locales)

---

## Dynamic Pricing Strategy

Prices must never be hardcoded. The $9.99 USD base price maps to Apple's price tier system which dictates per-country equivalents (e.g. ¥1,500, 9,99 €, ₩14,000). All pricing display is derived dynamically.

### Three pricing contexts:

| Context | Source | Mechanism |
|---|---|---|
| **In-app (App Store build)** | StoreKit `SKProduct.price` + `SKProduct.priceLocale` | Runtime: fetch product info from StoreKit, format with user's locale. The ObjC bridge must return the formatted price string to the frontend. |
| **In-app (Direct build)** | Flat USD | Show "$9.99 USD" — Lemon Squeezy does not support per-country pricing natively. Currency conversion happens at LS checkout. |
| **Website** | Build-time generated from Apple's price point data | A build script uses the App Store Connect API (`InAppPurchasePriceSchedules`) to fetch all 175 storefront prices, then writes the `pro_price_localized` value into each of the 60 locale JSON files. Run this script whenever the price tier changes. |

### Lemon Squeezy pricing limitation
Lemon Squeezy processes all transactions in USD and converts at checkout using mid-market exchange rates. There is no native per-country pricing. Options:
- **Simple (recommended)**: Show "$9.99" on the website for all locales. LS checkout will display the converted local currency amount.
- **Advanced (future)**: Integrate ParityDeals for PPP discount codes per country. Not needed for launch.

---

## Phase 1: App Store IAP Transition

Replace annual subscription with non-consumable one-time IAP. **Add localized price extraction from StoreKit.**

### 1.1 — `src-tauri/src/storekit.m`
- Change product ID from `com.wwarby.spectraspace.pro_annual` to `com.wwarby.spectraspace.pro_lifetime`
- Non-consumable purchases use the same `SKPaymentTransactionObserver` flow — purchased/restored/failed states all still apply
- Remove any subscription-specific renewal handling if present
- **NEW: Add localized price extraction.** In `productsRequest:didReceiveResponse:`, when the target product is found, extract `product.price` and `product.priceLocale` to format a localized price string (e.g. "$9.99", "9,99 €", "¥1,500"). Send this back to the frontend via the Rust callback or a new Tauri event `pro-price-loaded` with the formatted price string.
- **NEW: Add a `storekit_fetch_price()` function** that triggers an `SKProductsRequest` without initiating a purchase, solely to retrieve the localized price. Call this on app launch so the price is available before the user opens the upgrade modal.

Example price formatting in ObjC:
```objc
NSNumberFormatter *formatter = [[NSNumberFormatter alloc] init];
[formatter setFormatterBehavior:NSNumberFormatterBehavior10_4];
[formatter setNumberStyle:NSNumberFormatterCurrencyStyle];
[formatter setLocale:product.priceLocale];
NSString *formattedPrice = [formatter stringFromNumber:product.price];
// Send formattedPrice back via callback: e.g. g_rust_callback("price", [formattedPrice UTF8String]);
```

### 1.2 — `src-tauri/src/storekit.rs`
- Update the product ID constant (L36) to `com.wwarby.spectraspace.pro_lifetime`
- Keep existing FFI bridge and Tauri event names: `pro-purchased-success`, `pro-purchased-failed`, `pro-restore-finished`
- **NEW: Add `fetch_pro_price()` Tauri command** that calls the new `storekit_fetch_price()` ObjC function
- **NEW: Add `pro-price-loaded` event** emitted when the price is received, carrying the formatted price string
- **NEW: Add FFI binding** for `storekit_fetch_price` in the extern "C" block

### 1.3 — `src-tauri/src/storekit.h`
- **NEW: Add declaration** for `void storekit_fetch_price(void);`

### 1.4 — App Store Connect (manual, done by user)
- Create non-consumable IAP `com.wwarby.spectraspace.pro_lifetime` at $9.99 (Tier 10 or equivalent)
- Add localized names/descriptions for all locales
- Delete the unused `com.wwarby.spectraspace.pro_annual` subscription
- Submit new version for review

---

## Phase 2: License Key Infrastructure (Rust Backend)

Build Lemon Squeezy license key validation in Rust for the direct download build.

### 2.1 — New file: `src-tauri/src/licensing.rs`

Create a new module with:

**Data structures:**
```rust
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
pub enum LicenseStatus {
    Active,
    Inactive,
    Expired,
    Disabled,
    Unknown,
}
```

**Core functions:**
- `validate_license_key(key: &str) -> Result<LicenseState>` — POST to `https://api.lemonsqueezy.com/v1/licenses/validate` with `license_key` param. Parse JSON response status field.
- `activate_license_key(key: &str, instance_name: &str) -> Result<LicenseState>` — POST to `/v1/licenses/activate` with `license_key` and `instance_name`. Store returned `instance_id`.
- `deactivate_license_key(key: &str, instance_id: &str) -> Result<()>` — POST to `/v1/licenses/deactivate`.
- `get_machine_id() -> String` — Generate deterministic HWID from hardware serial number via `IOKit` framework. Use SHA-256 hash of the serial to produce a stable, privacy-preserving identifier.
- `load_cached_license() -> Option<LicenseState>` — Read from macOS Keychain using `keyring` crate, service name `com.wwarby.spectraspace`, key `license_state`.
- `save_cached_license(state: &LicenseState)` — Serialize to JSON, write to Keychain.
- `is_license_valid(state: &LicenseState) -> bool` — Returns true if `status == Active` AND (`validated_at` is within last 7 days OR currently online and revalidation succeeds).

**Tauri commands (exposed to frontend):**
```rust
#[tauri::command]
async fn enter_license_key(key: String) -> Result<LicenseState, String>
// Validate → activate with machine_id → cache → return state

#[tauri::command]
async fn remove_license_key() -> Result<(), String>
// Deactivate → clear cache

#[tauri::command]
fn get_license_status() -> Option<LicenseState>
// Return cached state

#[tauri::command]
async fn revalidate_license() -> Result<LicenseState, String>
// Re-check with LS API, update cache
```

**Important:** All Lemon Squeezy API endpoints are public (no API key needed for client-side validate/activate/deactivate calls). The API key is only needed server-side for disabling keys.

### 2.2 — `src-tauri/Cargo.toml`
Add dependencies:
```toml
reqwest = { version = "0.12", features = ["json", "rustls-tls"] }
keyring = "3"
sha2 = "0.10"
hmac = "0.12"
```
Also fix version: `0.1.19` → `0.1.45` to match `tauri.conf.json` and `package.json`.

### 2.3 — `src-tauri/src/lib.rs`
- Add `mod licensing;`
- Register new Tauri commands: `enter_license_key`, `remove_license_key`, `get_license_status`, `revalidate_license`
- **Remove the auto-pro-unlock behavior**: Currently `is_sandboxed()` returning false causes everything to unlock. Instead, unsandboxed builds should check license status via the new licensing module.
- Add a setup hook or periodic timer to call `revalidate_license()` every 24 hours when the app is running.

### 2.4 — `src-tauri/Entitlements.mac.plist`
Add network client entitlement (needed for LS API calls in unsandboxed build):
```xml
<key>com.apple.security.network.client</key>
<true/>
```

### 2.5 — `src-tauri/capabilities/default.json`
Add HTTP permission for outbound API calls to `api.lemonsqueezy.com`. Check Tauri 2 docs for the exact capability format — likely needs `http:default` or a scoped HTTP permission.

---

## Phase 3: Frontend Pro Status Overhaul

Replace client-side-only pro system with dual-source model.

### 3.1 — `src/providers/ProStatusProvider.jsx`

Major rewrite. The provider must now support two distinct paths:

**Sandboxed (App Store) build:**
- On mount: Check StoreKit entitlements via existing restore flow
- On mount: Call `invoke("fetch_pro_price")` to get the localized price from StoreKit
- Listen for `pro-price-loaded` event → store the formatted price string (e.g. "9,99 €") in state
- Purchase: `purchasePro()` triggers StoreKit IAP (existing flow, but for non-consumable)
- Restore: `restorePurchases()` (existing flow)

**Unsandboxed (Direct) build:**
- On mount: Call `invoke("get_license_status")` to check cached license
- If cached and valid: set `isPro = true`
- If cached but expired/stale: call `invoke("revalidate_license")`
- Purchase: Open `checkout.spectraspace.app` in browser via `invoke("open_url")`
- Enter key: Call `invoke("enter_license_key", { key })` → on success, set `isPro = true`
- Remove key: Call `invoke("remove_license_key")` → set `isPro = false`
- Price display: Use hardcoded "$9.99" (LS is USD-only; conversion happens at checkout)

**Key changes:**
- **Remove**: `localStorage.getItem("spectra-space-pro")` as source of truth
- **Remove**: `if (!sandboxed) setIsPro(true)` auto-unlock (around L22-31)
- **Add**: `localizedPrice` state (string — e.g. "$9.99", "9,99 €", "¥1,500") — fetched from StoreKit in sandboxed mode, hardcoded "$9.99" in unsandboxed mode
- **Add**: `licenseKey` state (string, for unsandboxed mode)
- **Add**: `licenseStatus` state (from LicenseState)
- **Add**: `enterLicenseKey(key)` function
- **Add**: `removeLicenseKey()` function
- **Keep**: `isPro` as the single boolean all downstream components consume
- **Keep**: `isRestoring`, `errorMsg` states
- **Keep**: StoreKit event listeners for sandboxed mode

### 3.2 — `src/components/organisms/modals/UpgradeModal.jsx`

Adapt modal content based on `is_sandboxed` state. **Use `localizedPrice` from ProStatusProvider for all price display — never hardcode.**

**Sandboxed mode (App Store build):**
- Title: `upgrade_to_pro` (keep)
- Description: Updated `upgrade_desc` (one-time purchase language, no price in this string)
- Feature list: Keep existing 3 features
- Primary button: Use interpolated translation key `buy_pro_price` with `{price}` placeholder → displays e.g. "Buy Pro — 9,99 €". The `localizedPrice` value from ProStatusProvider is passed as the interpolation variable. Falls back to "Buy Pro" if price hasn't loaded yet.
- Secondary: `restore_purchases` ("Restore Purchases") → calls `restorePurchases()`
- Cancel button (keep)

**Unsandboxed mode (Direct build):**
- Title: `upgrade_to_pro` (keep)
- Description: Updated `upgrade_desc`
- Feature list: Keep existing 3 features
- License key input field with `license_key_placeholder`
- Primary button: `activate_license` ("Activate") → calls `enterLicenseKey(inputValue)`
- Secondary: `buy_license` ("Buy License — $9.99") → opens `checkout.spectraspace.app` in default browser. Price is always USD here since Lemon Squeezy is USD-only.
- Show validation errors: `license_invalid`, `license_disabled`, `license_limit_reached`
- If already activated: show current key (masked) + `deactivate_license` button
- Cancel button (keep)

### 3.3 — `src/components/organisms/modals/UpgradeSuccessModal.jsx`
- Update `upgrade_success_desc` to one-time purchase language
- **Post-purchase migration hint (sandboxed build only):** After the main success message and CTA, show a subtle secondary section:
  - Small text, muted color, below the primary "Confirm" button
  - Translation key `migration_hint_title`: "Get the full experience"
  - Translation key `migration_hint_body`: "SpectraSpace also offers a direct download edition that runs without macOS sandbox restrictions, giving you broader filesystem access. If you'd like to switch, you can claim a free license key for the direct edition."
  - Translation key `migration_hint_link`: "Learn more"
  - The "Learn more" link opens `https://spectraspace.app/editions` in the default browser
  - **Apple compliance**: This is shown ONLY after a completed purchase, never to free users. It frames the value as a technical benefit ("broader filesystem access"), not a commercial one. No pricing comparison, no "save money" language. It does NOT link to a purchase page — it links to an informational page.

### 3.4 — `src/components/screens/WelcomeScreen/WelcomeScreen.jsx`
- Update upgrade banner (L171-183) for unsandboxed mode
- In unsandboxed mode: show "Enter License Key" instead of "Subscribe to Pro"
- In sandboxed mode: show "Buy Pro" instead of "Subscribe to Pro"

### 3.5 — No changes needed to:
- `ResultsScreen.jsx` — already checks `isProRef.current`
- `useScanEngine.js` — already checks `isProRef.current`
- `ModalProvider.jsx` — no new modal type, UpgradeModal adapts internally

---

## Phase 4: Website & Marketing Updates

### 4.0 — Build-time price generation script

#### [NEW] `scripts/generate_localized_prices.cjs`

A Node.js script that fetches Apple's localized prices via the App Store Connect API and writes them into the website locale files. This ensures `pro_price_localized` values in each locale match Apple's actual price points.

**Logic:**
1. Authenticate with App Store Connect API using the existing API key (`H4THVVDRTA` / issuer `69a6de6e-...`)
2. Fetch `InAppPurchasePriceSchedules` for product `com.wwarby.spectraspace.pro_lifetime`
3. For each of the 175 storefronts, extract the `customerPrice` and `proceeds` with currency code
4. Map App Store storefront codes to our 60 website locale codes (e.g. `USA` → `en`, `JPN` → `ja`, `DEU` → `de`)
5. Format each price using `Intl.NumberFormat` with the appropriate currency and locale
6. Write the formatted price string into `pro_price_localized` in each `website/src/locales/{locale}.json`
7. Also write `pro_price_localized` into each `src/locales/{locale}.json` (used as fallback in the app's unsandboxed direct-download mode if we later want locale-aware website-purchase prices)

**Run when:** The App Store price tier changes, or as part of the release process.

**Example output** for `website/src/locales/ja.json`:
```json
"pro_price_localized": "¥1,500"
```

For locales where we don't have a direct Apple storefront mapping, fall back to the USD price: `"$9.99"`.

### 4.1 — `website/app/components/pages/FeaturesPage/FeaturesPage.jsx`

Translation key changes for the pricing comparison table:
- L324/328: `table_header_pro` column header: "Pro Subscription" → "Pro Edition"
- L336: `table_feat_pricing` row label: "Annual Pricing" → "Pricing"
- L355: `pro_price_localized` — **keep using this translation key** but the values are now generated by the build script (no "/year" suffix). E.g. "$9.99", "9,99 €", "¥1,500"
- L356: `table_price_pro_mobile_localized` — **remove this key entirely**, use `pro_price_localized` for both desktop and mobile (the price is now a simple value without "/year", so no separate mobile variant is needed)

Add a second download CTA alongside the App Store button (around L365-372):
- New button: `btn_buy_direct` ("Buy Direct") linking to `checkout.spectraspace.app`
- Keep existing "Get SpectraSpace on App Store" button

### 4.2 — `website/app/components/pages/HomePage/HomePage.jsx`

- Keep primary CTA: "Download for Mac" → App Store (free download)
- Add secondary CTA: `btn_buy_direct` → `https://checkout.spectraspace.app`. The button text uses `pro_price_localized` from the locale file (generated by the build script), e.g. "Buy Direct — $9.99" / "Buy Direct — 9,99 €"

### 4.3 — FAQ updates (translation keys in all 60 website locale files)

**Modify existing:**
- `faq_q3_body`: "...Upgrading to the Pro Subscription unlocks..." → "...Upgrading to Pro unlocks..."
- `faq_q6_title`: "Why is SpectraSpace a subscription model?" → "How much does SpectraSpace Pro cost?"
- `faq_q6_body`: Replace subscription justification with a localized answer. For `en.json`: "SpectraSpace Pro is a one-time purchase. Buy it once and own it forever — no subscriptions, no recurring charges. Available on the Mac App Store or directly from our website." **Do NOT include a hardcoded price in this string** — the price varies by country. If the FAQ needs to show a price, interpolate `pro_price_localized` at render time (e.g. `{t('faq_q6_body', { price: t('pro_price_localized') })}`), or keep the FAQ answer price-agnostic.

**Add new FAQ items:**
- `faq_q11_title`: "What is the difference between the App Store and direct download versions?"
- `faq_q11_body`: "The Mac App Store version runs in Apple's sandbox for extra security. The direct download version runs without sandbox restrictions, giving SpectraSpace fuller access to your filesystem without needing to grant manual folder access each time. Both versions include the same features and Pro upgrade."
- `faq_q12_title`: "What is your refund policy?"
- `faq_q12_body`: "We offer a 30-day no-questions-asked refund policy for purchases made through our website. For Mac App Store purchases, refunds are handled by Apple at reportaproblem.apple.com."
- `faq_q13_title`: "Can I use SpectraSpace on multiple Macs?"
- `faq_q13_body`: "License keys purchased from our website can be activated on up to 10 Macs. If you need more, just email support@spectraspace.app and we'll increase your limit. You can also deactivate a license from one machine and activate it on another at any time."
- `faq_q14_title`: "I bought SpectraSpace Pro on the App Store. Can I switch to the direct download version?"
- `faq_q14_body`: "Yes! If you've purchased Pro on the Mac App Store, you can claim a free license key for the direct download edition. Visit spectraspace.app/claim to get started."

Update `FAQPage.jsx` to render the new Q11-Q14 items.

### 4.4 — Terms & License page translations

- `terms_sec_2_title`: "Subscriptions & Billing" → "Purchases & Billing"
- `terms_sec_2_body`: Replace with: "SpectraSpace Pro is available as a one-time purchase through the Apple Mac App Store or directly from our website via Lemon Squeezy. All Mac App Store transactions are processed by Apple. Website purchases are processed by Lemon Squeezy as our Merchant of Record."
- `terms_sec_3_body`: Replace with: "For website purchases, we offer a 30-day no-questions-asked refund policy. Contact support@spectraspace.app to request a refund. For Mac App Store purchases, refunds are handled by Apple. Visit reportaproblem.apple.com to request a refund."
- `license_sec_2_body`: Remove "Subscription" → "Upgrading to Pro unlocks..."

### 4.5 — Schema & SEO fixes in `website/app/route-helpers.js`

**`getSoftwareApplicationSchema()` (L142-249):**
- Replace `AggregateOffer` wrapper with flat array of `Offer` objects
- The Pro offer `price` should be `"9.99"` with `priceCurrency: "USD"` (schema.org structured data uses the base USD price — Google understands this globally)
- Remove `UnitPriceSpecification` with `unitCode: "ANN"` (no longer annual)
- Add `url` to Pro offer → `https://checkout.spectraspace.app`

```json
"offers": [
  {
    "@type": "Offer",
    "price": "0.00",
    "priceCurrency": "USD",
    "name": "Free Edition",
    "category": "Free"
  },
  {
    "@type": "Offer",
    "price": "9.99",
    "priceCurrency": "USD",
    "name": "Pro Edition",
    "category": "Paid",
    "url": "https://checkout.spectraspace.app"
  }
]
```

> **Note**: Schema.org `price` is always the base USD value. The _display_ price on the page uses `pro_price_localized` (generated per-locale by the build script).

**`getFAQSchema()` (L277-302):**
- Fix broken key mapping: change `faq_q_${i}` / `faq_a_${i}` → `faq_q${i}_title` / `faq_q${i}_body`
- Increase loop count from 10 to 13 (for new FAQ items)

**SEO description translation keys (all 60 website locales):**
- `features_seo_desc`: "...Pro subscription" → "...Pro edition"
- `terms_seo_desc`: "...annual subscription terms, automatic billing renewals..." → "...one-time purchase terms, refund policy..."

### 4.6 — New page: `website/app/(root)/thank-you/page.jsx`

Post-Lemon-Squeezy-purchase landing page:
- Heading: "Thank you for purchasing SpectraSpace Pro!"
- Body: "Your license key has been sent to your email."
- Instructions: Download DMG → Install → Open → Enter License Key
- Direct download link for latest DMG (link to GitHub Releases or hosted URL)
- Support contact info
- Add to sitemap, add metadata/SEO, add to `[lang]` localized routes

### 4.7 — New page: `website/app/(root)/editions/page.jsx`

**Marketing page explaining the two editions and why users should consider the direct download version.**

This page lives on the website (not in the app) so Apple's in-app anti-steering rules do not apply. We can freely compare editions and promote the direct download here.

**Content structure:**

1. **Hero section:**
   - Title: `editions_title` — "Choose Your Edition"
   - Subtitle: `editions_subtitle` — "SpectraSpace is available in two editions. Both include the same powerful features — choose the one that works best for you."

2. **Side-by-side comparison cards:**

   | Aspect | App Store Edition | Direct Download Edition |
   |---|---|---|
   | **Distribution** | Mac App Store | spectraspace.app |
   | **Sandbox** | ✅ Runs in Apple sandbox | ❌ No sandbox restrictions |
   | **File access** | Must manually grant folder access via file picker | Full filesystem access without prompts |
   | **External drives** | Requires explicit permission each session | Automatic access |
   | **Whole disk scan** | Needs Full Disk Access permission in System Settings | Works with standard permissions |
   | **File deletion** | Cannot delete files in system-protected folders due to sandbox restrictions | Can delete files anywhere you have standard macOS permissions |
   | **Updates** | Automatic via App Store | Manual download or Sparkle auto-update (future) |
   | **Price** | `{pro_price_localized}` (one-time) | `{pro_price_localized}` (one-time) |
   | **Refund** | Via Apple (reportaproblem.apple.com) | 30-day no-questions-asked |
   | **Free tier** | ✅ Scan Home directory | ✅ Scan Home directory |

3. **"Why choose the direct download edition?" section:**
   - `editions_why_direct_title` — "Why download directly?"
   - Key benefits, each with an icon and explanation:
     - `editions_benefit_access` — "Unrestricted File Access" / "Scan any folder, drive, or your entire disk without needing to grant manual permissions through file pickers or System Settings."
     - `editions_benefit_drives` — "Seamless External Drive Support" / "Plug in a drive and scan it immediately. No sandbox bookmark expiry or re-permission prompts."
     - `editions_benefit_deletion` — "Delete Files Anywhere" / "The sandboxed App Store edition cannot delete files in system-protected folders. The direct download edition can delete files anywhere you have standard macOS permissions."
     - `editions_benefit_performance` — "Faster Scanning" / "Without sandbox overhead, SpectraSpace can traverse your filesystem more efficiently."
     - `editions_benefit_refund` — "30-Day Refund Policy" / "Not satisfied? Get a full refund within 30 days, no questions asked."

4. **"Already purchased on the App Store?" section:**
   - `editions_already_purchased` — "Already purchased Pro on the App Store?"
   - `editions_claim_desc` — "If you've already bought SpectraSpace Pro on the Mac App Store, you can claim a free license key for the direct download edition."
   - CTA button: `editions_claim_btn` — "Claim Your Free License Key" → links to `/claim`

5. **Bottom CTA:**
   - Primary: `btn_buy_direct` — "Buy Direct — {price}" → `checkout.spectraspace.app`
   - Secondary: "Get on App Store" → App Store link
   - Tertiary: `btn_download_free` — "Try Free" → DMG download link

**SEO metadata:**
- `editions_seo_title`: "App Store vs Direct Download — SpectraSpace"
- `editions_seo_desc`: "Compare SpectraSpace editions. The direct download version runs without macOS sandbox restrictions for unrestricted filesystem access."

Add to sitemap, add to `[lang]` localized routes, add to navigation (footer).

### 4.8 — New page: `website/app/(root)/claim/page.jsx`

**License key claim page for App Store purchasers migrating to the direct download edition.**

**Two entry paths:**
1. **Automatic (from app):** The UpgradeSuccessModal (Phase 3.3) opens `spectraspace.app/claim?txn={transactionId}` — the page reads the `txn` query parameter and pre-fills the Transaction ID field (read-only). User just enters their email and submits.
2. **Manual (from website):** User arrives at `/claim` without a query param. The page shows step-by-step instructions for finding their Transaction ID in Mac App Store → Purchase History.

**Content structure:**

1. **Header:**
   - Title: `claim_title` — "Claim Your Direct Download License"
   - Subtitle: `claim_subtitle`

2. **Context-aware instructions:**
   - If `?txn=` present: Shows `claim_auto_title` ("Your purchase has been verified") and `claim_auto_body` ("Your App Store transaction ID has been filled in automatically...")
   - If no `?txn=`: Shows `claim_manual_title` ("How to find your Transaction ID") with `claim_step_1` through `claim_step_4`

3. **Claim form:**
   - Input field: `claim_field_txn_label` ("App Store Transaction ID") — read-only when auto-filled, with `claim_auto_prefilled` hint
   - Input field: `claim_field_email_label` ("Email Address")
   - Submit button: `claim_submit` / `claim_verifying`
   - Success state: `claim_success_title`, `claim_success_body`, `claim_success_instructions` + DMG download button
   - Error states: Invalid transaction, already claimed, etc.

4. **The form POSTs to `/api/claim-license`** (see Phase 6.2)

**SEO metadata:**
- `claim_seo_title`: "Claim Your License Key — SpectraSpace"
- `claim_seo_desc`: "Claim a free direct download license key if you purchased SpectraSpace Pro on the Mac App Store."

Add to sitemap (low priority), add to `[lang]` localized routes. **Do NOT add to main navigation** — this is a utility page reached via the editions page and the in-app post-purchase hint.

> **Apple compliance note:** This page is on the website, not in the app. Apple's App Review Guidelines govern app content, not website content. The in-app post-purchase hint (Phase 3.3) links directly to `/claim?txn=...` for convenience. The `/claim` page is also discoverable from `/editions` and `/faq`.

---

## Phase 5: Lemon Squeezy Setup

Manual steps for the user:
1. Create Store: "SpectraSpace"
2. Create Product: "SpectraSpace Pro" — One-time payment, $9.99 USD
3. Enable License Key generation: activation limit = 10 (generous to avoid punishing paying customers), default UUID key format
4. Configure webhook endpoint: `https://spectraspace.app/api/webhooks/lemonsqueezy`
   - Subscribe to events: `order_refunded`, `license_key_created`
   - Set and save the signing secret
5. Configure custom checkout domain: `checkout.spectraspace.app`
   - Add CNAME record pointing to Lemon Squeezy's domain (per their docs)
6. Set checkout redirect URL: `https://spectraspace.app/thank-you`
7. Add refund policy text to product description: "30-day no-questions-asked refund policy"

**Provide to the developer after setup:**
- `LEMONSQUEEZY_API_KEY` (store API key)
- `LEMONSQUEEZY_WEBHOOK_SECRET` (webhook signing secret)
- Product ID / Store ID (for reference)

**Increasing activation limits per customer:**
When a customer emails asking for more activations, you can increase their individual limit in two ways:
1. **Dashboard**: Go to Lemon Squeezy Dashboard → License Keys → find the key → edit → increase `activation_limit`
2. **API**: `PATCH https://api.lemonsqueezy.com/v1/license-keys/{id}` with `{ "data": { "attributes": { "activation_limit": <new_limit> } } }` using your API key

This is a 30-second operation. The app will pick up the new limit on next revalidation (within 24h, or immediately if the user triggers a manual revalidation).

---

## Phase 6: Backend Webhook Handler (Vercel)

### 6.1 — New file: `website/app/api/webhooks/lemonsqueezy/route.js`

```javascript
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");

  // Verify webhook signature
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  const hmac = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  if (hmac !== signature) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody);
  const eventName = payload.meta.event_name;

  if (eventName === "order_refunded") {
    // Get the order ID, find associated license key, disable it
    const orderId = payload.data.id;

    // Call Lemon Squeezy API to find and disable the license key
    // GET /v1/license-keys?filter[order_id]={orderId}
    // Then PATCH /v1/license-keys/{id} with { status: "disabled" }

    const apiKey = process.env.LEMONSQUEEZY_API_KEY;

    // 1. Find license keys for this order
    const keysResponse = await fetch(
      `https://api.lemonsqueezy.com/v1/license-keys?filter[order_id]=${orderId}`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    );
    const keysData = await keysResponse.json();

    // 2. Disable each license key
    for (const key of keysData.data) {
      await fetch(`https://api.lemonsqueezy.com/v1/license-keys/${key.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/vnd.api+json",
        },
        body: JSON.stringify({
          data: {
            type: "license-keys",
            id: key.id,
            attributes: { disabled: true },
          },
        }),
      });
    }
  }

  return NextResponse.json({ received: true });
}
```

### 6.2 — New file: `website/app/api/claim-license/route.js`

API route for App Store purchasers to claim a free direct-download license key.

**Flow:**
1. Receive POST with `{ transactionId, email }`
2. Verify the transaction with Apple's App Store Server API:
   - Use the App Store Server API to look up the transaction by its ID
   - Verify the transaction is for app `6779937344` and product `com.wwarby.spectraspace.pro_lifetime`
   - Verify the transaction status is valid (not refunded)
3. Check for duplicate claims (store claimed transaction IDs in Vercel KV or a simple JSON/SQLite store)
4. Generate a license key. Two options:
   - **Option A (recommended)**: Generate an HMAC-SHA256 signed key locally. Format: `SPECTRA-{transactionId}-{hmac}`. The Rust backend can verify this offline by checking the HMAC signature. No Lemon Squeezy dependency.
   - **Option B**: Create a free order on Lemon Squeezy programmatically to generate a standard LS license key. More complex, but unifies all license keys under LS.
5. Return the license key to the user and optionally email it

```javascript
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(request) {
  const { transactionId, email } = await request.json();

  if (!transactionId || !email) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // 1. Verify with Apple App Store Server API
  //    Use JWT signed with AuthKey_H4THVVDRTA.p8
  //    GET https://api.storekit.itunes.apple.com/inApps/v1/transactions/{transactionId}
  //    Verify the JWS response, check bundleId and productId match

  // 2. Check for duplicate claims (e.g. Vercel KV)
  //    If already claimed, return the existing key

  // 3. Generate HMAC-signed license key
  const secret = process.env.LICENSE_HMAC_SECRET;
  const payload = `appstore:${transactionId}`;
  const hmac = crypto.createHmac("sha256", secret).update(payload).digest("hex").slice(0, 16);
  const licenseKey = `SPECTRA-${transactionId}-${hmac.toUpperCase()}`;

  // 4. Store the claim
  // 5. Return
  return NextResponse.json({ licenseKey, success: true });
}
```

**The Rust backend (`licensing.rs`) must also accept HMAC-signed keys:**
- If the key starts with `SPECTRA-`, validate it by recalculating the HMAC locally using the same secret
- This allows offline validation without calling any API
- The HMAC secret must be embedded in the Rust binary (compile-time env var or obfuscated constant)
- Add this as an alternative validation path alongside Lemon Squeezy API validation in `licensing.rs`

### 6.3 — Vercel Environment Variables
Add via Vercel dashboard or CLI:
- `LEMONSQUEEZY_API_KEY` — Store API key (for server-side API calls)
- `LEMONSQUEEZY_WEBHOOK_SECRET` — Webhook signing secret
- `LICENSE_HMAC_SECRET` — Secret for signing migration license keys
- `APPLE_STOREKIT_KEY` — App Store Server API key (same as `AuthKey_H4THVVDRTA.p8` content, for transaction verification)

---

## Phase 7: Build Pipeline Updates

### 7.1 — `scripts/package_dmg.sh`
- Rename output: `SpectraSpacePro_$VERSION.dmg` → `SpectraSpace_$VERSION.dmg` (it's freemium now)

### 7.2 — `scripts/upload_localizations.cjs`
- Update product ID: `com.wwarby.spectraspace.pro_annual` → `com.wwarby.spectraspace.pro_lifetime`
- Update display names: "SpectraSpace Pro Subscription" → "SpectraSpace Pro"
- Update descriptions (≤55 chars): Remove "annual"/"subscription" language

### 7.3 — `scripts/version_metadata_localizations.json`
- Update `description` and `promotionalText` in all 39+ locales — replace subscription language with one-time purchase

### 7.4 — New script: `scripts/publish_dmg.sh`
Script to upload signed+notarized DMG to GitHub Releases:
```bash
#!/bin/bash
set -euo pipefail
VERSION=$(node -p "require('./package.json').version")
DMG_PATH="src-tauri/target/release/bundle/dmg/SpectraSpace_${VERSION}.dmg"

# Generate checksum
shasum -a 256 "$DMG_PATH" > "${DMG_PATH}.sha256"

# Create GitHub release and upload
gh release create "v${VERSION}" \
  --title "SpectraSpace v${VERSION}" \
  --notes "SpectraSpace v${VERSION}" \
  "$DMG_PATH" \
  "${DMG_PATH}.sha256"
```

---

## Phase 8: Translation Updates (60 Locales)

All translation changes must be applied to all 60 locale files. Use the LLM for translation — never automated translation APIs.

### App translation keys to update (`src/locales/*.json`)

| Key | Old English | New English |
|---|---|---|
| `upgrade_button` | "Subscribe to Pro" | "Buy Pro" |
| `upgrade_desc` | "Unlock custom folder/drive scanning, duplicate finder, and graphic visualizers." | "Unlock custom folder/drive scanning, duplicate finder, and graphic visualizers. One-time purchase — yours forever." |
| `upgrade_success_desc` | "Thank you for upgrading! Custom folder selection and whole disk scanning are now unlocked." | "Thank you for purchasing SpectraSpace Pro! All features are now unlocked." |
| `err_purchase_failed` | "StoreKit purchase failed: {error}" | "Purchase failed: {error}" |
| `err_restore_failed` | "StoreKit restore failed: {error}" | "Restore failed: {error}" |

### New app translation keys (`src/locales/*.json`)

| Key | English Value | Notes |
|---|---|---|
| `enter_license_key` | "Enter License Key" | |
| `license_key_placeholder` | "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" | Same in all locales |
| `activate_license` | "Activate" | |
| `deactivate_license` | "Deactivate" | |
| `buy_license` | "Buy License" | |
| `license_activated` | "License activated successfully!" | |
| `license_deactivated` | "License deactivated." | |
| `license_invalid` | "Invalid license key. Please check and try again." | |
| `license_disabled` | "This license key has been disabled." | |
| `license_limit_reached` | "Activation limit reached. Deactivate another device first." | |
| `license_offline_grace` | "License validated offline. Will re-check when connected." | |
| `buy_pro_price` | "Buy Pro — {price}" | **Uses `{price}` interpolation placeholder.** In sandboxed mode, `{price}` is the StoreKit-provided localized price (e.g. "9,99 €"). In unsandboxed mode, `{price}` is "$9.99" (USD, since Lemon Squeezy is USD-only). |

### Website translation keys to update (`website/locales/*.json`)

| Key | Old English | New English | Notes |
|---|---|---|---|
| `table_header_pro` | "Pro Subscription" | "Pro Edition" | |
| `table_feat_pricing` | "Annual Pricing" | "Pricing" | |
| `pro_price_localized` | "$4.99/year" | *(generated by build script)* | **Do NOT manually set.** Generated by `scripts/generate_localized_prices.cjs` from Apple's price point data. E.g. "$9.99", "9,99 €", "¥1,500". |
| `table_price_pro_mobile_localized` | "$4.00/yr" | *(DELETE this key)* | No longer needed — use `pro_price_localized` for both desktop and mobile since there's no "/year" suffix. |
| `faq_q3_body` | "...Pro Subscription unlocks..." | "...Pro unlocks..." | |
| `faq_q6_title` | "Why is SpectraSpace a subscription model?" | "How much does SpectraSpace Pro cost?" | |
| `faq_q6_body` | (subscription justification) | "SpectraSpace Pro is a one-time purchase. Buy it once and own it forever — no subscriptions, no recurring charges. Available on the Mac App Store or directly from our website." | **No hardcoded price** — price-agnostic, or use `{price}` interpolation if the framework supports it. |
| `features_seo_desc` | "...Pro subscription" | "...Pro edition" | |
| `terms_sec_2_title` | "Subscriptions & Billing" | "Purchases & Billing" | |
| `terms_sec_2_body` | (subscription language) | "SpectraSpace Pro is available as a one-time purchase through the Apple Mac App Store or directly from our website via Lemon Squeezy. All Mac App Store transactions are processed by Apple. Website purchases are processed by Lemon Squeezy as our Merchant of Record." | |
| `terms_sec_3_body` | (Apple-only refund) | "For website purchases, we offer a 30-day no-questions-asked refund policy. Contact support@spectraspace.app to request a refund. For Mac App Store purchases, refunds are handled by Apple. Visit reportaproblem.apple.com to request a refund." | |
| `license_sec_2_body` | "...Pro Subscription unlocks..." | "...Pro unlocks..." | |
| `terms_seo_desc` | "...annual subscription terms, automatic billing renewals..." | "...one-time purchase terms, refund policy..." | |

### New website translation keys (`website/locales/*.json`)

| Key | English Value | Notes |
|---|---|---|
| `faq_q11_title` | "What is the difference between the App Store and direct download versions?" | |
| `faq_q11_body` | "The Mac App Store version runs in Apple's sandbox for extra security. The direct download version runs without sandbox restrictions, giving SpectraSpace fuller access to your filesystem. Both versions have the same features and Pro upgrade." | |
| `faq_q12_title` | "What is your refund policy?" | |
| `faq_q12_body` | "We offer a 30-day no-questions-asked refund policy for purchases made through our website. For Mac App Store purchases, refunds are handled by Apple at reportaproblem.apple.com." | |
| `faq_q13_title` | "Can I use SpectraSpace on multiple Macs?" | |
| `faq_q13_body` | "License keys purchased from our website can be activated on up to 10 Macs. If you need more, just email support@spectraspace.app and we'll increase your limit. You can also deactivate a license from one machine and activate it on another at any time." | |
| `faq_q14_title` | "I bought SpectraSpace Pro on the App Store. Can I switch to the direct download version?" | |
| `faq_q14_body` | "Yes! If you've purchased Pro on the Mac App Store, you can claim a free license key for the direct download edition. Visit spectraspace.app/claim to get started." | |
| `btn_buy_direct` | "Buy Direct — {price}" | **Uses `{price}` interpolation** — value comes from `pro_price_localized` in that locale. |
| `btn_download_free` | "Download Free" | |
| `thank_you_title` | "Thank you for purchasing SpectraSpace Pro!" | |
| `thank_you_body` | "Your license key has been sent to your email." | |
| `thank_you_instructions` | "Download SpectraSpace, install it, and enter your license key to unlock all Pro features." | |
| `thank_you_seo_title` | "Thank You — SpectraSpace" | |
| `thank_you_seo_desc` | "Thank you for purchasing SpectraSpace Pro. Download the app and enter your license key to unlock all features." | |
| `editions_title` | "Choose Your Edition" | |
| `editions_subtitle` | "SpectraSpace is available in two editions. Both include the same powerful features — choose the one that works best for you." | |
| `editions_why_direct_title` | "Why download directly?" | |
| `editions_benefit_access` | "Unrestricted File Access" | |
| `editions_benefit_access_desc` | "Scan any folder, drive, or your entire disk without needing to grant manual permissions through file pickers or System Settings." | |
| `editions_benefit_drives` | "Seamless External Drive Support" | |
| `editions_benefit_drives_desc` | "Plug in a drive and scan it immediately. No sandbox bookmark expiry or re-permission prompts." | |
| `editions_benefit_performance` | "Faster Scanning" | |
| `editions_benefit_performance_desc` | "Without sandbox overhead, SpectraSpace can traverse your filesystem more efficiently." | |
| `editions_benefit_deletion` | "Delete Files Anywhere" | |
| `editions_benefit_deletion_desc` | "The sandboxed App Store edition cannot delete files in system-protected folders. The direct download edition can delete files anywhere you have standard macOS permissions." | |
| `editions_benefit_refund` | "30-Day Refund Policy" | |
| `editions_benefit_refund_desc` | "Not satisfied? Get a full refund within 30 days, no questions asked." | |
| `editions_already_purchased` | "Already purchased Pro on the App Store?" | |
| `editions_claim_desc` | "If you've already bought SpectraSpace Pro on the Mac App Store, you can claim a free license key for the direct download edition." | |
| `editions_claim_btn` | "Claim Your Free License Key" | |
| `editions_seo_title` | "App Store vs Direct Download — SpectraSpace" | |
| `editions_seo_desc` | "Compare SpectraSpace editions. The direct download version runs without macOS sandbox restrictions for unrestricted filesystem access." | |
| `claim_title` | "Claim Your Direct Download License" | |
| `claim_subtitle` | "If you've purchased SpectraSpace Pro on the Mac App Store, you can get a free license key for the direct download edition." | |
| `claim_step_1` | "Open the Mac App Store app" | |
| `claim_step_2` | "Go to your account → Purchase History" | |
| `claim_step_3` | "Find your SpectraSpace purchase and copy the Order ID" | |
| `claim_step_4` | "Paste it below to claim your license key" | |
| `claim_submit` | "Claim License Key" | |
| `claim_seo_title` | "Claim Your License Key — SpectraSpace" | |
| `claim_seo_desc` | "Claim a free direct download license key if you purchased SpectraSpace Pro on the Mac App Store." | |

### Localized prices for `pro_price_localized`

**These values are generated by `scripts/generate_localized_prices.cjs` — do NOT set manually.**

The script fetches Apple's price points for the `com.wwarby.spectraspace.pro_lifetime` IAP via the App Store Connect API and writes formatted prices into each locale JSON. Examples of generated values:
- `en.json`: `"$9.99"`
- `ja.json`: `"¥1,500"`
- `ko.json`: `"₩14,000"`
- `de.json`: `"9,99 €"`
- `da.json`: `"109,00 kr"`
- `sv.json`: `"119,00 kr"`

Run the script after creating the IAP product in App Store Connect, and re-run whenever Apple adjusts price equalization.

---

## Opportunistic Bug Fixes

Apply these while working in the relevant files:

1. **FAQ Schema broken** — `website/app/route-helpers.js` `getFAQSchema()` (L277-302): Uses `faq_q_${i}` / `faq_a_${i}` but actual keys are `faq_q${i}_title` / `faq_q${i}_body`. Fix the key format and increase loop from 10 to 14.
2. **AggregateOffer schema** — Same file `getSoftwareApplicationSchema()`: Flatten to direct `Offer` array per project rules.
3. **Mobile price discrepancy** — `table_price_pro_mobile_localized` = "$4.00/yr" vs "$4.99/year". Fixed by deleting this key entirely and using `pro_price_localized` (generated per-locale by the build script) for both desktop and mobile.
4. **Cargo.toml version** — `0.1.19` → `0.1.45` to match tauri.conf.json and package.json.

---

## Dependency Graph

```
Phase 1 (StoreKit) ──────────┐
                              ├── Phase 3 (Frontend) ── Phase 8 (Translations)
Phase 2 (License Rust) ──────┘
Phase 4 (Website + Editions + Claim pages) ─────────── Phase 8 (Translations)
Phase 5 (LS Setup - manual) ── Phase 6 (Webhook + Claim API)
Phase 7 (Build Pipeline) ── depends on Phase 2
```

Phases 1, 2, 4 can proceed in parallel. Phase 3 depends on 1+2. Phase 6 needs LS API key/secret from Phase 5 and also needs the HMAC secret for claim endpoint. Phase 8 (translations) is last — needs finalized English copy from Phases 3+4.

### FAQ schema update
Increase FAQ loop count from 10 to **14** (was 13 before the migration FAQ was added).

---

## Verification Checklist

- [ ] `npm run test` — unit tests pass
- [ ] `npm run test:functional` — functional tests pass
- [ ] `npm run lint` — no lint errors
- [ ] App Store build (`deploy_testflight.sh`): free tier works, non-consumable IAP purchase works in TestFlight sandbox
- [ ] DMG build (`package_dmg.sh`): freemium mode works (home dir only), license key entry/activation/deactivation works
- [ ] Lemon Squeezy test purchase → license key delivered → activates in DMG build
- [ ] Test refund in LS dashboard → webhook fires → key disabled → app shows "license disabled" on next revalidation
- [ ] Offline: activate → disconnect → app works for 7 days → degrades to free after TTL
- [ ] Website: all pricing copy correct in English + spot-check 3-4 other locales
- [ ] Google Rich Results Test on spectraspace.app, /features, /faq — all schemas valid
- [ ] `npm --prefix website run lint` — website lint passes
