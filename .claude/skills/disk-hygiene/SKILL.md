---
name: disk-hygiene
description: Measure and free the disk space SpectraSpace uses (Cargo target, old DMGs, test reports, scratch files, the app's WebKit caches). Use when William says "clean up this project", asks to free disk space or how much space the project takes, or at the end of a big task such as a release build, a full test run or a screenshot sweep.
---

# Disk hygiene

SpectraSpace is a Tauri 2 app: Cargo builds into `src-tauri/target`, Vite into `dist`, and the tests write `coverage`, `e2e-report`, `e2e-results.json` and `test-results`. There's no Xcode project, so no DerivedData or simulators. `scripts/clean.sh` knows every path the project owns; let it do the measuring and deleting rather than running `rm` on your own.

1. **Dry run.** From the project root, run `scripts/clean.sh`. It lists the biggest folders, what the project keeps outside the checkout, each item it would delete with its size, and the free space left. It deletes nothing.
   - It keeps the latest app, update and DMG of each Cargo profile, and only lists Cargo's compiled crates (`build`, `deps`, `.fingerprint`) when given `--deep`, because the next build then compiles everything again. Suggest `--deep` when that cache is over about 2 GB and no build is planned soon.
   - "Worth a look" items are never deleted by the script. Delete one only if William names it, with `rm -rf` on the exact path the script printed.
   - If it lists builds, dev servers or test runners running in this project, ask William whether to wait or stop them. Don't kill them yourself.
2. **Confirm.** Show William the list and the total, and wait for his go-ahead. Skip this only if he said "just do it" or similar.
3. **Delete.** Run `scripts/clean.sh --apply`, with `--deep` if agreed. It refuses while a build of this project is running, shuts down any booted simulator named "SpectraSpace …", and prints the space freed and the free space left.
4. **Report** the space freed and the free space left on the disk, in one or two lines.

Never clear shared caches (`~/.cargo`, `~/.npm`, `~/Library/Caches/ms-playwright`), other projects' folders or simulators, or anything in `~/Library/WebKit` or `~/Library/Application Support` (that's the app's saved data, not cache).
