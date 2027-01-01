# SpectraSpace

A hobby macOS disk visualiser (Tauri 2, React, Rust), maintained with as little effort as possible. Keep it simple: no telemetry, accounts or payments. The app's only network access is the built-in updater, which reads `latest.json` from the latest GitHub release; it has no analytics. The website sends anonymous usage events to William's own analytics Worker: events in `docs/analytics.md`, wording and opt-out in `docs/privacy.html`.

Phase: live

- The README covers building and testing.
- The version lives in `package.json` (`tauri.conf.json` reads it); keep `src-tauri/Cargo.toml` in step. Versions are year.month.n.
- Every interface string goes in all 60 files in `src/locales`, translated. `src/app_i18n.test.js` enforces this.
- Not applicable to this hobby open-source app: store listings and screenshots, telemetry, sales and pricing, a support address (GitHub issues are the support channel).
- To release: bump the version, merge to `main`, then run `scripts/release.sh` (see the README). It signs the app with the Developer ID certificate, notarises the app and DMG with the App Store Connect key in `private_keys/`, signs the update with the key in the login Keychain and uploads `SpectraSpace.dmg` (the website links to it directly), the signed update and `latest.json`. Never commit the signing key.
- `docs/` is the website, plain HTML, CSS and JS with no build. Cloudflare serves it from `main` at spectraspace.unreasonablypopular.com (`cloudflare/`). When you change `site.css` or `site.js`, bump the `?v=` on their links in `index.html` so browsers drop the cached copy.

## Disk hygiene

The generic rules, the end-of-task clean-up and the `scripts/clean.sh` contract are in the shared `disk-hygiene` skill (`skills/disk-hygiene/SKILL.md` in `wwarby/claude-config`). Specific to SpectraSpace:

- Cargo builds into `src-tauri/target` (`debug` for `npm run tauri dev` and `cargo test`, `release` for `npm run dist`) and Vite into `dist`. Never set `CARGO_TARGET_DIR` or `--target-dir`.
- There's no Xcode project, so no DerivedData and no simulators. If that changes, name simulators "SpectraSpace …".
- `scripts/clean.sh` keeps the latest app, update and DMG of each Cargo profile, and removes `dist`, test reports, `scratch/` contents (except anything holding patches, `.env` files or git checkouts) and any `$TMPDIR/spectraspace-release.*` folder a failed release left (not one whose release is still running). It also removes `~/claude-tmp/spectra-space-*` folders and the same build output and reports inside `.worktrees/*/` (their `node_modules` with `--deep`), skipping anything written to in the last hour; the worktrees themselves are only listed. `--deep` also clears Cargo's compiled crates and `node_modules`: worth it when they're over about 2 GB and no build is planned soon. `scripts/clean.test.js` runs it in a sandbox; extend both when a tool adds new output.
- Never delete anything in `~/Library/WebKit` or `~/Library/Application Support` for the app: that's its saved data, not cache.
