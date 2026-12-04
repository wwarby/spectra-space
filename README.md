# SpectraSpace

A disk space visualiser for macOS. Scan your home folder, any folder or the whole disk, then explore what is using the space as columns, a list, a treemap or a sunburst. It can also find duplicate files. Your files stay on your Mac: the only network request the app makes is to GitHub, to check for a new version.

> [!WARNING]
> **Use SpectraSpace at your own risk.** It comes with no warranty of any kind. It moves files to the Trash when you ask it to, and its author accepts no responsibility for any loss of data, however it happens. Keep a backup, such as Time Machine.

Website: [spectraspace.wwarby.com](https://spectraspace.wwarby.com)

![Sunburst view](screenshots/en-US/scan_results_sunburst.png)

## Install

[Download the DMG](https://github.com/wwarby/spectra-space/releases/latest/download/SpectraSpace.dmg) (or see the [latest release](https://github.com/wwarby/spectra-space/releases/latest)) and drag SpectraSpace to Applications. The build is for Apple silicon Macs.

The app isn't notarised by Apple, so macOS blocks it the first time. Try to open it once, then go to **System Settings > Privacy & Security**, scroll down and click **Open Anyway**. If macOS says the app is damaged, run:

```bash
xattr -dr com.apple.quarantine /Applications/SpectraSpace.app
```

To let a scan see protected folders such as Mail and Messages, add SpectraSpace under **System Settings > Privacy & Security > Full Disk Access**. You will need to do this again after each update, because each build has a different signature.

## Updates

SpectraSpace checks GitHub for a new version a few seconds after it starts. If there is one, it downloads and installs it in the background, checks its signature, and offers to restart. You can also choose **SpectraSpace > Check for Updates…**. Versions before 2026.12.2 can't update themselves: download the DMG again once.

## Build

You need [Node.js](https://nodejs.org), a current stable [Rust](https://rustup.rs) and the Xcode command line tools.

```bash
npm install
npm run tauri dev    # run the app with hot reload
npm run dist         # build the app and DMG into src-tauri/target/release/bundle
```

## Test

```bash
npm test             # unit tests
npm run test:coverage
npm run test:e2e     # browser tests (first time: npx playwright install chromium)
npm run lint
cd src-tauri && cargo test
```

## Release

Bump the version in `package.json` and `src-tauri/Cargo.toml`, merge to `main`, then from an up-to-date `main` run:

```bash
scripts/release.sh "What changed"
```

It builds the app, signs the update with the key stored in the login Keychain as *SpectraSpace update signing key*, and creates the GitHub release with `SpectraSpace.dmg`, the update (`SpectraSpace.app.tar.gz`) and the update feed (`latest.json`). Installed copies read the feed from the latest release, so nothing else needs publishing. Keep a copy of the key somewhere safe: without it, installed copies can't be updated.

## Layout

- `src`: React user interface, with translations in `src/locales`
- `src-tauri`: Rust file scanner and macOS integration, built with [Tauri](https://tauri.app)
- `e2e`: Playwright tests that run the interface against mocked data
- `docs`: the website

Bug reports and pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). The software is provided as is, without warranty of any kind, and the author is not liable for any damage or loss of data arising from its use. In plain English: you use SpectraSpace entirely at your own risk, and its author accepts no responsibility for any loss of data, however it happens. Keep a backup.
