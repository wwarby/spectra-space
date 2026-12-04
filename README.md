# SpectraSpace

A disk space visualiser for macOS. Scan your home folder, any folder or the whole disk, then explore what is using the space as columns, a list, a treemap or a sunburst. It can also find duplicate files. Everything stays on your Mac: the app makes no network requests.

Website: [spectraspace.wwarby.com](https://spectraspace.wwarby.com)

![Sunburst view](screenshots/en-US/scan_results_sunburst.png)

## Install

[Download the DMG](https://github.com/wwarby/spectra-space/releases/latest/download/SpectraSpace.dmg) (or see the [latest release](https://github.com/wwarby/spectra-space/releases/latest)) and drag SpectraSpace to Applications. The build is for Apple silicon Macs.

The app isn't notarised by Apple, so macOS blocks it the first time. Try to open it once, then go to **System Settings > Privacy & Security**, scroll down and click **Open Anyway**. If macOS says the app is damaged, run:

```bash
xattr -dr com.apple.quarantine /Applications/SpectraSpace.app
```

To let a scan see protected folders such as Mail and Messages, add SpectraSpace under **System Settings > Privacy & Security > Full Disk Access**. You will need to do this again after installing a new version, because each build has a different signature.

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

## Layout

- `src`: React user interface, with translations in `src/locales`
- `src-tauri`: Rust file scanner and macOS integration, built with [Tauri](https://tauri.app)
- `e2e`: Playwright tests that run the interface against mocked data
- `docs`: the website

Bug reports and pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE)
