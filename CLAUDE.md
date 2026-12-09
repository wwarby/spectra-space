# SpectraSpace

A hobby macOS disk visualiser (Tauri 2, React, Rust), maintained with as little effort as possible. Keep it simple: no telemetry, accounts or payments. The only network access is the built-in updater, which reads `latest.json` from the latest GitHub release.

- The README covers building and testing.
- The version lives in `package.json` (`tauri.conf.json` reads it); keep `src-tauri/Cargo.toml` in step. Versions are year.month.n.
- Every interface string goes in all 60 files in `src/locales`, translated. `src/app_i18n.test.js` enforces this.
- To release: bump the version, merge to `main`, then run `scripts/release.sh` (see the README). It signs the app with the Developer ID certificate, notarises the app and DMG with the App Store Connect key in `private_keys/`, signs the update with the key in the login Keychain and uploads `SpectraSpace.dmg` (the website links to it directly), the signed update and `latest.json`. Never commit the signing key.
- `docs/` is the website, plain HTML, CSS and JS with no build. GitHub Pages serves it from `main` at spectraspace.wwarby.com. When you change `site.css` or `site.js`, bump the `?v=` on their links in `index.html` so browsers drop the cached copy.

## Disk hygiene

The generic rules, the end-of-task clean-up and the `scripts/clean.sh` contract are in the `disk-hygiene` skill (`.claude/skills/`, copied from the shared config). Specific to SpectraSpace:

- Cargo builds into `src-tauri/target` (`debug` for `npm run tauri dev` and `cargo test`, `release` for `npm run dist`) and Vite into `dist`. Never set `CARGO_TARGET_DIR` or `--target-dir`.
- There's no Xcode project, so no DerivedData and no simulators. If that changes, name simulators "SpectraSpace …".
- `scripts/clean.sh` keeps the latest app, update and DMG of each Cargo profile, and removes `dist`, test reports, `scratch/` contents (except anything holding patches, `.env` files or git checkouts) and any `$TMPDIR/spectraspace-release.*` folder a failed release left (not one whose release is still running). `--deep` also clears Cargo's compiled crates and `node_modules`: worth it when they're over about 2 GB and no build is planned soon. `scripts/clean.test.js` runs it in a sandbox; extend both when a tool adds new output.
- Never delete anything in `~/Library/WebKit` or `~/Library/Application Support` for the app: that's its saved data, not cache.

## Shared context

Synced from wwarby/claude-config @ 31c4d10 on 2026-12-09. Items marked `<!-- shared: ... -->` are copies, condensed to what applies here: change them upstream (`learn-from-conversation` skill), not here. The project rules above override them.

- Sync again (`sync-shared-context` skill) when the date above is more than a week old, or when William asks.
- At the end of each piece of work, commit global lessons back with `learn-from-conversation`.
- Copied skills in `.claude/skills/`: `disk-hygiene`, `visual-qa`, `learn-from-conversation`, `sync-shared-context`.
- Not applicable to this hobby open-source app: store listings and screenshots, telemetry, sales and pricing, a support address (GitHub issues are the support channel).

## Shared rules

<!-- shared: wwarby/claude-config CLAUDE.md#standards @ 11605c7 -->
### Standards

- Tests are part of every change, never a separate task. Test first: write the failing test, then the code. Aim for close to 100% unit coverage plus repeatable integration and functional tests that check real behaviour, not implementation details. Close gaps when you see them, without being asked.
- Look at what you build. After any UI or site change, run it, screenshot it, fix what looks wrong before calling it done (`visual-qa` skill).
- Translate with the model itself, never a machine-translation API, preserving tone of voice. Only truly untranslatable terms (brand names, proper nouns, standard acronyms) may stay identical in every locale.
- Releases: bug fixes ship without asking once you're confident the bug is identified and fixed; a release with new features needs William's go-ahead.
- Dependencies stay current. When one can't be upgraded, record why in this file under "Pinned dependencies", and recheck next time.
- No ads, ever. Never mention AI or Claude in the app, the website or release notes.

<!-- shared: wwarby/claude-config CLAUDE.md#code @ 11605c7 -->
### Code

- William never reads the code. Write for the next agent: clear names, small focused modules, tests that pin down behaviour, and this file kept current.
- Diff size doesn't matter. Don't stop to check in because a change grew.
- Search before building: reuse what the repo and its dependencies already have before writing a helper or adding a dependency.
- Comments only for a non-obvious why. Commit messages: imperative subject; the body says why.

<!-- shared: wwarby/claude-config CLAUDE.md#git-and-pull-requests @ 11605c7 -->
### Git and pull requests

- Work on a branch cut from the latest base (`git fetch` first) and land it through a pull request. One PR per idea, even when several things are asked for in one message.
- PR descriptions are for agents: what changed, why, how it was verified. Terse but complete.
- Merge your own PRs as soon as they're ready and checks pass (squash, delete the branch). Never ask William to merge, approve or review.
- Before merging, deal with every review thread, bots such as Copilot included: fix what's real or reply why not, then resolve it. Re-check after each push. If no review comes, merge anyway.
- Several PRs into the same base: merge one at a time, updating the rest from the base and re-running checks in between.
- Ask first only before something destructive or irreversible: force-pushing, rewriting the base branch's history, discarding uncommitted work, deleting a branch with unmerged work, dropping data.

<!-- shared: wwarby/claude-config CLAUDE.md#deleting-files @ 11605c7 -->
### Deleting files

- Never delete permanently on the MacBook (`rm`, `rmdir`, `unlink`, `find -delete`, `git clean -f` and the like): use `trash <file>…`. A hook blocks these in Bash; never work around it.
- Trash only files you created yourself, named one by one, after looking at each: never a folder, a wildcard or a git-tracked file.
- `scripts/clean.sh` is the sanctioned way to remove this repo's build output. A test deletes only what it created, inside its own temp sandbox.

<!-- shared: wwarby/claude-config CLAUDE.md#disk-space @ 11605c7 -->
### Disk space

- The MacBook is small and shared by every project. At the end of any task that built, tested or generated files on it, run `scripts/clean.sh --apply` without asking.
- Before a large build or a full test run on the Mac, check `df -h /System/Volumes/Data`. Under 30 GB free: stop and tell William.

<!-- shared: wwarby/claude-config CLAUDE.md#autonomy @ 11605c7 -->
### Autonomy

- Prefer cloud sessions; use the MacBook only for steps that need it (Tauri builds, signing, notarising, releases).
- Work in parallel when a task splits into independent units.
- Proceed without asking for routine actions: reading, running tests, branching, committing, pushing, opening and merging PRs. Stop only for the destructive actions above and for genuine decisions only William can make.

<!-- shared: wwarby/claude-config CLAUDE.md#communication @ 11605c7 -->
### Communication

- Be concise: the shortest response that fully answers. Prose for explanations, bullets for genuine lists.
- Don't silently absorb contradictions: surface the conflict and ask before overwriting.
- Push back when William is wrong. When you don't know, say so; verify identifiers against the real source before stating them.
- Proof over speculation, and never report work as done that isn't in the commits.
