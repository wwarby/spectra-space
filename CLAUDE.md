# SpectraSpace

A hobby macOS disk visualiser (Tauri 2, React, Rust), maintained with as little effort as possible. Keep it simple: no telemetry, accounts, payments, updater or network access.

- The README covers building and testing.
- The version lives in `package.json` (`tauri.conf.json` reads it); keep `src-tauri/Cargo.toml` in step. Versions are year.month.n.
- Every interface string goes in all 60 files in `src/locales`, translated. `src/app_i18n.test.js` enforces this.
- To release: bump the version, run `npm run dist`, then create a GitHub release tagged `v<version>` with the DMG renamed to `SpectraSpace.dmg`, which the website links to directly.
- `docs/` is the website, plain HTML, CSS and JS with no build. GitHub Pages serves it from `main` at spectraspace.wwarby.com. When you change `site.css` or `site.js`, bump the `?v=` on their links in `index.html` so browsers drop the cached copy.
