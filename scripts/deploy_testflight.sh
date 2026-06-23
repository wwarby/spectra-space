#!/bin/bash
set -e

# Configuration
PROVISIONING_PROFILE_PATH="$(pwd)/credentials/SpectraSpace_App_Store.provisionprofile"
API_KEY_ID="H4THVVDRTA"
API_ISSUER_ID="69a6de6e-53e0-47e3-e053-5b8c7c11a4d1"
SIGNING_IDENTITY="3rd Party Mac Developer Application: William Warby (57KPKGV2SY)"

echo "=== 1. Checking Provisioning Profile ==="
if [ ! -f "$PROVISIONING_PROFILE_PATH" ]; then
  echo "Error: Provisioning profile not found at $PROVISIONING_PROFILE_PATH"
  exit 1
fi
echo "Found provisioning profile."

echo "=== 2. Setting Environment Variables ==="
export PATH="/Users/wwarby/.rustup/toolchains/stable-aarch64-apple-darwin/bin:$PATH"
export MACOSX_DEPLOYMENT_TARGET="12.0"
export APPLE_SIGNING_IDENTITY="$SIGNING_IDENTITY"
export APPLE_PROVISIONING_PROFILE="$PROVISIONING_PROFILE_PATH"
export TAURI_SIGNING_IDENTITY="$SIGNING_IDENTITY"

echo "=== 3. Cleaning and Installing Dependencies ==="
npm install

echo "=== 4. Building the Tauri App (Signed .app) ==="
node scripts/strip_version_suffix.cjs
trap 'node scripts/restore_version_suffix.cjs' EXIT
OVERRIDE_CONFIG='{
  "bundle": {
    "createUpdaterArtifacts": false
  },
  "plugins": {
    "updater": {
      "active": false
    }
  }
}'
npx tauri build --config "$OVERRIDE_CONFIG"
node scripts/restore_version_suffix.cjs
trap - EXIT

echo "=== 5. Packaging into Signed .pkg (App Store format) ==="
INSTALLER_SIGNING_IDENTITY="3rd Party Mac Developer Installer: William Warby (57KPKGV2SY)"
APP_PATH="src-tauri/target/release/bundle/macos/SpectraSpace.app"
PKG_PATH="src-tauri/target/release/bundle/macos/SpectraSpace.pkg"

if [ ! -d "$APP_PATH" ]; then
  # Check for universal or other release paths just in case
  APP_PATH=$(find src-tauri/target -name "SpectraSpace.app" -path "*/bundle/macos/*" | head -n 1)
fi

if [ -z "$APP_PATH" ] || [ ! -d "$APP_PATH" ]; then
  echo "Error: Built .app not found!"
  exit 1
fi
echo "Found app bundle at: $APP_PATH"

xcrun productbuild --sign "$INSTALLER_SIGNING_IDENTITY" \
  --component "$APP_PATH" /Applications \
  "$PKG_PATH"

if [ ! -f "$PKG_PATH" ]; then
  echo "Error: Failed to create signed .pkg installer!"
  exit 1
fi
echo "Successfully created signed installer package: $PKG_PATH"

echo "=== 6. Validating App with App Store Connect ==="
xcrun altool --validate-app \
  -f "$PKG_PATH" \
  -t osx \
  --apiKey "$API_KEY_ID" \
  --apiIssuer "$API_ISSUER_ID"

echo "=== 7. Uploading App to TestFlight ==="
xcrun altool --upload-app \
  -f "$PKG_PATH" \
  -t osx \
  --apiKey "$API_KEY_ID" \
  --apiIssuer "$API_ISSUER_ID"

echo "=== Success: App uploaded to TestFlight! ==="
