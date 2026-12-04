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
# The update signing key is in the login Keychain as "SpectraSpace update signing key".
# Usage: scripts/release.sh [notes]
set -euo pipefail
cd "$(dirname "$0")/.."

REPO=wwarby/spectra-space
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
if gh release view "$TAG" --repo "$REPO" >/dev/null 2>&1; then
  echo "$TAG is already released. Bump the version first." >&2
  exit 1
fi

TAURI_SIGNING_PRIVATE_KEY=$(security find-generic-password -s "SpectraSpace update signing key" -w)
export TAURI_SIGNING_PRIVATE_KEY
export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
npm run dist

BUNDLE=src-tauri/target/release/bundle
OUT=$(mktemp -d)
cp "$BUNDLE/dmg/SpectraSpace_${VERSION}_aarch64.dmg" "$OUT/SpectraSpace.dmg"
cp "$BUNDLE/macos/SpectraSpace.app.tar.gz" "$OUT/SpectraSpace.app.tar.gz"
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
rm -rf "$OUT"
echo "Released $TAG"
