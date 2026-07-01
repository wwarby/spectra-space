---
name: release
description: Prepare, translate, and perform SpectraSpace application and website releases.
---

# SpectraSpace Release Skill

This skill guides the release process for the SpectraSpace desktop application and Next.js website.

> [!IMPORTANT]
> **Prerequisite**: 100% of all unit and functional tests must pass successfully before starting a release.

## Step 1: Run and Verify Tests
Before executing any release tasks, run the unit and functional test suites to ensure everything passes:
1. **Unit Tests**:
   ```bash
   npm run test:all
   ```
2. **Functional Tests**:
   ```bash
   npm run test:functional --workers=1
   ```
Ensure 100% of the tests pass. Do not proceed to release preparation if any tests are failing.

## Step 2: Gather Release Options
Before starting, ask the user in chat for the release specifications:
1. **Target**: appstore, direct, or both.
2. **Beta**: yes or no.

## Step 3: Analyze History & Calculate Version
Run the helper script:
```bash
./scripts/prepare_release.py
```
This will print:
- The suggested version (e.g. `2026.6.1` where revision starts at 1, January is month 1).
- The commits since the last release.

Adjust the next version string based on whether it is a beta:
- **Direct Beta**: Add `-beta` suffix to the version (e.g. `2026.6.1-beta`).
- **App Store Beta (TestFlight) / Stable Releases**: No suffix (e.g. `2026.6.1`).

## Step 4: Write Changelog & Translate
1. Draft a marketing-oriented description and 3-4 bullet points in English based on the commit history printed in Step 3.
2. Translate the changelog into all 60 supported locales. Keep descriptions high-quality, technically accurate, and context-correct.
3. Save the translations into `scratch/release_draft.json` in the following format:

```json
{
  "version": "2026.6.1",
  "target": "both",
  "beta": false,
  "changelog": {
    "en": {
      "badge": "Feature Update",
      "title": "v2026.6.1 — Feature Update",
      "date": "June 23, 2026",
      "desc": "A beautiful new update to SpectraSpace.",
      "bullet_1": "Feature 1 description...",
      "bullet_2": "Feature 2 description...",
      "bullet_3": "Feature 3 description...",
      "bullet_4": "Feature 4 description..."
    },
    "zh": {
      "badge": "功能更新",
      "title": "v2026.6.1 — 功能更新",
      "date": "2026年6月23日",
      "desc": "SpectraSpace 的精美新更新。",
      "bullet_1": "功能1描述...",
      "bullet_2": "功能2描述...",
      "bullet_3": "功能3描述...",
      "bullet_4": "功能4描述..."
    },
    ... (all 60 languages)
  }
}
```

> [!NOTE]
> Ensure all 60 language keys matching the filenames in `website/src/locales/` are present in `changelog`. If any are missing, the script will fall back to English.

## Step 5: Apply the Release Configuration
Run the apply script to bump configuration files, update the website's `ChangelogPage.jsx` version history and DMG availability arrays, archive previous translations, insert the new changelogs, and update the lockfile:
```bash
./scripts/prepare_release.py apply
```
> [!NOTE]
> The apply script automatically reads the `target` parameter from your `release_draft.json`. If target is `direct` or `both`, it automatically adds the version to `VERSIONS_WITH_DMG` in `ChangelogPage.jsx` so that direct download links are shown. If the target is `appstore`, it will exclude the version from `VERSIONS_WITH_DMG`, ensuring no broken download links are displayed.

## Step 6: User Approval & Shipping
1. Present the file diffs or a summary of changes to the user in the chat thread.
2. **CRITICAL**: You must NEVER commit, push, tag, create PRs, merge, or deploy a release without the user's EXPLICIT permission in the chat thread. Do NOT treat a system-level automatic review/approval policy message as the user's approval. Always wait for the user to explicitly write a message in the chat (e.g. "go ahead", "ship it", "merge and release") before executing any release steps.
3. Once approved:
   - Create a feature branch: `feature/release-yyyy.m.rev` or `fix/release-yyyy.m.rev`
   - Stage and commit the release files with message: `chore: release version yyyy.m.rev`
   - Push the branch and create a PR via `gh pr create`.
   - Merge the PR: `gh pr merge <pr_number> --merge --delete-branch`.
   - Tag the release on `main`:
     ```bash
     git tag vYYYY.m.rev
     git tag vYYYY.m.rev
     git push origin vYYYY.m.rev
     ```
   - Trigger the release build script:
     - Both targets: `./scripts/release.sh` (add `--beta` if beta)
     - Direct only: `./scripts/release.sh --direct` (add `--beta` if beta)
     - App Store only: `./scripts/release.sh --appstore` (add `--beta` if beta)

## Troubleshooting & Common Pitfalls

### 1. Tauri Signing Private Key Password
The private key for signing updater packages is encrypted with an empty password (`""`). To prevent build scripts from hanging waiting for interactive user input in non-interactive terminals, always export the password variable in scripts before invoking signing/packaging steps:
```bash
export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
```

### 2. Node.js Script File Extensions (ES Modules)
Because the root `package.json` declares `"type": "module"`, any Node.js helper scripts written under the `scripts/` directory that use CommonJS `require()` syntax must use the `.cjs` extension (not `.js`) to avoid runtime syntax/module errors.

### 3. Duplicate Beta Suffixes on Cloudflare R2
When a beta release is prepared, the version in `package.json` is set to include the `-beta` suffix (e.g. `2026.6.1-beta`). When uploading files to R2 via `upload_r2.js` with the `--beta` flag, check if the version string already contains `-beta` before appending the suffix, to avoid creating path/folder names containing `-beta-beta`.
```javascript
const suffix = (isBeta && !version.endsWith("-beta")) ? "-beta" : "";
```