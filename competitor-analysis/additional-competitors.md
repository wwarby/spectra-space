# Additional Competitors (Brief Profiles)

This file covers competitors that are strategically relevant but don't warrant full individual profiles.

---

## GUI Apps — Mac App Store

### DiskVisualizer
- **Price:** Paid (MAS) | **Viz:** Treemap with 3D effects | **Developer:** Denis Poledna
- Unique for 3D visual effects on treemaps. File extension statistics.

### Disk Map
- **Price:** $4.99 (MAS) | **Viz:** Treemap | **Developer:** FIPLAB Ltd
- Part of FIPLAB's utility suite (also makes Disk Doctor). Treemap with compression/delete actions.

### Disk Diag
- **Price:** Freemium (1 GB/month free) | **Viz:** Dashboard gauge | **Developer:** Rocky Sand Studio
- Quick automated junk cleaning. Menu bar CPU/memory/disk gauge. Not a deep analyzer.

### Disk Doctor
- **Price:** ~$3.99 (MAS) | **Viz:** List/category | **Developer:** FIPLAB Ltd
- Budget junk cleaner. Scans caches, logs, browser data, large files >100MB.

### Clean Space
- **Price:** Free/Freemium (MAS) | **Viz:** Sunburst | **Developer:** Simon Chivers
- Simple sunburst analyzer with review-before-delete workflow.

### AmSo Sunburst Disk Space Mapper
- **Price:** Paid (MAS) | **Viz:** Sunburst + Cascade | **Developer:** AmsterdamSoft
- Built-in duplicate detection combined with sunburst visualization.

### DelightDisk
- **Price:** Free (MAS) | **Viz:** Sunburst | **Developer:** Systweak Software
- Multi-drive support. Systweak has mixed reputation in Mac community.

### DreamDisk
- **Price:** Paid (MAS) | **Viz:** Visual navigation | **Developer:** Brainsync AS
- Rust-powered scanning. Drag-and-drop "junkyard" deletion. Privacy-focused.

### Cleaner One Pro
- **Price:** Freemium/Sub (MAS) | **Viz:** Disk map visual | **Developer:** Trend Micro
- Backed by major security company. Disk map + duplicate finder + big file scanner.

### SpaceLens-Disk
- **Price:** Paid (MAS) | **Viz:** Treemap | **Developer:** Independent
- Not to be confused with CleanMyMac's Space Lens feature. Standalone treemap + duplicate finder.

### Tidy Up 6
- **Price:** Paid (MAS) | **Viz:** List (duplicates) | **Developer:** Hyperbolic Software
- Power-user duplicate finder with extreme configurability.

### MaCleaner Pro
- **Price:** Paid (MAS) | **Viz:** List/category | **Developer:** Everyday Tools, LLC
- Cache/log removal, duplicate finder, app uninstaller.

### iStatistica Pro
- **Price:** Paid (MAS) | **Viz:** Dashboard/Monitor | **Developer:** ImageTasks Inc
- System monitor with disk usage as part of broader monitoring suite.

### Disk Expert
- **Price:** Paid | **Viz:** Visual + lists | **Developer:** Nektony
- Large file/folder identification. Part of Nektony ecosystem.

---

## GUI Apps — Direct Download Only

### Sensei → See [sensei.md](sensei.md)

### BuhoCleaner (DrBuho)
- **Price:** ~$18/yr or $26–97 lifetime | **Developer:** Dr. Buho
- Aggressively priced all-in-one cleaner. Frequent discount deals on StackSocial.

### DissectMac
- **Price:** Free/Freemium | **Viz:** Treemap | **Developer:** Independent
- App uninstaller + orphan detection + real-time monitoring. Privacy-first.

### OverClean
- **Price:** Free preview | **Viz:** Charts | **Developer:** Independent
- 26+ file type categories. Developer-focused (node_modules, Xcode detection). Analysis-only (no auto-delete).

### MacKeeper ⚠️
- **Price:** ~$11/month sub | **Developer:** Clario
- Controversial history. Includes VPN, antivirus, ID theft monitoring. Many experts consider it unnecessary.

### CCleaner for Mac
- **Price:** Free / ~$45/yr Pro | **Developer:** Gen Digital (Piriform)
- Well-known Windows port. Straightforward cache/log cleaner. No disk visualization.

### Apeaksoft Mac Cleaner
- **Price:** Paid | **Developer:** Apeaksoft
- Dashboard-style junk cleaner. Competes with more established tools.

---

## Open-Source GUI Apps (GitHub)

### SquirrelDisk → See [squirreldisk.md](squirreldisk.md) ⚠️ Same tech stack (Tauri+Rust)

### MacDirStat (Swift version)
- SwiftUI native sunburst with SHA-256 duplicate detection and haptic feedback. macOS 14+.

### MacDirStat (Rust version)
- Rust-based WinDirStat-style treemap with cushion shading.

### SpaceRadar
- Electron-based. **Three visualization modes:** Sunburst, Treemap, AND Flamegraph.

### DiskPilot
- Electron-based cross-platform treemap. Hardlink deduplication for accurate sizes.

### Spacie
- SwiftUI native. Both sunburst AND treemap views. Smart cleanup plugins for Xcode/Docker.

### ClearDisk
- SwiftUI menu bar app. Targets 60+ developer cache directories. Risk level labels.

### MacSift
- SwiftUI cleanup utility. Groups files by owning application. Dry-run by default.

---

## CLI Tools

### duf (~15K stars, Go)
- Modern `df` replacement. Shows partition/volume usage in colorful tables. NOT a directory analyzer — complementary.

### diskonaut (~3.1K stars, Rust)
- **Terminal treemap** — unique visual approach. Live scanning, interactive deletion.

### erdtree (~2.6K stars, Rust)
- `du` + `tree` + `find` hybrid. .gitignore aware. Multi-threaded.

### gdu (~2.1K stars, Go)
- SSD-optimized ncdu replacement. Very fast parallel scanning.

### diskus (~1.2K stars, Rust)
- Minimal `du -sh` replacement. By the creator of `fd`, `bat`, `hyperfine`. Fastest possible total size calculation.

### disky (Rust, new)
- macOS APFS-native. **Snapshot diffing** between scans. Growth trend analysis.

### Aster (Go, new)
- macOS-focused TUI with Vim keybindings. Reveal in Finder, Open in default app, Move to Trash.

### Mole (Go + Shell)
- Comprehensive CLI system maintenance. Deep cleaning, uninstaller, disk analysis, system monitoring.

### Gargantua
- YAML-driven rules for cleanup. Graded safety levels. Local MCP server for AI agent integration.

### spacemap (Rust, new)
- File categorization by type/size/age. **BLAKE3 progressive duplicate detection**. JSON export.

---

## Ecosystem / Adjacent Tools

### AppCleaner (FreeMacSoft) → See [appcleaner.md](appcleaner.md)
### DevCleaner for Xcode → See [devcleaner.md](devcleaner.md)
### OnyX (Titanium Software)
- Legendary free maintenance utility since 2003. Cache purging, Spotlight rebuilding, hidden macOS settings.
### Cocktail
- $19/macOS version. S.M.A.R.T. health, journaling, cache/log cleaning.
### iStat Menus (Bjango)
- ~$12–29. Menu bar system monitor with disk I/O, S.M.A.R.T., custom low-space alerts. Also on Setapp.
### Stats (open source)
- Free Swift menu bar monitor. Disk capacity, read/write speeds, S.M.A.R.T. <1% CPU.
### Pearcleaner (open source, paused)
- Modern AppCleaner alternative. Orphan detection, Sentinel trash monitor, Homebrew manager.
### ForkLift (BinaryNights)
- Dual-pane file manager. $20. Supports SFTP, cloud drives. Not an analyzer but helps manage large files.
