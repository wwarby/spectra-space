# Tauri & Desktop Window Rules

- Window bounds: Maintain minimum width `1020` and minimum height `720` in `tauri.conf.json` to prevent UI overlap.
- Sandboxing: Free tier is sandboxed to the user's Home Directory (`~`).
- Pro Intercept: Intercept custom folder or whole disk scan triggers by evaluating `isProRef.current` and displaying the Pro upsell modal if false.
- Operations: Delegate secure file deletions (trashing) to the native Tauri Rust command `trash_item`.
