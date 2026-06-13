---
name: launch-app
description: How to launch the SpectraSpace Tauri application in development mode with local Cargo and Homebrew paths.
---

# Launch SpectraSpace in Dev Mode

To launch the app on macOS with the Developer menu and tools active:

```bash
SPECTRASPACE_DEV=1 PATH="/opt/homebrew/Cellar/rustup/1.29.0_2/bin:$PATH" npx tauri dev
```

## Launch the Website locally (on port 3000)

To run the Next.js marketing website in development mode on port 3000:

```bash
npm --prefix website run dev -- -p 3000
```

