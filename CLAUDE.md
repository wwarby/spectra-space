# SpectraSpace

A hobby macOS disk visualiser (Tauri 2, React, Rust), maintained with as little effort as possible. Keep it simple: no telemetry, accounts or payments. The only network access is the built-in updater, which reads `latest.json` from the latest GitHub release.

- The README covers building and testing.
- The version lives in `package.json` (`tauri.conf.json` reads it); keep `src-tauri/Cargo.toml` in step. Versions are year.month.n.
- Every interface string goes in all 60 files in `src/locales`, translated. `src/app_i18n.test.js` enforces this.
- To release: bump the version, merge to `main`, then run `scripts/release.sh` (see the README). It signs the app with the Developer ID certificate, notarises the app and DMG with the App Store Connect key in `private_keys/`, signs the update with the key in the login Keychain and uploads `SpectraSpace.dmg` (the website links to it directly), the signed update and `latest.json`. Never commit the signing key.
- `docs/` is the website, plain HTML, CSS and JS with no build. GitHub Pages serves it from `main` at spectraspace.wwarby.com. When you change `site.css` or `site.js`, bump the `?v=` on their links in `index.html` so browsers drop the cached copy.
