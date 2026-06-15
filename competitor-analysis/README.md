# SpectraSpace Competitive Landscape Analysis

> **Prepared:** June 2026
> **Subject:** SpectraSpace — macOS Disk Space Visualizer & Inspector
> **Scope:** Exhaustive analysis of competing macOS disk space analysis, visualization, and storage management tools

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [SpectraSpace Feature Baseline](#spectraspace-feature-baseline)
3. [Market Segmentation](#market-segmentation)
4. [Comprehensive Competitor Index](#comprehensive-competitor-index)
5. [Master Feature Comparison Table](#master-feature-comparison-table)
6. [Pricing Comparison](#pricing-comparison)
7. [Localization Comparison](#localization-comparison)
8. [Visualization Approach Analysis](#visualization-approach-analysis)
9. [Distribution & Platform Strategy](#distribution--platform-strategy)
10. [SEO & Content Marketing Landscape](#seo--content-marketing-landscape)
11. [Competitive Gaps & Opportunities for SpectraSpace](#competitive-gaps--opportunities-for-spectraspace)
12. [Threat Assessment](#threat-assessment)
13. [Strategic Recommendations](#strategic-recommendations)
14. [Individual Competitor Profiles](#individual-competitor-profiles)

---

## Executive Summary

The macOS disk space analyzer market contains approximately **75+ identifiable products** ranging from polished commercial apps to open-source CLI utilities, including ~30 GUI apps (Mac App Store and direct download), ~25 CLI/TUI tools, and ~20 adjacent ecosystem tools (cleaners, uninstallers, monitors). The market is **mature but fragmented**, with no single tool satisfying all user segments. DaisyDisk dominates the premium visualization tier, CleanMyMac dominates the all-in-one suite category, and ncdu/dua-cli dominate the developer CLI space.

### Critical Discoveries

1. **SquirrelDisk uses the exact same Tauri+Rust stack** as SpectraSpace — the most directly comparable open-source competitor.
2. **disc/nsider offers 4 visualization modes for ~$1** — sunburst, concentric arcs, bar chart, and treemap — the best value proposition in the entire market.
3. **DiskSight has a Developer Edition** that scans 31 categories of developer clutter (node_modules, Xcode, Docker, etc.) — the most developer-focused tool in the market.
4. **Gargantua uses YAML-driven rules** with graded safety levels and an MCP server for AI agent integration — showing where the market might go next.
5. **DreamDisk on the MAS is also Rust-powered** — further validating that Rust backends are becoming the standard for performance-critical disk tools.
6. **ClearDisk targets 60+ developer cache directories** from a menu bar — there's a significant niche here.

**SpectraSpace's unique positioning** — a Tauri-based (Rust backend + React frontend) native app with 60 language localizations, column-based navigation, file-type distribution breakdown, and a freemium model on the Mac App Store — gives it several distinct advantages that no other single competitor matches:

1. **60 languages** — No competitor comes close. DaisyDisk has ~17, GrandPerspective has 11, most have 1.
2. **Rust-powered scanning** — Native performance rivaling CLI tools while delivering a polished GUI.
3. **File-type categorization** with color-coded distribution bar chart — a unique analytical lens.
4. **Column-view navigation** — Familiar macOS Finder-like drill-down rather than abstract charts.
5. **Mac App Store native** with proper sandboxing, StoreKit IAP, and provisioning profile.

However, SpectraSpace currently **lacks** sunburst/treemap visualizations (the industry-expected visual), duplicate file detection, and system-junk-cleaning features that many competitors offer.

---

## SpectraSpace Feature Baseline

Based on analysis of the codebase (`src/App.jsx`, `src-tauri/src/`):

| Feature | Status |
|:---|:---|
| **Backend** | Rust (Tauri v2) — native scanning |
| **Frontend** | React + Vite + CSS Modules |
| **Visualization** | Column view (Finder-style) + stacked bar chart (file type distribution) |
| **File-type categorization** | Media, Document, Archive, Code, System, Other |
| **Languages** | 60 locales |
| **Scan targets** | Home directory (Free), Custom folder (Pro), Whole disk (Pro) |
| **File operations** | Move to Trash, Reveal in Finder, QuickLook preview, Copy path, Open item |
| **Pricing model** | Freemium — Free tier (home scan only), Pro via StoreKit IAP |
| **App Store** | Yes — Mac App Store with proper sandboxing |
| **Telemetry** | Sentry (error tracking + usage metrics) |
| **Min macOS** | 12.0 (Monterey) |
| **Duplicate finder** | ❌ Not implemented |
| **Sunburst/treemap** | ❌ Not implemented |
| **Cache/junk cleaning** | ❌ Not implemented |
| **Menu bar widget** | ❌ Not implemented |
| **Scheduled scans** | ❌ Not implemented |

---

## Market Segmentation

The competitive landscape breaks into **five distinct segments**:

### Tier 1: Premium Visual Analyzers
Apps whose primary selling point is beautiful, interactive disk visualization.

| App | Viz Type | Price | MAS |
|:---|:---|:---|:---|
| DaisyDisk | Sunburst | $9.99 | ✅ |
| SpectraSpace | Column + Bar | Freemium | ✅ |
| Storage Peek | Treemap | $2.99 | ✅ |

### Tier 2: All-in-One System Suites
Broad system cleaners that include disk analysis as one module among many.

| App | Viz Type | Price | MAS |
|:---|:---|:---|:---|
| CleanMyMac | Bubble/Sunburst ("Space Lens") | ~$40/yr subscription | ✅ (limited) |
| Sensei | Dashboard + bars | $29/yr or $59 one-time | ❌ |
| Disk Drill | Bar chart | $89/yr or $149 lifetime | ❌ |

### Tier 3: Free/Open-Source GUI Tools
Free tools relying on legacy reputation or open-source community.

| App | Viz Type | Price | MAS |
|:---|:---|:---|:---|
| GrandPerspective | Treemap | Free (SourceForge) / $2.99 (MAS) | ✅ |
| Disk Inventory X | Treemap | Free | ❌ |
| Radix | Sunburst | Free (GitHub) | ❌ |
| VizDisk | Treemap + Sunburst | Free (GitHub) | ❌ |

### Tier 4: CLI / Terminal Tools
Command-line tools used by developers and sysadmins.

| App | Interface | Price |
|:---|:---|:---|
| ncdu | TUI (ncurses) | Free |
| dua-cli | TUI (interactive) | Free |
| dust | CLI (tree + bars) | Free |
| gdu | TUI (interactive) | Free |
| Mole | TUI (interactive) | Free |

### Tier 5: Niche / Low-Profile App Store Apps
Apps with minimal market presence competing on App Store discoverability.

| App | Viz Type | Price | MAS |
|:---|:---|:---|:---|
| DiskVisualizer | Treemap (3D effects) | Varies | ✅ |
| Disk Map | Treemap | Varies | ✅ |
| DiskSight | Visual | Varies | ✅ |
| Disk Xray Lite | List + duplicate | Free/IAP | ✅ |
| Disk Analyzer Pro | List + reports | ~$10 | ✅ |
| WhatSizeMac | Column + charts | $14.99 | ✅ (limited) |
| Disk Diag | Dashboard | Free/IAP | ✅ |

---

## Master Feature Comparison Table

This is the core analytical artifact. Each feature is rated for every competitor we could verify.

| Feature | SpectraSpace | DaisyDisk | CleanMyMac | GrandPerspective | Storage Peek | Nektony Inspector | OmniDiskSweeper | Disk Drill | Radix | ncdu | dua-cli | dust | Sensei | Gemini 2 | WhatSizeMac | Disk Map | DiskVisualizer | Disk Diag |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Sunburst visualization** | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Treemap visualization** | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| **Column/list navigation** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **File-type breakdown chart** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **QuickLook preview** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Move to Trash** | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ✅* | ✅ | ❌ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| **Reveal in Finder** | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Duplicate finder** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ |
| **Cache/junk cleaning** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ |
| **Menu bar widget** | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Low-storage alerts** | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **App uninstaller** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **SMART disk health** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Data recovery** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Scan speed (native)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Mac App Store** | ✅ | ✅ | ✅† | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅† | ✅ | ✅ | ✅ |
| **External drive support** | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ? | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |

*\* OmniDiskSweeper deletes permanently (bypasses Trash)*
*† Limited/sandboxed version on MAS*

---

## Pricing Comparison

| App | Model | Price | Free Tier |
|:---|:---|:---|:---|
| **SpectraSpace** | Freemium (IAP) | Free / Pro IAP | Home scan free |
| **DaisyDisk** | One-time | $9.99 | ❌ |
| **CleanMyMac** | Subscription | ~$40/year | Trial only |
| **Sensei** | Sub or one-time | $29/yr or $59 | Trial |
| **Disk Drill** | Subscription | $89/yr or $149 lifetime | Limited scan |
| **Storage Peek** | One-time | $2.99 | ❌ |
| **Nektony Inspector** | Freemium (Sub) | Free / ~$10/yr Pro | Scan free, delete Pro |
| **GrandPerspective** | Free / Donate | Free / $2.99 MAS | ✅ |
| **Radix** | Free (OSS) | Free | ✅ |
| **VizDisk** | Free (OSS) | Free | ✅ |
| **Disk Inventory X** | Free (OSS) | Free | ✅ |
| **OmniDiskSweeper** | Free | Free | ✅ |
| **ncdu** | Free (OSS) | Free | ✅ |
| **dua-cli** | Free (OSS) | Free | ✅ |
| **dust** | Free (OSS) | Free | ✅ |
| **WhatSizeMac** | One-time | $14.99 | 30-day trial |
| **Disk Map** | One-time | ~$5 | ❌ |
| **DiskVisualizer** | One-time/IAP | Varies | ? |
| **Disk Diag** | Freemium (IAP) | Free / 1 GB cleanup limit | Limited cleanup |
| **Gemini 2** | One-time/Sub | ~$20–45 | 500 MB limit |
| **Disk Analyzer Pro** | One-time | ~$10 | ❌ |
| **Disk Xray Lite** | Freemium | Free / IAP | Scan free |

**Key insight:** The market is splitting between subscription fatigue and one-time purchases. Reddit and forum sentiment is strongly anti-subscription for utilities. SpectraSpace's freemium model with a one-time IAP upgrade is well-positioned.

---

## Localization Comparison

This is SpectraSpace's single greatest competitive advantage.

| App | Languages |
|:---|:---|
| **SpectraSpace** | **60** |
| DaisyDisk | ~17 |
| GrandPerspective | 11 |
| CleanMyMac | ~12–15 |
| Nektony Inspector | ~8 |
| Gemini 2 | ~10 |
| OmniDiskSweeper | 1 (English) |
| Storage Peek | 1 (English) |
| Disk Drill | ~5 |
| WhatSizeMac | 1 (English) |
| Radix | 1 (English) |
| ncdu | 1 (English) |
| All CLI tools | 1 (English) |
| Most MAS niche apps | 1–3 |

**60 languages is extraordinary.** No competitor even comes close. This means SpectraSpace can rank in App Store search results in markets (Hindi, Bengali, Welsh, Icelandic, etc.) where it has literally zero competition for localized results.

---

## Visualization Approach Analysis

| Approach | Apps Using It | Strengths | Weaknesses |
|:---|:---|:---|:---|
| **Sunburst (radial)** | DaisyDisk, Nektony, Radix, CleanMyMac | Beautiful, intuitive drill-down, highly shareable screenshots | Space-inefficient at deep nesting, learning curve for some |
| **Treemap (rectangular)** | GrandPerspective, Storage Peek, VizDisk, Disk Map, DiskVisualizer | Area-accurate proportional view, good for spotting outliers | Can look chaotic, colors hard to differentiate |
| **Column/list view** | SpectraSpace, OmniDiskSweeper, WhatSizeMac, Finder | Familiar, precise, easy to read file names | Not visually exciting, no "wow" factor |
| **Stacked bar chart** | SpectraSpace (file types), Disk Drill, Disk Diag | Good for understanding composition at a glance | Doesn't show individual files |
| **CLI tree/bars** | dust, ncdu, dua-cli | Fastest, zero overhead | Terminal-only, no casual user appeal |

**Assessment for SpectraSpace:** The column view is functionally strong but visually underwhelming compared to the sunburst maps that dominate marketing screenshots for this category. Adding even one visually striking visualization mode (sunburst or animated treemap) would dramatically increase SpectraSpace's appeal in screenshots, App Store previews, and social media shares.

---

## Distribution & Platform Strategy

| Distribution Channel | Apps |
|:---|:---|
| **Mac App Store only** | SpectraSpace, Storage Peek, DiskVisualizer, Disk Map, DiskSight, Disk Xray Lite, Disk Analyzer Pro |
| **MAS + Direct download** | DaisyDisk, CleanMyMac, GrandPerspective, Nektony, Gemini 2, WhatSizeMac |
| **Direct download only** | OmniDiskSweeper, Sensei, Disk Drill |
| **Homebrew / Package manager** | ncdu, dua-cli, dust, gdu, Mole |
| **GitHub only** | Radix, VizDisk, DiskPilot, Spaceman |
| **Setapp** | CleanMyMac, Gemini 2, Sensei |

**Key insight:** Apps that offer **both** MAS and direct download capture the broadest audience. The MAS version reaches casual users while the direct version (without sandbox restrictions) wins power users. DaisyDisk specifically advertises that its direct version can scan areas the MAS version cannot.

**SpectraSpace's position:** Being MAS-only is fine for initial traction, but consider a direct download version for power users who need unsandboxed access to system directories.

---

## SEO & Content Marketing Landscape

### Dominant Keywords
The following keyword clusters drive organic traffic in this category:

| Cluster | Example Queries | Top Rankers |
|:---|:---|:---|
| **Primary intent** | "best disk space analyzer mac", "mac disk visualizer" | CleverFiles blog, Nektony blog, MacPaw blog |
| **Problem-driven** | "system data taking up space mac", "what is other storage mac" | Apple Support, CleanMyMac, MacPaw |
| **Free-seeking** | "free disk analyzer mac", "open source mac disk tool" | GrandPerspective, SourceForge listings |
| **Comparison** | "daisydisk alternative", "cleanmymac vs daisydisk" | Nektony, various review blogs |
| **Developer-oriented** | "ncdu mac", "rust disk usage cli", "terminal disk analyzer" | GitHub repos, dev.to, Reddit |

### Content Marketing Strategies Employed

**CleverFiles (Disk Drill):** Publishes exhaustive "Best of" articles on cleverfiles.com that rank highly for broad queries. These articles funnel readers to Disk Drill's free analyzer as a lead-gen tool for paid data recovery.

**Nektony:** Publishes comparison articles on nektony.com/blog positioning their own products against competitors. They also maintain strong App Store keyword optimization.

**MacPaw (CleanMyMac):** Dominate generic "clean mac" queries through massive ad spend and content volume. Their "Space Lens" feature directly competes with standalone analyzers.

**DaisyDisk:** Minimal content marketing. Relies almost entirely on word-of-mouth, press coverage, and App Store featuring. Their brand is so strong they don't need listicle SEO.

**Opportunity for SpectraSpace:** The multilingual SEO angle is untapped. Publishing localized "best disk analyzer" blog posts in 60 languages on a marketing site would capture search traffic in languages where English-only competitors literally cannot compete.

---

## Competitive Gaps & Opportunities for SpectraSpace

### 1. Visualization Gap (HIGH PRIORITY)
No other MAS-exclusive, freemium app combines a modern design with sunburst visualization AND 60 languages. Adding a sunburst or animated treemap view would let SpectraSpace compete directly with DaisyDisk's visual appeal while dramatically outperforming it in localization.

### 2. Developer Audience Gap (MEDIUM PRIORITY)
Many developers use ncdu/dua-cli for their dev directories. SpectraSpace already categorizes files by type (Code, Archive, etc.) which is unique among GUI apps. Leaning into developer-friendly features (Xcode cache identification, node_modules size warnings, .git cleanup suggestions) could capture users who currently split between a GUI app and a CLI tool.

### 3. Menu Bar Monitor Gap (MEDIUM PRIORITY)
Only Storage Peek, CleanMyMac, Sensei, and Disk Diag offer menu bar monitoring. This is a "sticky" feature that keeps the app running and top-of-mind.

### 4. The "System Data" Problem (HIGH PRIORITY)
Users constantly search for "what is system data taking up space on mac." Apple's built-in storage manager is terrible at explaining this. An app that specifically labels and explains opaque system data categories (Time Machine snapshots, APFS volumes, iOS backups, Xcode derived data, Docker images) would own this high-intent search traffic.

### 5. Duplicate Finder as Upsell (MEDIUM PRIORITY)
Gemini 2 charges $20–45 purely for duplicate finding. Integrating basic duplicate detection as a Pro feature would add significant perceived value to the IAP upgrade.

### 6. One-Time Purchase Positioning (LOW PRIORITY — Already Done)
The market is rebelling against subscriptions. SpectraSpace's freemium-with-IAP model already aligns with this. Leaning into "no subscription ever" messaging in marketing copy would resonate.

---

## Threat Assessment

### Critical Threats

| Threat | Source | Severity |
|:---|:---|:---|
| **Apple improves built-in storage manager** | macOS updates | 🟡 Medium — Apple's track record is slow iteration on this feature |
| **DaisyDisk adds localization** | DaisyDisk | 🔴 High — Would erode SpectraSpace's primary differentiator |
| **Open-source native SwiftUI apps** | Radix, future OSS | 🟡 Medium — Free alternatives with modern native UI |
| **CleanMyMac adds better visualization** | MacPaw | 🟢 Low — They're focused on breadth, not depth |

### Moat Assessment

SpectraSpace's defensible advantages:
- **60 languages** — Extremely labor-intensive to replicate
- **Tauri/Rust backend** — Performance parity with native while enabling rapid UI iteration
- **Mac App Store presence** — Barrier to entry for OSS projects that don't want to deal with Apple's signing/provisioning process
- **Freemium model** — Captures users who won't pay $9.99 upfront for DaisyDisk

---

## Strategic Recommendations

### Short-term (Next 3 months)
1. **Add a sunburst or treemap visualization** — This is the single highest-impact feature addition. It transforms App Store screenshots from "another list view" to "beautiful visual tool."
2. **Create localized App Store keyword metadata** in all 60 languages to capture non-English search traffic.
3. **Write 5–10 localized blog posts** targeting "best disk space analyzer [language]" queries in high-value non-English markets (Japanese, German, French, Spanish, Korean).

### Medium-term (3–6 months)
4. **Add a menu bar storage widget** (available/total space, percentage bar).
5. **Add developer-specific intelligence** — Flag node_modules, .git, Xcode DerivedData, Docker images, Python venvs with explanatory labels and one-click cleanup suggestions.
6. **Add basic duplicate file detection** as a Pro feature.

### Long-term (6–12 months)
7. **Publish a direct-download (unsandboxed) version** alongside the MAS version for power users.
8. **Build a content marketing engine** — Publish comparison and educational content in all 60 languages.
9. **Explore Setapp distribution** for additional revenue channel.
10. **Consider iOS/iPadOS companion** for iCloud storage management.

---

## Individual Competitor Profiles

Detailed profiles for each competitor are maintained in separate files within this directory:

### Tier 1: Premium Visual Analyzers
- [DaisyDisk](daisydisk.md) — Gold standard sunburst visualizer, $9.99
- [Storage Peek](storage-peek.md) — Fast treemap, menu bar widget, $2.99

### Tier 2: All-in-One System Suites
- [CleanMyMac](cleanmymac.md) — Dominant system cleaner with Space Lens visualizer
- [Sensei](sensei.md) — Mac monitoring + cleaning suite by Cindori
- [Disk Drill](disk-drill.md) — Data recovery suite with built-in analyzer

### Tier 3: Free/Open-Source GUI Tools
- [GrandPerspective](grandperspective.md) — Classic open-source treemap
- [Disk Inventory X](disk-inventory-x.md) — Legacy treemap (abandonware)
- [Radix](radix.md) — Modern SwiftUI sunburst (open source)
- [VizDisk](vizdisk.md) — Cross-platform treemap + sunburst toggle
- ⚠️ [SquirrelDisk](squirreldisk.md) — **Same Tauri+Rust stack as SpectraSpace**, sunburst viz

### Tier 4: CLI / Terminal Tools
- [ncdu](ncdu.md) — Classic TUI disk analyzer
- [dua-cli](dua-cli.md) — Fast parallelized Rust TUI
- [dust](dust.md) — Visual tree+bars CLI output

### Tier 5: Strategically Notable Apps
- [disc/nsider](discinsider.md) — **4 visualization modes for ~$1** (sunburst, arcs, bar, treemap)
- [KlarityDisk](klaritydisk.md) — Anti-sunburst positioning, $6.99, treemap + icicle graph
- [DiskSight](disksight.md) — Developer Edition scans 31 dev clutter categories
- [Disk Space Analyzer: Inspector (Nektony)](disk-space-analyzer-nektony.md) — Sunburst with subscription upsell
- [WhatSizeMac](whatsizemac.md) — Column view + duplicate finder
- [Disk Analyzer Pro](disk-analyzer-pro.md) — Report-heavy analyzer
- [Disk Xray Lite](disk-xray-lite.md) — Basic MAS analyzer + duplicate finder
- [VaultSort](vaultsort.md) — One-time purchase anti-subscription alternative
- [Gemini 2](gemini-2.md) — MacPaw's dedicated duplicate finder

### All Other Competitors (30+ additional profiles)
- [Additional Competitors](additional-competitors.md) — Consolidated brief profiles for DiskVisualizer, Disk Map, Disk Diag, Clean Space, AmSo Sunburst, DelightDisk, DreamDisk, Cleaner One Pro, BuhoCleaner, DissectMac, OverClean, CCleaner, MacKeeper, Apeaksoft, Tidy Up 6, iStatistica Pro, MacDirStat, SpaceRadar, DiskPilot, ClearDisk, MacSift, Spacie, duf, diskonaut, erdtree, gdu, diskus, disky, Aster, Mole, Gargantua, spacemap, AppCleaner, DevCleaner, OnyX, Cocktail, iStat Menus, Stats, Pearcleaner, ForkLift, and more.

