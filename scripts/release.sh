#!/bin/bash
# Builds, signs and publishes a release on GitHub.
#
# Run it from a clean checkout of main after bumping the version. It uploads:
# - SpectraSpace.dmg, which the website and README link to
# - SpectraSpace.app.tar.gz, the signed update that installed copies download
# - latest.json, the update feed that installed copies check
# Installed copies read releases/latest/download/latest.json, so publishing the
# release is all it takes to offer the update.
#
# The app and DMG are signed with the Developer ID certificate in the login Keychain
# and notarised by Apple, so they open without a Gatekeeper warning. Notarisation uses
# the App Store Connect API key in private_keys/ (git ignores that folder).
# The update signing key is in the login Keychain as "SpectraSpace update signing key".
# Usage: scripts/release.sh [notes]
set -euo pipefail
cd "$(dirname "$0")/.."

REPO=wwarby/spectra-space
SIGNING_IDENTITY="Developer ID Application: William Warby (57KPKGV2SY)"
API_KEY_ID=H4THVVDRTA
API_ISSUER=69a6de6e-53e0-47e3-e053-5b8c7c11a4d1
API_KEY_PATH="$PWD/private_keys/AuthKey_$API_KEY_ID.p8"
VERSION=$(node -p 'require("./package.json").version')
TAG="v$VERSION"
NOTES=${1:-}

if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or stash your changes first." >&2
  exit 1
fi
git fetch -q origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  echo "Check out main and pull, so the release is built from what's on GitHub." >&2
  exit 1
fi
if grep -q "^version = \"$VERSION\"" src-tauri/Cargo.toml; then :; else
  echo "src-tauri/Cargo.toml doesn't match package.json version $VERSION." >&2
  exit 1
fi
if ! security find-identity -v -p codesigning | grep -q "$SIGNING_IDENTITY"; then
  echo "The certificate \"$SIGNING_IDENTITY\" isn't in the Keychain." >&2
  exit 1
fi
if [ ! -f "$API_KEY_PATH" ]; then
  echo "The notarisation key $API_KEY_PATH is missing." >&2
  exit 1
fi
if gh release view "$TAG" --repo "$REPO" >/dev/null 2>&1; then
  echo "$TAG is already released. Bump the version first." >&2
  exit 1
fi

TAURI_SIGNING_PRIVATE_KEY=$(security find-generic-password -s "SpectraSpace update signing key" -w)
export TAURI_SIGNING_PRIVATE_KEY
export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
# Tauri signs with these, then notarises and staples the app before packing the DMG and update
export APPLE_SIGNING_IDENTITY="$SIGNING_IDENTITY"
export APPLE_API_KEY="$API_KEY_ID"
export APPLE_API_ISSUER="$API_ISSUER"
export APPLE_API_KEY_PATH="$API_KEY_PATH"
npm run dist

BUNDLE=src-tauri/target/release/bundle
# The languages macOS shows for the app, and its translated permission prompt
if [ ! -f "$BUNDLE/macos/SpectraSpace.app/Contents/Resources/de.lproj/InfoPlist.strings" ]; then
  echo "The app was built without its .lproj folders (bundle.resources in tauri.conf.json)." >&2
  exit 1
fi
# Named so scripts/clean.sh can find one a failed run leaves behind
OUT=$(mktemp -d "${TMPDIR:-/tmp}/spectraspace-release.XXXXXX")
trap 'rm -rf "$OUT"' EXIT
echo $$ > "$OUT/release.pid"
cp "$BUNDLE/dmg/SpectraSpace_${VERSION}_aarch64.dmg" "$OUT/SpectraSpace.dmg"
cp "$BUNDLE/macos/SpectraSpace.app.tar.gz" "$OUT/SpectraSpace.app.tar.gz"

# Notarise and staple the DMG too, then check Gatekeeper accepts both
codesign --force --timestamp --sign "$SIGNING_IDENTITY" "$OUT/SpectraSpace.dmg"
xcrun notarytool submit "$OUT/SpectraSpace.dmg" --key "$API_KEY_PATH" --key-id "$API_KEY_ID" \
  --issuer "$API_ISSUER" --wait | tee "$OUT/notary.log"
grep -q "status: Accepted" "$OUT/notary.log"
xcrun stapler staple "$OUT/SpectraSpace.dmg"
spctl --assess --type execute --verbose "$BUNDLE/macos/SpectraSpace.app"
spctl --assess --type open --context context:primary-signature --verbose "$OUT/SpectraSpace.dmg"
node -e '
const fs = require("fs");
const [version, sigFile, out, notes] = process.argv.slice(1);
const feed = {
  version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: {
    "darwin-aarch64": {
      signature: fs.readFileSync(sigFile, "utf8").trim(),
      url: `https://github.com/wwarby/spectra-space/releases/download/v${version}/SpectraSpace.app.tar.gz`,
    },
  },
};
fs.writeFileSync(out, JSON.stringify(feed, null, 2) + "\n");
' "$VERSION" "$BUNDLE/macos/SpectraSpace.app.tar.gz.sig" "$OUT/latest.json" "$NOTES"

if [ -n "$NOTES" ]; then
  NOTE_ARGS=(--notes "$NOTES")
else
  NOTE_ARGS=(--generate-notes)
fi
gh release create "$TAG" --repo "$REPO" --target "$(git rev-parse HEAD)" \
  --title "SpectraSpace $VERSION" "${NOTE_ARGS[@]}" \
  "$OUT/SpectraSpace.dmg" "$OUT/SpectraSpace.app.tar.gz" "$OUT/latest.json"
echo "Released $TAG"
