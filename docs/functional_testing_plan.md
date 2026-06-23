# SpectraSpace Functional Testing Plan

## Intent and Purpose of Functional Testing

The core objective of functional testing is to enable us to release application updates with absolute confidence, secure in the knowledge that we have not introduced regression bugs. By programmatically automating end-to-end user interactions, we simulate real-world usage patterns. This ensures that features like navigation, selection, deletion, localization, and pro-tier gating continue to function correctly as the codebase evolves.

## Test Suite Architecture

To keep the codebase modular and maintainable, the functional test suite is split into nine logical parts executed sequentially by a master orchestrator:

1. **Welcome Suite** ([tests_welcome.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_welcome.js)): Tests the Scan & Cancel flows, Free Mode view, click paywall gates, and Pro Mode view on the welcome page.
2. **About Suite** ([tests_about.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_about.js)): Tests the About Dialog's appearance, closing button, and correctness of the external Website and Privacy Policy links.
3. **Column View Suite** ([tests_column_view.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_column_view.js)): Tests the rich UI layouts, complex multi-selection modes, viewport clamping, localization toggles, and navigation flows using mock data in a sandboxed browser environment.
4. **Column View with Real Filesystem Suite** ([tests_column_view_real_fs.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_column_view_real_fs.js)): Validates E2E safety logic, deletion restrictions, and file operations (e.g., Open, Copy Path, Reveal in Finder) on real temporary files on the host disk, with a Finder-based AppleScript cleanup step.
5. **List View Suite** ([tests_list_view.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_list_view.js)): Validates list view rendering, breadcrumb navigation, inline tree expansion/collapse, double-click actions, multi-selection calculations, and keyboard/tab navigation in list layout.
6. **Sandbox Deletion Tooltip Suite** ([tests_sandbox_deletion.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_sandbox_deletion.js)): Validates the delete button states, button label changes, and custom tooltips inside the macOS sandbox.
7. **Duplicate Finder Slider Suite** ([tests_duplicate_slider.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_duplicate_slider.js)): Validates duplicate file size filtering, checked item persistence across filter adjustments, and search screen empty state resets.
8. **Auto-Update Suite** ([tests_autoupdate.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_autoupdate.js)): Tests background/manual update checking, local and remote update manifest parsing, stream-based download progress tracking over HTTP, version comparisons, and the application relaunch hook.
9. **Settings Suite** ([tests_settings.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_settings.js)): Validates Settings Modal navigation, tab visibility configurations, and App Store vs. Direct edition license activations/restores.

---

## Welcome Tests

### Scan Home Directory (Non-Demo Data) & Cancel Scan
*   Triggers home directory scan without demo data.
*   Asserts scanning progress screen appears with "Cancel Scan" button.
*   Clicks "Cancel Scan" and verifies return to the welcome screen.

### Welcome Screen in Free Mode
*   Launches app in Free Mode.
*   Asserts that the "Upgrade to Pro" nudge banner is visible.
*   Verifies that gated options (Select Folder, Scan Disk, Duplicate Finder) show the Pro badge.

### Click Gated Buttons in Free Mode & Verify Paywall
*   Launches app in Free Mode.
*   Overrides developer bypass mode (`window.__mockIsDev = false`).
*   Clicks "Select a Folder & Scan", verifies the "Upgrade to Pro" paywall modal is displayed, and closes the modal.
*   Clicks "Scan Whole Hard Drive", verifies the "Upgrade to Pro" paywall modal is displayed, and closes the modal.
*   Clicks "Duplicate Finder", verifies the "Upgrade to Pro" paywall modal is displayed, and closes the modal.
*   Asserts that no backend directory selection commands (`select_directory`) were executed.

### Welcome Screen in Pro Mode
*   Launches app in Pro Mode.
*   Asserts that the "Upgrade to Pro" nudge banner is hidden.
*   Verifies that gated buttons do not display the Pro badge.

---

## About Tests

### About Dialog Links and Close
*   Opens the About Dialog via menu trigger.
*   Verifies the title "About SpectraSpace" is shown.
*   Clicks the "Website" link and asserts it opens `https://spectraspace.app` via Tauri invoke command.
*   Clicks the "Privacy Policy" link and asserts it opens `https://wwarby.github.io/spectra-space/privacy.html` via Tauri invoke command.
*   Closes the dialog and verifies it is hidden.

---

## Column View Tests

These tests run against the mock data directory hierarchy.

### Scan Home Directory (Dummy Data)
*   Scans Home Directory in Dummy Data Mode.
*   Asserts that the multi-column finder view layout loads.

### Pictures Directory Check
*   Selects `Pictures` directory in Column 0.
*   Asserts that exactly four subdirectories display in Column 1: `Photos Library.photoslibrary`, `Portfolio`, `Screenshots`, and `Wallpapers`.

### Deep Navigation & Auto-Scroll
*   Recursively clicks the first folder in each column until a photo file is reached in Column 4.
*   Verifies that the column container auto-scrolls to the right to keep the newest column visible.

### Whitespace Click Visibility
*   Clicks the backdrop whitespace of the leftmost column (Column 0).
*   Verifies that the view scrolls back to the left to bring Column 0 back into view.

### Shift-click Range Selection
*   Selects the first file in Column 4.
*   Shift-clicks the fourth file in the same column.
*   Asserts that exactly 4 files are selected.

### Cmd-click Toggle Selection
*   Command/Control-clicks the sixth file in Column 4.
*   Asserts that the first four remain selected (total 5 selected files).

### Cmd-click Deselection
*   Command/Control-clicks the third file (already selected).
*   Asserts that it unselects, leaving exactly 4 files selected.

### Left-column Selection & Select All
*   Clicks the top item in Column 3 (`originals`).
*   Triggers the "Select All" menu event.
*   Asserts that all three year folders in Column 3 are selected, and Column 4 (to the right) disappears.

### Single-select Details and Disk Space
*   Selects a single HEIC file in Column 4.
*   Asserts that the details sidebar shows the correct file name and size.
*   Verifies that the footer displays the correct disk space calculation (`X free of Y`).

### Quick View Triggers
*   Triggers Quick View via Spacebar, Context Menu, and Main Menu.
*   Asserts that each method correctly opens the Quick View preview for the selected file path.

### Category Breakdown
*   Selects the `Desktop` directory in Column 0.
*   Asserts that the storage details sidebar changes its title to "Item Details" for the folder, and displays the "Storage Breakdown" chart.

### Trash Dialog cancellation & backdrop click
*   Selects a `.zip` file on the Desktop.
*   Clicks "Move to Trash" and confirms the modal dialog appears.
*   Clicks "Cancel" to dismiss the modal; verifies the file is not deleted.
*   Re-opens the modal and clicks the backdrop overlay to dismiss; verifies the file is not deleted.
*   Re-opens the modal and clicks "Confirm"; verifies the file is deleted from the column list.

### Multi-file selection aggregation & Trash label
*   Selects three files in the Desktop folder.
*   Verifies the selection details count matches.
*   Asserts that the deletion button text updates to "Move 3 items to Trash".

### Delete Keys & Menu Actions
*   Verifies that pressing the `Delete` key, `Backspace` key, or triggering the "Move to Trash" menu item all successfully trigger the trash confirmation modal.

### Context Menu Preservation & Selection Gating
*   Right-clicks one of the three selected files.
*   Asserts that the multi-selection of 3 items is preserved (does not reset).
*   Asserts that "Open", "Quick View", "Reveal in Finder", and "Copy Full Path" options are disabled in the context menu and ignored by top menu triggers.

### Context Menu Target Swapping
*   Right-clicks a non-selected folder (`Old Screenshots`).
*   Asserts that the previous selection of three files is cleared, and only `Old Screenshots` is selected.

### Delete via Context Menu
*   Clicks "Move to Trash" in the context menu.
*   Verifies that the warning modal specifies `Old Screenshots`.
*   Cancels deletion.

### Empty Folder Deletion & Sorting
*   Enters `Old Screenshots` folder and triggers "Select All" to select all its files.
*   Trashes all files and verifies the column displays "Folder Empty".
*   Asserts that the parent size sorting updates and moves `Old Screenshots` to the bottom of the list (since its size is now 0).

### Language Switching
*   Switches language to Chinese and asserts the breakdown chart title updates to "存储空间分布".
*   Switches language back to English and asserts the title restores to "Storage Breakdown".

### Hidden File Styling
*   Asserts that `.DS_Store` contains the `hiddenFile` CSS styling class (rendered as semi-transparent).

### Context Menu Viewport Clamping
*   Dispatches a contextmenu click event at coordinates (980, 680).
*   Asserts that the custom context menu is clamped to the viewport (top: 533px, left: 818px) to prevent going off-screen.

---

## Column View with Real Filesystem Tests

These scenarios use real temporary files on the host disk to verify critical safety logic, actual deletions to trash, and system calls.

### Danger Warning Deletion (Stern Warning)
*   Scans a protected temporary folder `~/Library/Caches/spectra-space-stern-test` containing a test file.
*   Attempts deletion of the test file; confirms the "Move to Trash" confirmation modal appears.
*   Confirms the subsequent "Warning: System Files" stern modal appears.
*   Proceeds with deletion and asserts that the file is deleted from the host disk.

### Blocked Deletion Refusal (Blocked Modal)
*   Scans a blocked folder `/Users/Shared/spectra-space-blocked-test` containing a test file.
*   Attempts deletion of the test file.
*   Asserts that the "Deletion Prevented" modal appears and that the file is not deleted from the host disk.

### Normal Deletion (Single File)
*   Scans a normal folder `~/Downloads/spectra-space-normal-test`.
*   Selects `temp.txt` and clicks "Move to Trash".
*   Confirms deletion; polls the disk to assert that `temp.txt` is removed from its original path and is now located in the macOS `~/.Trash` folder.

### Normal Deletion (Ten Files in One Operation)
*   Selects ten files `multi_1.txt` to `multi_10.txt`.
*   Verifies that the trash button text displays "Move 10 items to Trash".
*   Confirms deletion; polls the disk to assert that all ten files are removed from the original folder and are now in the macOS `~/.Trash` folder.

### Open File operations (Right-Click & Main Menu)
*   Selects `temp_operations.txt`.
*   Right-clicks and selects "Open"; verifies that the Tauri command `open_item` is invoked with the file path.
*   Triggers "Open" from the main menu; verifies that `open_item` is invoked with the file path.

### Copy Path
*   Right-clicks `temp_operations.txt` and clicks "Copy Full Path".
*   Asserts that the clipboard copy operation stores the correct file path.

### Reveal in Finder
*   Right-clicks `temp_operations.txt` and clicks "Reveal in Finder".
*   Asserts that the Tauri command `quicklook_item` is invoked with the path.
*   Closes the opened Finder window via AppleScript.

---

## List View Tests

These scenarios validate list view rendering, breadcrumb navigation, inline tree expansion/collapse, double-click actions, multi-selection row calculations, and keyboard/focus behaviors.

### Switch to List View
*   Click the view toggle button (List View icon) in the header.
*   Verify that the UI transitions from multi-column layout to a list row layout.
*   Asserts that the table header cells (Name, Size, Kind) are visible.

### Breadcrumb Rendering & Navigation
*   Navigate deep into a directory structure.
*   Asserts that the breadcrumb bar displays the correct hierarchical path (e.g., `Whole Disk > Pictures > Originals > 2025`).
*   Clicks the `Pictures` breadcrumb item and verifies that the directory state is updated and navigation jumps back to the `Pictures` level.

### Expand Directory Inline
*   Identifies a directory row in the list.
*   Clicks its disclosure chevron button.
*   Asserts that a spinning loading indicator appears while children load (if children are un-cached).
*   Verifies that the directory's children are rendered directly below the parent row, indented by an additional 20px of padding.

### Collapse Directory Inline
*   Identifies an expanded directory row in the list.
*   Clicks its disclosure chevron button again.
*   Asserts that all indented children and descendants of that directory are removed from the flat list.

### File Type Colors in List View
*   Scans or navigates to a folder containing files of various types (e.g., Audio, Video, Image, Document).
*   Verifies that each file's icon color matches its type definition (e.g., Image matches `--accent-pink`, Audio matches `--accent-indigo`).

### Double-click Directory to Navigate
*   Double-clicks a directory row in the list body.
*   Asserts that the list view navigates into that directory, updating the breadcrumb path and loading the selected directory as the new active root.

### Double-click File to Open
*   Double-clicks a file row in the list body.
*   Asserts that the Tauri command `open_item` is invoked with the file's path.

### List View Shift-select Range
*   Clicks a row in the list body to establish a selection anchor.
*   Shift-clicks a row located several rows below.
*   Asserts that all flat visible rows between the first and second row (inclusive) are selected.

### List View Cmd-click Toggle Selection
*   Command/Control-clicks another row in the list.
*   Asserts that the clicked row's selection is toggled (added/removed) without clearing the existing checked items.

### Context Menu Clamping in List View
*   Right-clicks a row near the bottom-right corner of the viewport.
*   Asserts that the custom context menu coordinates clamp to the viewport boundaries, keeping it fully visible with safety padding.

### Context Menu Disabled Actions on Multi-select
*   Selects multiple items in the list.
*   Right-clicks one of the selected rows.
*   Asserts that the selection count is preserved.
*   Verifies that "Open", "Reveal in Finder", "Quick View", and "Copy Full Path" options display as disabled in the context menu.

### Deletion from List View
*   Selects a file row.
*   Presses the `Delete` or `Backspace` key, or selects "Move to Trash" from the context menu.
*   Confirms the trash modal warning and verifies that the file is deleted and removed from the list.

### Empty Folder Message in List View
*   Navigates inline or drilldown into an empty folder.
*   Asserts that the list body displays the "Folder Empty" localized message.

### Hidden File Styling in List View
*   Asserts that hidden files (names starting with `.` or flagged as hidden) are rendered with the `.hiddenFile` CSS styling (opacity set to `0.45`).

### Document Kind Verification
*   Verifies that the document kind shown in the list view (e.g., "JSON document") matches the macOS Finder kind description (resolved asynchronously by the backend using `get_extension_kind` command).

### Size Column Accuracy
*   Selects a file in list view, checks its size shown in the list, and verifies that the formatted size matches the exact file size on the host disk (formatted via `formatBytes`).

### Selection Deduplication (Anti-Double-Counting size & breakdown)
*   Selects a folder and a child folder/file underneath it.
*   Asserts that the selected details size and storage breakdown chart do not double-count the child item size.

### Expand selected folder
*   Selects a folder row.
*   Clicks its disclosure chevron to expand the folder.
*   Asserts that the folder remains selected and selection count remains exactly 1.

### Cmd-click child folder when parent is selected
*   Selects a parent folder row.
*   Cmd/Ctrl-clicks a child folder row inside it.
*   Asserts both items are selected, and the selection count is 2.

### Multiple selection deletion path filtering
*   Selects a parent folder and a child file inside it.
*   Clicks "Move to Trash" and confirms deletion.
*   Asserts that the backend deletion request contains ONLY the parent folder path.

### Preserve selection of collapsed folder child
*   Expands a folder and selects a child file inside it.
*   Collapses the parent folder.
*   Asserts selection count is still 1.
*   Re-expands the parent folder and verifies that the child file is still rendered as selected.

### Up/Down Arrow selection navigation
*   Focuses/clicks a row, presses Down Arrow, asserts next row is selected.
*   Selects multiple rows, presses Down Arrow, asserts item below the last selected row is selected.
*   Selects multiple rows including the last item, presses Down Arrow, asserts selection does not change.
*   Repeats all of the above in reverse for the Up Arrow key.

### Right/Left Arrow folder expansion/collapse
*   Selects a folder row.
*   Presses Right Arrow key, verifies folder expands.
*   Presses Left Arrow key, verifies folder collapses.

### Tab/Shift+Tab focus navigation
*   Presses Tab key, asserts focus moves to the next disclosure arrow button.
*   Presses Shift+Tab key, asserts focus moves to the previous disclosure arrow button.

### Enter key expansion
*   Focuses a disclosure button and presses Enter, asserts folder expands.
*   Selects a folder row, focuses the list container, presses Enter, asserts folder expands.

### Parent drill-down navigation (Left Arrow)
*   Double-clicks a folder to navigate/drill down into it.
*   Selects the top item in the view.
*   Presses Left Arrow key, asserts navigation moves back to the parent folder.

### Left Arrow folder parent selection
*   Selects a collapsed child folder at depth > 0 in the flat list.
*   Presses Left Arrow key, asserts that the parent folder row is selected.

### Cmd+A select all top-level items
*   Presses Cmd+A (or Ctrl+A), asserts all top-level files and folders in the active directory are selected, and child nodes (depth > 0) are deselected.

---

## Sandbox Deletion Tooltip Tests

### Select normal deletable file
*   Selects a file outside system folders.
*   Asserts delete button is active, is labeled "Move to Trash", and no custom tooltip is rendered.

### Select single undeletable/sandboxed file
*   Selects a file located in a system directory (e.g. `/System`).
*   Asserts delete button label is "Reveal in Finder to Delete" and the button is active.
*   Asserts the custom tooltip appears with the file-specific warning text.

### Select single undeletable/sandboxed folder
*   Selects a folder located in a system directory (e.g. `/Library`).
*   Asserts delete button label is "Reveal in Finder to Delete" and the button is active.
*   Asserts the custom tooltip appears with the folder-specific warning text.

### Multi-selection containing an undeletable item
*   Selects multiple items, including at least one sandboxed/undeletable path.
*   Asserts the delete button is disabled.
*   Asserts the custom tooltip appears with the multiple-item warning text.

### Multi-selection of only deletable items
*   Selects multiple deletable items.
*   Asserts the delete button is active, is labeled "Move 2 Items to Trash" or standard text, and no custom tooltip is rendered.

---

## Duplicate Finder Slider Tests

### Statistics Card and Filtering Math
*   Adjusts the minimum duplicate size slider from 500MB to 10MB.
*   Verifies that the duplicate file list matches the active size threshold.
*   Asserts that the "Filtered Size" statistics card calculates and displays the correct sum of files hidden below the active slider value.

### Checked State Preservation
*   Selects files for removal at 1MB size threshold.
*   Drags the slider to 10MB (hiding some of the selected items).
*   Drags the slider back to 1MB.
*   Verifies that the items previously checked remain checked, ensuring checked state is preserved across dynamic threshold adjustments.

### Filter-All Empty State and Reset
*   Drags the slider to 500MB where zero items match the criteria.
*   Asserts the view enters the empty state and displays helpful messaging with the count of filtered-out files.
*   Clicks the "Show All Files" reset button and verifies the slider returns to 0 B, revealing all duplicate groups.

---

## Auto-Update Tests

### Settings Updates Tab Check
*   Opens Settings Modal via menu command.
*   Switches to the "Updates" tab.
*   Clicks "Check for Updates" and asserts that settings modal closes and the Software Update modal opens.

### Software Update Version and Changelog
*   Fetches local manifest `latest.json` dynamically served by Vite.
*   Asserts that the update version `0.1.46` matches the manifest.
*   Asserts that the changelog body displays the notes fetched from the manifest.

### Stream-based Progress and Relaunch
*   Clicks "Update and Relaunch".
*   Downloads the gzip-compressed update tarball chunk-by-chunk from the local Vite server.
*   Tracks stream progress in real-time, verifying that the progress percentage ticks up.
*   Asserts that once the download completes, the `relaunch_app` command is successfully triggered.

---

## Settings Tests

These tests validate Settings Modal view conditions, tab lists, update mechanisms, toggles, purchase/licensing behaviors, and dismissal interactions.

### Settings Modal in Sandboxed (App Store) Mode - Upsell State
*   Mock `check_app_sandboxed` to return `true` and Pro status to be inactive.
*   Triggers "Settings" menu event to open the modal.
*   Asserts that the Settings dialog is visible.
*   Verifies that only the "License" tab is present in the sidebar (the "Updates" tab is completely hidden).
*   Verifies that the "Buy Pro" button displays the default fallback price layout (`Buy Pro — $9.99`).
*   Simulates the `"pro-price-loaded"` event with `"9,99 €"` payload and asserts the button label dynamically updates to `"Buy Pro — 9,99 €"`.
*   Clicks "Buy Pro" and verifies that the Tauri command `purchase_pro_appstore` is invoked.
*   Clicks "Restore Purchases" and verifies that the Tauri command `restore_purchases_appstore` is invoked.
*   Closes the dialog via the close (X) button.

### Settings Modal in Sandboxed (App Store) Mode - Pro Active State (Claim Migration)
*   Mock `check_app_sandboxed` to return `true` and Pro status to be active with a mock transaction ID.
*   Opens the Settings modal and verifies that the "Pro — Active" badge is displayed for the App Store edition.
*   Asserts that a claim button is shown to request a direct download license key.
*   Asserts that clicking "Claim Direct Download License Key" invokes the Tauri `open_url` command pointing to the `/claim?txn=...` page.
*   Closes the dialog.

### Settings Modal in Unsandboxed (Direct) Mode - Upsell & Activation
*   Mock `check_app_sandboxed` to return `false` and Pro status to be inactive.
*   Triggers "Settings" menu event to open the modal.
*   Asserts that the Settings dialog is visible.
*   Verifies that both the "License" and "Updates" tabs are visible in the sidebar.
*   Verifies that the License Key Input and "Activate License" button are present.
*   Asserts that the "Activate License" button is disabled if the entered key is shorter than 25 raw characters.
*   Enters an invalid 25-character license key, clicks "Activate License", and asserts that the validation failure error message appears.
*   Enters a valid 25-character license key, clicks "Activate License" (mocking `enter_license_key` response as active), and asserts that the activated license layout renders showing the masked license key and the "Deactivate License" button.
*   Clicks "Deactivate License" and verifies it invokes `remove_license_key` and resets the UI state back to deactivated.
*   Closes the dialog.

### Settings Modal in Unsandboxed (Direct) Mode - Updates Tab
*   Mock `check_app_sandboxed` to return `false`.
*   Opens Settings modal and navigates to the "Updates" tab.
*   Asserts that the "Current Version" displays the correct version string (e.g. `"0.1.45"`).
*   **Auto-Update Toggle**: Clicks the Auto-Update toggle, asserts that the `settings.autoUpdate` localStorage entry is set to `"false"`. Clicks it again, asserts it is set to `"true"`.
*   **Include Beta Toggle**: Clicks the Include Beta toggle, asserts that the `settings.includeBeta` localStorage entry is set to `"true"`. Clicks it again, asserts it is set to `"false"`.
*   **Check for Updates (Up-to-Date)**: Mocks the updater check Tauri command to return `null` (no update). Clicks "Check for Updates", asserts that the button text changes to "Checking..." and then the "SpectraSpace is up to date" message appears.
*   **Check for Updates (Error)**: Mocks the updater check Tauri command to throw/reject. Clicks "Check for Updates" and asserts that the error message "An error occurred while checking for updates." is displayed.
*   **Check for Updates (Update Available)**: Mocks the updater check Tauri command to return a mock update manifest. Clicks "Check for Updates" and asserts that the Settings Modal closes and the Software Update modal opens.
*   **View Release Notes**: Clicks "View Release Notes" and asserts it opens the `/changelog` path using the Tauri `open_url` command.

### Settings Modal Dismissal Interactions
*   Opens the Settings modal.
*   Presses the `Escape` key and verifies that the modal closes.
*   Re-opens the Settings modal.
*   Clicks the backdrop overlay and verifies that the modal closes.


