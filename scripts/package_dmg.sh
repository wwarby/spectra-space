#!/bin/bash
set -e

# Default configuration for private distribution
SIGNING_IDENTITY="Developer ID Application: William Warby (57KPKGV2SY)"
API_KEY_ID="H4THVVDRTA"
API_ISSUER_ID="69a6de6e-53e0-47e3-e053-5b8c7c11a4d1"
API_KEY_PATH="${API_KEY_PATH:-}" # Optional: Path to AuthKey_<key-id>.p8 file if notarizing

echo "=== 1. Checking Keychain for Developer ID Certificate ==="
if security find-identity -v -p codesigning | grep -q "$SIGNING_IDENTITY"; then
  echo "Found signing identity: $SIGNING_IDENTITY"
else
  echo "Warning: '$SIGNING_IDENTITY' not found in your Keychain."
  echo "If you have a different identity, set it via APPLE_SIGNING_IDENTITY."
  if [ -n "$APPLE_SIGNING_IDENTITY" ]; then
    SIGNING_IDENTITY="$APPLE_SIGNING_IDENTITY"
    echo "Using custom identity: $SIGNING_IDENTITY"
  else
    echo "Proceeding with ad-hoc signing (app won't be notarizable)."
    SIGNING_IDENTITY="-"
  fi
fi

echo "=== 2. Setting Environment Variables ==="
export PATH="/Users/wwarby/.rustup/toolchains/stable-aarch64-apple-darwin/bin:$PATH"
export MACOSX_DEPLOYMENT_TARGET="12.0"
export APPLE_SIGNING_IDENTITY="$SIGNING_IDENTITY"
export CI=true
export CI=true

# Export Tauri updater signing private key if available
if [ -f "private_keys/tauri_updater.key" ]; then
  export TAURI_SIGNING_PRIVATE_KEY=$(cat private_keys/tauri_updater.key)
  export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
  echo "✓ Exported TAURI_SIGNING_PRIVATE_KEY and set empty password"
else
  echo "⚠️ Warning: private_keys/tauri_updater.key not found. Updater signature will not be generated!"
fi

# Disable App Store provisioning profile since this is a Developer ID build
OVERRIDE_CONFIG='{
  "bundle": {
    "macOS": {
      "signingIdentity": "'"$SIGNING_IDENTITY"'",
      "files": null,
      "entitlements": "Entitlements.mac.plist"
    }
  }
}'

echo "=== 3. Building the Tauri App (Signed .dmg and updater .app) ==="
# We bundle both DMG and APP targets to generate updater artifacts
npx tauri build --bundles dmg,app --config "$OVERRIDE_CONFIG"

echo "=== 4. Locating Built DMG ==="
DMG_PATH=$(find src-tauri/target -name "*.dmg" -path "*/bundle/dmg/*" | head -n 1)

if [ -z "$DMG_PATH" ] || [ ! -f "$DMG_PATH" ]; then
  echo "Error: Built .dmg not found!"
  exit 1
fi
echo "Found DMG at: $DMG_PATH"

VERSION=$(node -p "require('./package.json').version")
echo "=== Renaming DMG to SpectraSpace_$VERSION.dmg ==="
DMG_DIR=$(dirname "$DMG_PATH")
NEW_DMG_PATH="$DMG_DIR/SpectraSpace_$VERSION.dmg"
mv "$DMG_PATH" "$NEW_DMG_PATH"
DMG_PATH="$NEW_DMG_PATH"
echo "Renamed DMG is at: $DMG_PATH"

if [ "$SIGNING_IDENTITY" != "-" ]; then
  echo "=== 5. Codesigning the DMG Container ==="
  codesign --force --sign "$SIGNING_IDENTITY" --timestamp "$DMG_PATH"
  echo "DMG successfully signed."

  # Check if notarization is possible
  if [ -n "$API_KEY_PATH" ] && [ -f "$API_KEY_PATH" ]; then
    echo "=== 6. Notarizing the DMG ==="
    xcrun notarytool submit "$DMG_PATH" \
      --key-id "$API_KEY_ID" \
      --issuer "$API_ISSUER_ID" \
      --key "$API_KEY_PATH" \
      --wait

    echo "=== 7. Stapling Notarization Ticket to DMG ==="
    xcrun stapler staple "$DMG_PATH"
    echo "DMG successfully notarized and stapled."
  else
    echo "=== 6. Skipping Notarization ==="
    echo "To notarize, specify API_KEY_PATH pointing to your App Store Connect API private key (.p8)."
  fi
else
  echo "=== 5. Skipping DMG signing and notarization (using ad-hoc signing) ==="
fi

echo "=== Success: Packaged DMG for private distribution: ==="
echo "$DMG_PATH"
