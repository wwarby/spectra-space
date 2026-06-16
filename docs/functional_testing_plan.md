# SpectraSpace Functional Testing Plan

## Intent and Purpose of Functional Testing

The core objective of functional testing is to enable us to release application updates with absolute confidence, secure in the knowledge that we have not introduced regression bugs. By programmatically automating end-to-end user interactions, we simulate real-world usage patterns. This ensures that features like navigation, selection, deletion, localization, and pro-tier gating continue to function correctly as the codebase evolves.

## Functional Test Scenarios

This testing suite exercises the key capabilities of the application:

### 1. General & Licensing UI
- **Show About Dialog**: Trigger the about menu and verify the version and copyright information are displayed in the modal.
- **Welcome Screen in Free Mode**: Verify welcome screen states, features, and upgrade CTAs when Pro mode is disabled.
- **Welcome Screen in Pro Mode**: Verify welcome screen layout and verify that Pro indicators (such as the badge and advanced view modes) are unlocked when Pro mode is enabled.

### 2. Navigation & Layout (Column View)
- **Scan Home Directory (Real Path) & Cancellation**: Trigger a real home directory scan without demo data, verify the scanning progress screen appears with a cancel button, press the cancel button, and confirm the scan is aborted and the user is redirected back to the welcome screen.
- **Scan Home Directory (Dummy Data)**: Verify the home directory can be successfully scanned using the mock data.
- **Drill Down to Pictures**: Click on `Pictures` and ensure the expected four subdirectories show.
- **Deep Navigation & Auto-Scroll**: Recursively click the first item in each column until a file is reached, ensuring columns scroll to the right as depth increases.
- **Whitespace Click Visibility**: Click on the whitespace/backdrop in the leftmost visible column and ensure it scrolls into view.

### 3. Selection Mechanics (Multi-select, Shift-select, and Cmd-select)
- **Shift-click Range Selection**: Select the first four files in the rightmost column via Shift-click.
- **Cmd-click Toggle Selection**: Command-click file #6 in that column and verify that the first four remain selected (5 items selected in total).
- **Cmd-click Deselection**: Command-click the third item in that column again to verify it unselects correctly.
- **Left-column Selection & Select All**: Select the top item in the column to the left (`Originals`), trigger the `Select All` action, and verify that all three year folders are selected.
- **Multi-select Hides Column to Right**: Confirm that when multiple folders (years) are selected, the columns to the right disappear.
- **Single-select Restores Column**: Select the top photo in the top folder and verify details and size.
- **Quick View Triggers**: Press the Spacebar, click "Quick View" in the context menu, and trigger "Quick View" from the main menu to confirm that each method successfully launches Quick View for the single selected file with its exact path.
- **Disabled Options on Multi-selection**: Select multiple files and verify that "Open", "Quick View", and "Copy Full Path" are disabled in both the custom context menu (pointer-events disabled) and the top menu (Tauri command ignored).
- **Multi-select Reveal in Finder**: Select multiple files, trigger "Reveal in Finder" from the context menu, and verify that all selected file paths are passed to the native Finder command to open and highlight all selected items at once.
- **Storage Calculation Integrity**: Ensure the total disk space shown in the UI matches the calculation: `Total Disk Size - Free Space = Total Size`.
- **Breakdown Details**: Select `Desktop` and verify the category breakdown matches expectations.

### 4. Delete & Trash Workflows
- **Trigger Delete via Trash Button**: Select the first zip file on the Desktop, click the delete/move to trash button, and confirm the warning dialog appears.
- **Cancel Deletion**: Dismiss the trash warning by clicking "Cancel" and verify the item is not deleted.
- **Dismiss Warning via Backdrop Click**: Trigger the delete warning again, click the modal backdrop to dismiss, and verify the item is not deleted.
- **Confirm Deletion**: Trigger the delete warning, confirm the deletion, and verify that the zip file is removed from the list.
- **Multi-file Size Aggregation & Trash Label**: Select the next three files in the desktop folder, verify their combined size matches the selection summary and the category breakdown, and ensure the button updates to "Move 3 items to trash".
- **Delete Key & Backspace Key**: Verify pressing the `Delete` or `Backspace` keys triggers the confirmation dialog.
- **Delete Menu Action**: Trigger deletion via the `Delete` menu item.
- **Preserve Selection on Context Menu (Fixing Bug)**: Right-click on the selected files and confirm they remain selected.
- **Context Menu Target Swapping**: Right-click on a non-selected folder (`Old Screenshots`) and verify it becomes selected, while the previous selection of three files is unselected.
- **Delete via Context Menu**: Select "Move to Trash" from the context menu and verify the warning modal references `Old Screenshots`.
- **Empty Folder Deletion Behavior**: Select all items in `Old Screenshots`, move them to trash, and confirm they are moved, the folder is updated, and the now-empty column displays "Folder Empty" and "0 items".

### 5. Localization
- **Language Switching**: Change language to Chinese (`zh-CN`), verify the UI translations update successfully, and then switch back to English (`en-US`).
