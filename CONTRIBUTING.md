# Contributing

SpectraSpace is a hobby project, so replies may be slow. Bug reports, ideas and pull requests are welcome.

The README explains how to build and test. Before opening a pull request, run:

```bash
npm run lint
npm test
npm run test:e2e
cd src-tauri && cargo fmt --check && cargo clippy --all-targets && cargo test
```

- Add tests for what you change.
- Put every interface string in all the files in `src/locales`, translated. A test checks this.
- The app collects nothing, and its only network request is the update check against GitHub releases. Please keep it that way.

Contributions are released under the [MIT licence](LICENSE).
