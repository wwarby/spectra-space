#!/bin/bash

# Vercel Ignored Build Step Script
# Determines if the current commit should be built.
# Exit 1 = Proceed with build
# Exit 0 = Cancel / Skip build

echo "Vercel Git Commit Ref: $VERCEL_GIT_COMMIT_REF"

if [[ "$VERCEL_GIT_COMMIT_REF" == "main" ]]; then
  echo "✓ - Current branch is 'main'. Proceeding with production build."
  exit 1
else
  echo "🛑 - Current branch is '$VERCEL_GIT_COMMIT_REF' (non-main). Skipping preview build."
  exit 0
fi
