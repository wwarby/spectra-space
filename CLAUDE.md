# SpectraSpace

A hobby macOS disk visualiser (Tauri 2, React, Rust), maintained with as little effort as possible. Keep it simple: no telemetry, accounts or payments. The only network access is the built-in updater, which reads `latest.json` from the latest GitHub release.

- The README covers building and testing.
- The version lives in `package.json` (`tauri.conf.json` reads it); keep `src-tauri/Cargo.toml` in step. Versions are year.month.n.
- Every interface string goes in all 60 files in `src/locales`, translated. `src/app_i18n.test.js` enforces this.
- To release: bump the version, merge to `main`, then run `scripts/release.sh` (see the README). It signs the app with the Developer ID certificate, notarises the app and DMG with the App Store Connect key in `private_keys/`, signs the update with the key in the login Keychain and uploads `SpectraSpace.dmg` (the website links to it directly), the signed update and `latest.json`. Never commit the signing key.
- `docs/` is the website, plain HTML, CSS and JS with no build. GitHub Pages serves it from `main` at spectraspace.wwarby.com. When you change `site.css` or `site.js`, bump the `?v=` on their links in `index.html` so browsers drop the cached copy.

## Disk hygiene

William's MacBook has limited storage shared by many projects, so keep this project's footprint small.

- Build output has one home: Cargo builds into `src-tauri/target` (`debug` for `npm run tauri dev` and `cargo test`, `release` for `npm run dist`) and Vite into `dist`. Never set `CARGO_TARGET_DIR` or `--target-dir`, and never make a second build folder per task, branch, PR or experiment. If one is truly needed, delete it when the task is done.
- There's no Xcode project, so no DerivedData and no simulators. If that changes, reuse existing simulators, give any new one a name starting "SpectraSpace ", shut down every simulator you boot (`xcrun simctl shutdown <udid>`), and never delete simulators or runtimes this project didn't create: they're shared by all projects.
- `~/.cargo`, `~/.npm` and Playwright's browsers in `~/Library/Caches/ms-playwright` are shared by all projects: never clear them.
- Temporary files (tarballs, transfer bundles, screenshot sweeps, logs, patch exports) go in `scratch/`, which git ignores, and get deleted at the end of the task unless William asked to keep them.
- Before a large build (`npm run dist`, a release), a full test run (`npm run test:e2e`, `cargo test`) or a screenshot sweep, check free space with `df -h /System/Volumes/Data`. If less than 30 GB is free, stop and tell William before continuing.
- Never delete source code, uncommitted work, patches holding unsaved changes, or anything you're not certain is regenerable. When in doubt, list it and ask.
- To clean up, use the disk-hygiene skill ("clean up this project"). It runs `scripts/clean.sh`, a dry run unless given `--apply`.
