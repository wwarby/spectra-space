#!/bin/bash
set -e

# Central release orchestrator script for SpectraSpace
# Automates:
#   1. Checking credentials for R2 and App Store Connect
#   2. Building, signing, and notarizing the Direct DMG (if direct targeted)
#   3. Uploading the Direct DMG to Cloudflare R2 CDN (if direct targeted)
#   4. Packaging and uploading the App Store version to TestFlight (if appstore targeted)

echo "=================================================="
echo "🚀 Starting SpectraSpace Release Process"
echo "=================================================="

# Parse args
BETA_FLAG=""
if [[ "$*" == *"--beta"* ]]; then
  BETA_FLAG="--beta"
  echo "⚠️  Flagged as BETA release!"
fi

RUN_DIRECT=true
RUN_APPSTORE=true

if [[ "$*" == *"--direct"* ]]; then
  RUN_DIRECT=true
  RUN_APPSTORE=false
  echo "📦 Target: DIRECT only"
elif [[ "$*" == *"--appstore"* ]]; then
  RUN_DIRECT=false
  RUN_APPSTORE=true
  echo "📦 Target: APPSTORE only"
elif [[ "$*" == *"--both"* ]]; then
  RUN_DIRECT=true
  RUN_APPSTORE=true
  echo "📦 Target: BOTH Direct and App Store"
fi

if [ "$RUN_DIRECT" = true ]; then
  # 1. Verify Cloudflare R2 Credentials
  echo "Checking R2 credentials..."
  if [ -z "${R2_BUCKET_NAME:-}" ] || [ -z "${R2_ACCOUNT_ID:-}" ] || [ -z "${R2_ACCESS_KEY_ID:-}" ] || [ -z "${R2_SECRET_ACCESS_KEY:-}" ]; then
    echo "Error: Missing Cloudflare R2 environment variables."
    echo "Please set R2_BUCKET_NAME, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY."
    exit 1
  fi
  echo "✓ R2 credentials present."

  # 2. Package and Notarize Direct DMG
  echo -e "\n--- Step 1: Packaging Direct DMG ---"
  if [ ! -f "scripts/package_dmg.sh" ]; then
    echo "Error: scripts/package_dmg.sh not found."
    exit 1
  fi
  chmod +x scripts/package_dmg.sh
  ./scripts/package_dmg.sh

  # 3. Upload DMG to Cloudflare R2 CDN
  echo -e "\n--- Step 2: Uploading DMG to Cloudflare R2 CDN ---"
  node scripts/upload_r2.js $BETA_FLAG
fi

if [ "$RUN_APPSTORE" = true ]; then
  # 4. Package and Deploy to App Store TestFlight
  echo -e "\n--- Step 3: Packaging and Deploying App Store build to TestFlight ---"
  if [ ! -f "scripts/deploy_testflight.sh" ]; then
    echo "Error: scripts/deploy_testflight.sh not found."
    exit 1
  fi
  chmod +x scripts/deploy_testflight.sh
  ./scripts/deploy_testflight.sh
fi

echo -e "\n=================================================="
echo "🎉 Release process completed successfully!"
echo "=================================================="
