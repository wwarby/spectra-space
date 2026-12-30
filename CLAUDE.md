# SpectraSpace

A hobby macOS disk visualiser (Tauri 2, React, Rust), maintained with as little effort as possible. Keep it simple: no telemetry, accounts or payments. The app's only network access is the built-in updater, which reads `latest.json` from the latest GitHub release; it has no analytics. The website sends anonymous usage events to William's own analytics Worker: events in `docs/analytics.md`, wording and opt-out in `docs/privacy.html`.

Phase: live

- The README covers building and testing.
- The version lives in `package.json` (`tauri.conf.json` reads it); keep `src-tauri/Cargo.toml` in step. Versions are year.month.n.
- Every interface string goes in all 60 files in `src/locales`, translated. `src/app_i18n.test.js` enforces this. `src/languages.json` is the one list of languages (the in-app picker and the Rust menu read it). The menu bar's text comes from the locale files through `menuLabels()` and `update_menu_language`; its English is repeated in `menu.rs` for the moment before the interface loads.
- The app follows the system language (`src-tauri/src/language.rs` passes the system's list to the web view) until someone picks one, in the menu bar or on the welcome screen. macOS also needs each language in `src-tauri/Info.plist` and its permission prompt in `src-tauri/lproj` (same text as `finder_permission`); tests keep them in step.
- Arabic, Hebrew and Urdu mirror the layout: use logical CSS (`margin-inline-start`, `text-align: start`) and `logicalArrow()` for left and right keys. Paths stay left to right.
- Not applicable to this hobby open-source app: store listings and screenshots, telemetry, sales and pricing, a support address (GitHub issues are the support channel).
- To release: bump the version, merge to `main`, then run `scripts/release.sh` (see the README). It signs the app with the Developer ID certificate, notarises the app and DMG with the App Store Connect key in `private_keys/`, signs the update with the key in the login Keychain and uploads `SpectraSpace.dmg` (the website links to it directly), the signed update and `latest.json`. Never commit the signing key.
- `docs/` is the website: plain Jekyll, built by GitHub Pages from `main` at spectraspace.wwarby.com, in the app's 60 languages. Text is in `docs/_data/i18n/<code>.json` (a changed string changes in all 60), pages in `docs/_layouts`, and `docs/<code>/` holds only front matter. English is at the root; first visits go to the browser's language and a picked one is kept in `localStorage.lang`. `scripts/site.test.js` checks it. When you change `site.css` or `site.js`, bump the `?v=` on their links in `_layouts/base.html` and `404.html`. In Liquid, `{{ x | replace: "{name}", y }}` breaks on the `}`: use `assign`. To preview: `gem install jekyll`, then `jekyll serve -s docs`.

## Disk hygiene

The generic rules, the end-of-task clean-up and the `scripts/clean.sh` contract are in the shared `disk-hygiene` skill (`skills/disk-hygiene/SKILL.md` in `wwarby/claude-config`). Specific to SpectraSpace:

- Cargo builds into `src-tauri/target` (`debug` for `npm run tauri dev` and `cargo test`, `release` for `npm run dist`) and Vite into `dist`. Never set `CARGO_TARGET_DIR` or `--target-dir`.
- There's no Xcode project, so no DerivedData and no simulators. If that changes, name simulators "SpectraSpace …".
- `scripts/clean.sh` keeps the latest app, update and DMG of each Cargo profile, and removes `dist`, test reports, `scratch/` contents (except anything holding patches, `.env` files or git checkouts) and any `$TMPDIR/spectraspace-release.*` folder a failed release left (not one whose release is still running). It also removes `~/claude-tmp/spectra-space-*` folders and the same build output and reports inside `.worktrees/*/` (their `node_modules` with `--deep`), skipping anything written to in the last hour; the worktrees themselves are only listed. `--deep` also clears Cargo's compiled crates and `node_modules`: worth it when they're over about 2 GB and no build is planned soon. `scripts/clean.test.js` runs it in a sandbox; extend both when a tool adds new output.
- Never delete anything in `~/Library/WebKit` or `~/Library/Application Support` for the app: that's its saved data, not cache.
