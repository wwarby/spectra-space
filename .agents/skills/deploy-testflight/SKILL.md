---
name: deploy-testflight
description: How to build, sign, validate, and upload the SpectraSpace Tauri application to TestFlight.
---

# Deploy SpectraSpace to TestFlight

Execute the deployment script whenever a Pull Request (PR) that touches the app codebase is merged into `main`.

## Policy & Trigger Rules
- **PR Stage**: ALWAYS ask the user once for permission to commit, push, create a PR, merge, and deploy to TestFlight in a single question.
- **Unified Execution**: If the user approves (e.g. says "yes"), execute all of these actions sequentially at once without asking for permission again. If they want to skip any parts, they will specify them.
- **Version Bump**: Ensure the version is bumped and matched in `src-tauri/tauri.conf.json` and `package.json` before raising the PR. Run `npm install --package-lock-only` to sync `package-lock.json`, and ensure both lock and package files are staged and committed together.

## Prerequisites
1. Ensure the App Store Connect credentials, certificates, and provisioning profile are set up in `credentials/`.
2. Ensure the version matches the desired target in `src-tauri/tauri.conf.json` and `package.json`.

## Steps
Run the shell deployment script from the project root:

```bash
./scripts/deploy_testflight.sh
```

The script will:
1. Verify the provisioning profile at `credentials/SpectraSpace_App_Store.provisionprofile`.
2. Build the production Tauri app bundle (signed `.app`).
3. Package the app into a signed `.pkg` installer package using `productbuild`.
4. Validate the package with App Store Connect using `altool --validate-app`.
5. Upload the package to TestFlight using `altool --upload-app`.
