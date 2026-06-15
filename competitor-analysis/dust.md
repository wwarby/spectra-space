# dust (du + Rust)

## Overview
dust is a modern, Rust-based replacement for the classic `du` Unix command. It provides an immediate, at-a-glance overview of disk usage with color-coded tree output and ASCII bar visualization.

## Relevance to SpectraSpace
dust represents the ultra-fast, zero-overhead approach to disk analysis. It's what developers use for quick "what's eating my space?" checks before reaching for a GUI tool. Its existence shows there's an audience that values *instant* results over interactive exploration.

## Pricing & App Store Availability
- **Pricing:** Free (Open source, MIT license).
- **App Store:** No — installed via `brew install dust` or `cargo install du-dust`.

## Differentiating Features
- One-shot output (not interactive like ncdu/dua-cli)
- Color-coded tree with ASCII size bars
- Smart recursion — automatically shows the most relevant directories
- Pattern exclusion (`--ignore-directory`)
- Written in Rust — very fast, parallelized

## Languages
English (CLI output).

## What We Can Learn
dust's key insight is that many users don't *need* an interactive browser — they just need to see "what's big" instantly. A "quick summary" mode in SpectraSpace that shows the top 20 largest items without requiring navigation could capture this use case.

## Additional Details
- **GitHub:** [https://github.com/bootandy/dust](https://github.com/bootandy/dust)
- **Stars:** ~9,000+
