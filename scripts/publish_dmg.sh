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
