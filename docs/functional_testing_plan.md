# SpectraSpace Functional Testing Plan

## Intent and Purpose of Functional Testing

The core objective of functional testing is to enable us to release application updates with absolute confidence, secure in the knowledge that we have not introduced regression bugs. By programmatically automating end-to-end user interactions, we simulate real-world usage patterns. This ensures that features like navigation, selection, deletion, localization, and pro-tier gating continue to function correctly as the codebase evolves.

## Test Suite Architecture

To keep the codebase modular and maintainable, the functional test suite is split into thirteen logical parts executed sequentially by a master orchestrator:

1. **Welcome Suite** ([tests_welcome.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_welcome.js)): Tests the Scan & Cancel flows, Free Mode view, click paywall gates, Settings button click, disk space diagnostics, keyboard nudge banner triggers, onCancel back-navigation, and scan error display.
2. **About Suite** ([tests_about.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_about.js)): Tests the About Dialog's version validation, telemetry visibility, closing button, and the prevention of accidental backdrop/Escape dismissal.
3. **Scanning Screen Suite** ([tests_scanning_screen.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_scanning_screen.js)): Tests scanning progress screens, processing statistics cards, cloud provider warning banners, cancel scan functionality, and progress counter updates.
4. **Column View Suite** ([tests_column_view.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_column_view.js)): Tests the rich UI layouts, complex multi-selection modes, viewport clamping, localization toggles, and navigation flows using mock data.
5. **Column View with Real Filesystem Suite** ([tests_column_view_real_fs.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_column_view_real_fs.js)): Validates E2E safety logic, deletion restrictions, file operations, and the SternWarningModal cancel/skip settings on real files.
6. **List View Suite** ([tests_list_view.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_list_view.js)): Validates list view rendering, breadcrumb navigation, inline tree expansion, double-click actions, multi-selection calculations, and keyboard navigation.
7. **Sandbox Deletion Tooltip Suite** ([tests_sandbox_deletion.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_sandbox_deletion.js)): Validates delete button states and sandbox warnings.
8. **Duplicate Finder Slider Suite** ([tests_duplicate_slider.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_duplicate_slider.js)): Validates duplicate file size filtering, checked item persistence, progress updates, empty state layouts, and context menus.
9. **Auto-Update Suite** ([tests_autoupdate.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_autoupdate.js)): Tests manual/auto-checking, manifest parsing, download progress tracking, cancel/dismiss modal states, download errors, and locked-during-download modals.
10. **Settings Suite** ([tests_settings.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_settings.js)): Validates Settings Modal navigation, tab configurations, App Store vs. Direct licensing, and modal dismissals.
11. **Upgrade Modal Suite** ([tests_upgrade_modal.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_upgrade_modal.js)): Validates the Upgrade modal features, App Store vs. Direct edition layouts, license activated states, SandboxModal picker confirmations, and UpgradeSuccessModal direct claim code copy actions.
12. **Treemap View Suite** ([tests_treemap_view.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_treemap_view.js)): Validates squarified treemap rendering, click selections, drill-down navigation, custom context menus, file gating restrictions, paywall triggers, and rescan actions.
13. **Sunburst View Suite** ([tests_sunburst_view.js](file:///Users/wwarby/GIT/spectra-space/scripts/tests_sunburst_view.js)): Validates concentric ring rendering, sector click selections, center readout back-navigation, custom context menus, and Free mode paywall restrictions.

---

## Welcome Tests

### Scan Home Directory (Non-Demo Data) & Cancel Scan
*   Triggers home directory scan without demo data.
*   Asserts scanning progress screen appears with "Cancel Scan" button.
*   Clicks "Cancel Scan" and verifies return to the welcome screen.

### Settings Button Opens SettingsModal
*   Launches app on the Welcome screen.
*   Clicks the Settings gear button in the welcome card header.
*   Asserts that the SettingsModal opens successfully, then closes the dialog.

### Disk Space Diagnostic Panel (Loading & Populated)
*   Mocks the `get_disk_space` command to return a slow-resolving Promise.
*   Asserts that the loading placeholders ("Loading..." and "Loading storage info") appear initially.
*   Resolves the mock disk space promise and asserts that the panel renders the correct disk space percentage, used storage volume, and total storage capacity.

### Nudge Banner Keyboard Activation (Enter/Space)
*   Launches app in Free Mode.
*   Focuses the Upgrade to Pro nudge banner.
*   Presses the `Enter` key and verifies that the Upgrade modal appears, then dismisses it.
*   Presses the `Space` key and verifies that the Upgrade modal appears, then dismisses it.

### Backdrop Click / onCancel Back-navigation
*   Runs a demo scan to populate the results screen.
*   Clicks the "New Scan" button to navigate back to the Welcome screen.
*   Clicks the backdrop of the Welcome screen (outside the welcome card).
*   Asserts that the view navigates back to the previous scan Results screen.

### Backdrop Click on Welcome Screen When User Hasn't Scanned
*   Launches app in Free Mode with no previous scan results.
*   Clicks the Welcome screen backdrop overlay.
*   Asserts that the view remains on the Welcome screen (backdrop click is ignored).

### Scan Error Message Display
*   Mocks the `start_scan` command to reject with a "Path does not exist" error.
*   Clicks "Scan Home Directory".
*   Asserts that the Welcome screen renders the correct localized error message.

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

### About Dialog Content & Dismissal Gating
*   Opens the About Dialog.
*   Verifies that the version string rendered matches the project's `package.json` version.
*   Verifies that the Sentry telemetry description text is visible in the modal body.
*   Clicks the backdrop overlay and asserts that the About Modal remains open.
*   Presses the `Escape` key and asserts that the About Modal remains open (gated against accidental close).
*   Clicks the explicit "Close" button and asserts that the modal successfully closes.

---

## Scanning Screen Tests

### Scanning Progress UI Layout
*   Clicks "Scan Home Directory".
*   Asserts that the Scanning Screen layout appears.
*   Verifies that the progress bar track, files processed counter, data size processed counter, and active scan path label render correctly.

### Cloud Provider Warning Banners
*   Simulates a scan starting on a path within Google Drive, OneDrive, Dropbox, or iCloud.
*   Asserts that the warning banner renders, displaying the correct localized notice advising that cloud paths can delay scan completion.

### Scan Progress Incrementation
*   Dispatches mock progress events (`scan-progress`) with increasing file and byte counts.
*   Verifies that the stats card counters dynamically increment to reflect progress.

### Cancel Scan Action
*   Clicks the "Cancel Scan" button.
*   Verifies that the scan is cancelled and the user is returned to the Welcome screen.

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

### SternWarningModal Cancel Behavior
*   Attempts deletion of a protected Cache file.
*   Clicks "Cancel" on the system warning modal.
*   Asserts that the file remains on the host disk (not deleted).

### SternWarningModal "Don't Show Again" Checkbox
*   Attempts deletion of a protected Cache file.
*   Checks the "Don't show again" checkbox in the SternWarningModal and clicks Confirm.
*   Asserts that the file is deleted and that the `spectraspace_skip_stern_warning` localStorage preference is set to `"true"`.

### Subsequent Deletions Skip Warning Prompt
*   With the skip preference enabled, attempts deletion of another protected Cache file.
*   Asserts that the file is deleted directly without showing the SternWarningModal.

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

### Version Badge Format
*   Verifies that the version badge displays the correct comparison format: `Version {version} is now available (you have {current}).`.

### Stream-based Progress and Relaunch
*   Clicks "Update and Relaunch".
*   Downloads the gzip-compressed update tarball chunk-by-chunk from the local Vite server.
*   Tracks stream progress in real-time, verifying that the progress percentage ticks up.
*   Asserts that once the download completes, the `relaunch_app` command is successfully triggered.

### Cancel / Dismiss Modal Behavior
*   Opens the Software Update modal.
*   Verifies that the Close (X) button and "Update Later" buttons are visible in the idle status.
*   Clicks "Update Later" and asserts that the modal successfully closes.

### Error State During Download
*   Mocks the update download process to reject with a connection timeout.
*   Clicks "Update and Relaunch".
*   Asserts that the modal transitions to the error layout, displaying the failure message.
*   Verifies that the Close (X) and Cancel buttons are displayed in the error state, and clicks Cancel to dismiss.

### Locked Dismissal Controls During Download
*   Mocks the update download process to hang in progress.
*   Clicks "Update and Relaunch".
*   Asserts that the Close (X) button and "Update Later" buttons are hidden while download is active.
*   Clicks the modal backdrop overlay and asserts that the modal remains open (backdrop dismiss is disabled).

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

### Settings Modal on Top of Scan Results Page
*   Scans the home directory to load the Column View scan results page.
*   Triggers the `menu-settings` menu command to invoke the Settings modal.
*   Asserts that the Settings dialog opens successfully on top of the scan results.
*   Dismisses the Settings modal via the close button, and asserts that the scan results page remains visible.
*   Triggers the `menu-settings` command again, clicks the backdrop overlay, and asserts that the Settings modal closes.

### Claim Free Direct License Button Enabled Check
*   Configures the environment to simulate a sandboxed Mac App Store build with active Pro subscription.
*   Mocks the claim code generation command `get_claim_code` to return a slow-loading/pending promise.
*   Opens the Settings modal and verifies that the "Claim Free Direct License" button is visible.
*   Asserts that the claim button is enabled (not disabled) despite the active loading state.

### Lifetime Pro Unlocked Message Verification
*   **Mac App Store Edition**: Simulates a sandboxed build with active Pro subscription, opens Settings, and asserts that the "Lifetime Pro Unlocked" title is visible.
*   **Direct Edition**: Simulates an unsandboxed build with active license key, opens Settings, and asserts that the "Lifetime Pro Unlocked" title is visible.

---

## Upgrade Modal Tests

These tests cover the paywall itself and the associated Sandbox and Success modals.

### UpgradeModal Paywall Triggers
*   Clicks gated buttons on the Welcome Screen (Select Folder, Scan Disk, Duplicate Finder) when Pro status is inactive.
*   Asserts that the "Upgrade to Pro" modal opens in response.
*   Verifies that the Close (X) button and "Cancel" button successfully dismiss the modal.

### Sandboxed vs. Direct Upgrade layouts
*   **Sandboxed (App Store) Layout**: Mock `check_app_sandboxed` to return `true`. Verifies that explicit "Buy Pro" and "Restore Purchases" App Store action buttons are rendered.
*   **Direct Layout**: Mock `check_app_sandboxed` to return `false`. Verifies that the direct license input field and "Activate License" actions are rendered.

### License Validation & key formatting
*   In Direct mode, types a license key in the input field.
*   Asserts that the input formats the key automatically with hyphens (e.g. `SPECT-RAVAL-IDKEY-12345-67890`).
*   Verifies that the activate button is disabled if raw key length is less than 25 characters.

### SandboxModal Deletion / Selection Warning
*   Mock `check_app_sandboxed` to return `true` and Pro status to be active.
*   Clicks "Scan Whole Hard Drive".
*   Asserts that the SandboxModal warning appears explaining system limitations.
*   Clicks Cancel, verifies it dismisses.
*   Re-opens and clicks the confirm button, verifying that it invokes the native Tauri `select_directory` command.

### UpgradeSuccessModal Clipboard Actions
*   Opens the UpgradeSuccessModal (simulating IAP success).
*   Verifies that the direct claim code is rendered.
*   Clicks the "Copy Code" button and asserts that the claim code is copied to the clipboard.
*   Clicks "Open Settings", asserts that the success modal closes and the Settings modal opens.

---

## Treemap View Tests

These tests validate the interactive, squarified treemap view.

### Treemap View Rendering
*   Transitions view mode to Treemap.
*   Asserts that the treemap container is visible and that rectangular tiles are rendered matching child nodes.

### Click Selection & Details Updates
*   Clicks a file card tile (e.g. `mock_video.mp4`).
*   Asserts that the selection checked state updates and the DetailsSidebar updates to show details for the clicked file.

### Drill Down Navigation
*   Clicks a directory tile (e.g. `Downloads`).
*   Asserts that the view drills down, displaying the child items of `Downloads` as tiles, and that the breadcrumb bar updates to include `Downloads`.

### Breadcrumb Navigation
*   With a drilled-down path active, clicks the root folder in the breadcrumb bar.
*   Asserts that navigation resets to the root folder, and the breadcrumbs update accordingly.

### Context Menu Actions
*   Right-clicks a directory tile to open the custom context menu.
*   **Open**: Clicks "Open" and asserts that navigation drills into the folder.
*   **Reveal in Finder**: Clicks "Reveal in Finder" and asserts it invokes the Tauri `quicklook_item` command.
*   **Quick View**: Clicks "Quick View" and asserts it invokes the Tauri `quicklook_preview` command.
*   **Copy Full Path**: Clicks "Copy Full Path" and asserts the path is copied to clipboard.
*   **Move to Trash**: Clicks "Move to Trash" and asserts the deletion confirmation modal opens.

### Gated File Actions
*   Right-clicks a file tile.
*   Asserts that "Open", "Reveal in Finder", "Quick View", and "Copy Full Path" context options are disabled.
*   Asserts that "Move to Trash" is enabled.

### Pro Paywall gating
*   Switches to Free mode.
*   Clicks the Treemap view toggle.
*   Asserts that the Treemap view is blocked and the Upgrade paywall modal opens.

### Rescan and New Scan
*   Clicks the "Rescan" button and verifies that it refreshes the current scan.
*   Clicks the "New Scan" button and verifies that it resets scan state and returns the user to the Welcome Screen.

---

## Sunburst View Tests

These tests validate the interactive concentric ring sunburst chart.

### Sunburst View Rendering
*   Transitions view mode to Sunburst.
*   Asserts that the SVG sunburst chart renders sector paths representing the directory tree.

### Sector Click Selection
*   Clicks a sector path representing a file.
*   Asserts that the DetailsSidebar updates to reflect the clicked file.

### Drill Down Navigation
*   Clicks a sector path representing a directory.
*   Asserts that the view drills down, rendering the children of that directory in the sunburst chart.

### Center Circle Navigation
*   Hovers over the center readout circle of the sunburst chart.
*   Asserts that the center label updates to display a back-navigation arrow and label.
*   Clicks the center circle and asserts that navigation moves up one level.

### Context Menu Actions
*   Right-clicks a directory sector path.
*   Verifies that the custom context menu options (Open, Reveal, Quick View, Copy Path, Move to Trash) are available.

### Pro Paywall gating
*   Switches to Free mode.
*   Clicks the Sunburst view toggle.
*   Asserts that the view is blocked and the Upgrade paywall modal opens.