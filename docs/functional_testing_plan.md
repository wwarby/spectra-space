# SpectraSpace Functional Testing Plan

## Intent and Purpose of Functional Testing

The core objective of functional testing is to enable us to release application updates with absolute confidence, secure in the knowledge that we have not introduced regression bugs. By programmatically automating end-to-end user interactions, we simulate real-world usage patterns. This ensures that features like navigation, selection, deletion, localization, and pro-tier gating continue to function correctly as the codebase evolves.

## Test Suite Architecture

To keep the codebase modular and maintainable, the functional test suite is split into two logical parts executed sequentially by a master orchestrator:

1. **UI & Dummy Data Suite** ([tests_dummy_data.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_dummy_data.js)): Tests the rich UI layouts, complex multi-selection modes, viewport clamping, localization toggles, and navigation flows using mock data in a sandboxed browser environment.
2. **Real Filesystem Suite** ([tests_real_fs.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_real_fs.js)): Validates E2E safety logic, deletion restrictions, and file operations (e.g., Open, Copy Path, Reveal in Finder) on real temporary files on the host disk, with a Finder-based AppleScript cleanup step.

---

## Part 1: UI & Dummy Data Tests (Scenarios 0 to 23)

These tests run against the mock data directory hierarchy.

### Scenario 0: Scan Home Directory (Non-Demo Data) & Cancel Scan
*   Triggers home directory scan without demo data.
*   Asserts scanning progress screen appears with "Cancel Scan" button.
*   Clicks "Cancel Scan" and verifies return to the welcome screen.

### Scenario 1: Welcome Screen in Free Mode
*   Launches app in Free Mode.
*   Asserts that the "Upgrade to Pro" nudge banner is visible.
*   Verifies that gated options (Select Folder, Scan Disk, Duplicate Finder) show the Pro badge.

### Scenario 2: Welcome Screen in Pro Mode
*   Launches app in Pro Mode.
*   Asserts that the "Upgrade to Pro" nudge banner is hidden.
*   Verifies that gated buttons do not display the Pro badge.

### Scenario 3: About Dialog
*   Opens the About Dialog via menu trigger.
*   Verifies the title "About SpectraSpace" is shown.
*   Closes the dialog and verifies it is hidden.

### Scenario 4: Scan Home Directory (Dummy Data)
*   Scans Home Directory in Dummy Data Mode.
*   Asserts that the multi-column finder view layout loads.

### Scenario 5: Pictures Directory Check
*   Selects `Pictures` directory in Column 0.
*   Asserts that exactly four subdirectories display in Column 1: `Photos Library.photoslibrary`, `Portfolio`, `Screenshots`, and `Wallpapers`.

### Scenario 6: Deep Navigation & Auto-Scroll
*   Recursively clicks the first folder in each column until a photo file is reached in Column 4.
*   Verifies that the column container auto-scrolls to the right to keep the newest column visible.

### Scenario 7: Whitespace Click Visibility
*   Clicks the backdrop whitespace of the leftmost column (Column 0).
*   Verifies that the view scrolls back to the left to bring Column 0 back into view.

### Scenario 8: Shift-click Range Selection
*   Selects the first file in Column 4.
*   Shift-clicks the fourth file in the same column.
*   Asserts that exactly 4 files are selected.

### Scenario 9: Cmd-click Toggle Selection
*   Command/Control-clicks the sixth file in Column 4.
*   Asserts that the first four remain selected (total 5 selected files).

### Scenario 10: Cmd-click Deselection
*   Command/Control-clicks the third file (already selected).
*   Asserts that it unselects, leaving exactly 4 files selected.

### Scenario 11: Left-column Selection & Select All
*   Clicks the top item in Column 3 (`originals`).
*   Triggers the "Select All" menu event.
*   Asserts that all three year folders in Column 3 are selected, and Column 4 (to the right) disappears.

### Scenario 12: Single-select Details and Disk Space
*   Selects a single HEIC file in Column 4.
*   Asserts that the details sidebar shows the correct file name and size.
*   Verifies that the footer displays the correct disk space calculation (`X free of Y`).

### Scenario 12b: Quick View Triggers
*   Triggers Quick View via Spacebar, Context Menu, and Main Menu.
*   Asserts that each method correctly opens the Quick View preview for the selected file path.

### Scenario 13: Category Breakdown
*   Selects the `Desktop` directory in Column 0.
*   Asserts that the storage details sidebar changes its title to "Item Details" for the folder, and displays the "Storage Breakdown" chart.

### Scenario 14: Trash Dialog cancellation & backdrop click
*   Selects a `.zip` file on the Desktop.
*   Clicks "Move to Trash" and confirms the modal dialog appears.
*   Clicks "Cancel" to dismiss the modal; verifies the file is not deleted.
*   Re-opens the modal and clicks the backdrop overlay to dismiss; verifies the file is not deleted.
*   Re-opens the modal and clicks "Confirm"; verifies the file is deleted from the column list.

### Scenario 15: Multi-file selection aggregation & Trash label
*   Selects three files in the Desktop folder.
*   Verifies the selection details count matches.
*   Asserts that the deletion button text updates to "Move 3 items to Trash".

### Scenario 16: Delete Keys & Menu Actions
*   Verifies that pressing the `Delete` key, `Backspace` key, or triggering the "Move to Trash" menu item all successfully trigger the trash confirmation modal.

### Scenario 17: Context Menu Preservation & Selection Gating
*   Right-clicks one of the three selected files.
*   Asserts that the multi-selection of 3 items is preserved (does not reset).
*   Asserts that "Open", "Quick View", "Reveal in Finder", and "Copy Full Path" options are disabled in the context menu and ignored by top menu triggers.

### Scenario 18: Context Menu Target Swapping
*   Right-clicks a non-selected folder (`Old Screenshots`).
*   Asserts that the previous selection of three files is cleared, and only `Old Screenshots` is selected.

### Scenario 19: Delete via Context Menu
*   Clicks "Move to Trash" in the context menu.
*   Verifies that the warning modal specifies `Old Screenshots`.
*   Cancels deletion.

### Scenario 20: Empty Folder Deletion & Sorting
*   Enters `Old Screenshots` folder and triggers "Select All" to select all its files.
*   Trashes all files and verifies the column displays "Folder Empty".
*   Asserts that the parent size sorting updates and moves `Old Screenshots` to the bottom of the list (since its size is now 0).

### Scenario 21: Language Switching
*   Switches language to Chinese and asserts the breakdown chart title updates to "存储空间分布".
*   Switches language back to English and asserts the title restores to "Storage Breakdown".

### Scenario 22: Hidden File Styling
*   Asserts that `.DS_Store` contains the `hiddenFile` CSS styling class (rendered as semi-transparent).

### Scenario 23: Context Menu Viewport Clamping
*   Dispatches a contextmenu click event at coordinates (980, 680).
*   Asserts that the custom context menu is clamped to the viewport (top: 533px, left: 818px) to prevent going off-screen.

---

## Part 2: Real Filesystem Tests (Scenarios 24 to 30)

These scenarios use real temporary files on the host disk to verify critical safety logic, actual deletions to trash, and system calls.

### Scenario 24: Danger Warning Deletion (Stern Warning)
*   Scans a protected temporary folder `~/Library/Caches/spectra-space-stern-test` containing a test file.
*   Attempts deletion of the test file; confirms the "Move to Trash" confirmation modal appears.
*   Confirms the subsequent "Warning: System Files" stern modal appears.
*   Proceeds with deletion and asserts that the file is deleted from the host disk.

### Scenario 25: Blocked Deletion Refusal (Blocked Modal)
*   Scans a blocked folder `/Users/Shared/spectra-space-blocked-test` containing a test file.
*   Attempts deletion of the test file.
*   Asserts that the "Deletion Prevented" modal appears and that the file is not deleted from the host disk.

### Scenario 26: Normal Deletion (Single File)
*   Scans a normal folder `~/Downloads/spectra-space-normal-test`.
*   Selects `temp.txt` and clicks "Move to Trash".
*   Confirms deletion; polls the disk to assert that `temp.txt` is removed from its original path and is now located in the macOS `~/.Trash` folder.

### Scenario 27: Normal Deletion (Ten Files in One Operation)
*   Selects ten files `multi_1.txt` to `multi_10.txt`.
*   Verifies that the trash button text displays "Move 10 items to Trash".
*   Confirms deletion; polls the disk to assert that all ten files are removed from the original folder and are now in the macOS `~/.Trash` folder.

### Scenario 28: Open File operations (Right-Click & Main Menu)
*   Selects `temp_operations.txt`.
*   Right-clicks and selects "Open"; verifies that the Tauri command `open_item` is invoked with the file path.
*   Triggers "Open" from the main menu; verifies that `open_item` is invoked with the file path.

### Scenario 29: Copy Path
*   Right-clicks `temp_operations.txt` and clicks "Copy Full Path".
*   Asserts that the clipboard copy operation stores the correct file path.

### Scenario 30: Reveal in Finder
*   Right-clicks `temp_operations.txt` and clicks "Reveal in Finder".
*   Asserts that the Tauri command `quicklook_item` is invoked with the path.
*   Closes the opened Finder window via AppleScript.
