---
name: capture-screenshots
description: Capture and losslessly optimize high-quality localized screenshots of the SpectraSpace UI for App Store submissions.
---

# Capture Screenshots

This skill automates capturing and compressing high-quality screenshots of the SpectraSpace UI in various language locales.

## Prerequisites

1. Ensure the development server is running locally on port 1420:
   ```bash
   npm run dev
   ```
2. Verify Python 3 with Pillow is installed to handle lossless compression:
   ```bash
   python3 -c "from PIL import Image"
   ```

## Execution

Execute the Playwright automated capturing script from the root directory:

```bash
node scripts/capture_screenshots.js
```

## Captured States

The script captures these key UI flows at a high-DPI (Retina) device scale factor:
1. `homepage.png`: Welcome/scan selection screen with Pro tier active.
2. `duplicate_finder.png`: Duplicate finder screen with auto-selected mock results.
3. `scan_results_column.png`: Results screen in Column view, highlighting the `Downloads` directory.
4. `scan_results_list.png`: Results screen in List view, with `Downloads` folder nodes expanded.
5. `scan_results_treemap.png`: Results screen in Treemap view, drilled down to `Downloads`.
6. `scan_results_sunburst.png`: Results screen in Sunburst view, with the `Downloads` segment hovered.
