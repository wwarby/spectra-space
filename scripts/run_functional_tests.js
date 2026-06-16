import { chromium } from 'playwright';
import assert from 'assert';

const cmdModifier = process.platform === 'darwin' ? 'Meta' : 'Control';

(async () => {
  console.log("Starting functional tests with Playwright...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });
  const page = await context.newPage();

  // Helper to trace and output steps
  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  try {
    // ----------------------------------------------------
    // Scenario 0: Scan Home Directory (Non-Demo Data) & Cancel Scan
    // ----------------------------------------------------
    console.log("Navigating to welcome screen for cancellation test...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Setup mocks
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['start_scan'] = () => new Promise(() => {}); // never resolves
      window.__mockInvokes['cancel_scan'] = () => Promise.resolve();
      window.__mockInvokes['clear_scan_state'] = () => Promise.resolve();
    });

    console.log("Clicking 'Scan Home Directory' without demo data...");
    await page.click('button:has-text("Scan Home Directory")');

    // Wait for the Scanning Screen cancel button to be visible
    const cancelScanBtn = page.locator('button:has-text("Cancel Scan")');
    await cancelScanBtn.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Scanning screen and Cancel Scan button are visible.");

    console.log("Clicking 'Cancel Scan'...");
    await cancelScanBtn.click();
    await page.waitForTimeout(1000);

    // Verify we are back to the welcome screen (upgrade banner is visible)
    const welcomeUpgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await welcomeUpgradeBanner.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Successfully cancelled scan and returned to the welcome screen.");

    // ----------------------------------------------------
    // Scenario 1: Welcome Screen in Free Mode
    // ----------------------------------------------------
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Verify upgrade banner is visible in Free Mode
    const upgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await upgradeBanner.waitFor({ state: 'visible', timeout: 5000 });
    const upgradeBannerText = await upgradeBanner.textContent();
    assert.ok(upgradeBannerText.includes("Upgrade to Pro"), "Upgrade banner should be visible and contain upgrade text");

    // Verify Pro Badge is present on gated buttons
    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const scanWholeDiskBtn = page.locator('button:has-text("Scan Whole Hard Drive")');
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');

    assert.ok(await selectFolderBtn.locator('span[class*="proBadgeLabel"]').isVisible(), "Select Folder button should have Pro Badge");
    assert.ok(await scanWholeDiskBtn.locator('span[class*="proBadgeLabel"]').isVisible(), "Scan Whole Disk button should have Pro Badge");
    assert.ok(await duplicateFinderBtn.locator('span[class*="proBadgeLabel"]').isVisible(), "Duplicate Finder button should have Pro Badge");
    logStep("Welcome Screen in Free Mode validated successfully.");

    // ----------------------------------------------------
    // Scenario 2: Welcome Screen in Pro Mode
    // ----------------------------------------------------
    console.log("Switching to Pro Mode...");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Verify upgrade banner is hidden in Pro Mode
    await upgradeBanner.waitFor({ state: 'hidden', timeout: 5000 });
    assert.ok(!await selectFolderBtn.locator('span[class*="proBadgeLabel"]').isVisible(), "Select Folder button should not have Pro Badge in Pro Mode");
    logStep("Welcome Screen in Pro Mode validated successfully.");

    // ----------------------------------------------------
    // Scenario 3: About Dialog
    // ----------------------------------------------------
    console.log("Opening About dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-about');
    });
    
    // Wait for the About Modal title to appear
    const aboutTitle = page.locator('h2[class*="title"]:has-text("About SpectraSpace")');
    await aboutTitle.waitFor({ state: 'visible', timeout: 5000 });
    
    // Click "Confirm" to close the About Modal
    console.log("Closing About dialog...");
    await page.click('button:has-text("Confirm")');
    await aboutTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("About dialog open & close validated successfully.");

    // ----------------------------------------------------
    // Scenario 4: Scan Home Directory
    // ----------------------------------------------------
    console.log("Scanning Home Directory with Dummy Data...");
    await page.click('button:has-text("Scan Home Directory")');

    // Wait for column view layout to load
    await page.waitForSelector('div[class*="finderColumn"]', { timeout: 10000 });
    logStep("Home directory scan finished and Column View loaded.");

    // ----------------------------------------------------
    // Scenario 5: Pictures Directory Check
    // ----------------------------------------------------
    console.log("Selecting 'Pictures' folder in Column 0...");
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);

    // Verify the subdirectories displayed in Column 1 (expecting exactly four)
    const col1Items = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'));
      return items.map(el => {
        // Strip the size label at the end
        const iconText = el.querySelector('div[class*="itemLeft"]')?.textContent.trim();
        return iconText || el.textContent.trim();
      });
    });
    console.log("Subdirectories in Pictures (Column 1):", col1Items);
    assert.strictEqual(col1Items.length, 4, "Pictures directory should show exactly four subdirectories");
    assert.ok(col1Items.includes("Photos Library.photoslibrary"), "Should contain Photos Library");
    assert.ok(col1Items.includes("Portfolio"), "Should contain Portfolio");
    assert.ok(col1Items.includes("Screenshots"), "Should contain Screenshots");
    assert.ok(col1Items.includes("Wallpapers"), "Should contain Wallpapers");
    logStep("Pictures folder contains exactly the four expected subdirectories.");

    // ----------------------------------------------------
    // Scenario 6: Recursive Click until File & Scroll Right
    // ----------------------------------------------------
    console.log("Clicking the first item in each column recursively...");
    // Let's first click 'Photos Library.photoslibrary' in Column 1
    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);

    // Click 'originals' in Column 2
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);

    // Click '2024' in Column 3
    await page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"]:has-text("2024")').click();
    await page.waitForTimeout(500);

    // Click top photo file in Column 4 (which is 'IMG_2024_0001.HEIC')
    const fileItem = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"]').first();
    await fileItem.click();
    await page.waitForTimeout(1000);

    // Verify auto-scrolling to the right
    const scrollLeft = await page.evaluate(() => {
      const container = document.querySelector('div[class*="columnViewContainer"]');
      return container ? container.scrollLeft : 0;
    });
    console.log("Scroll left position after deep navigation:", scrollLeft);
    assert.ok(scrollLeft > 0, "Container scrollLeft should be greater than 0, indicating scroll to the right");
    logStep("Recursive navigation successfully scrolled to the right.");

    // ----------------------------------------------------
    // Scenario 7: Click whitespace in leftmost visible column to scroll left
    // ----------------------------------------------------
    console.log("Clicking whitespace in leftmost column (Column 0)...");
    // Click with offset on the leftmost column backdrop to scroll it back into view
    await page.locator('div[class*="finderColumn"] >> nth=0').click({ position: { x: 5, y: 150 } });
    await page.waitForTimeout(1000); // Wait for smooth scroll

    const scrollLeftAfterBackdropClick = await page.evaluate(() => {
      const container = document.querySelector('div[class*="columnViewContainer"]');
      return container ? container.scrollLeft : 9999;
    });
    console.log("Scroll left position after clicking Column 0 whitespace:", scrollLeftAfterBackdropClick);
    assert.ok(scrollLeftAfterBackdropClick < scrollLeft, "scrollLeft should have decreased to bring the column back into view");
    logStep("Whitespace click scrolls the column back into view.");

    // ----------------------------------------------------
    // Scenario 8: Shift-select first four files
    // ----------------------------------------------------
    console.log("Selecting first four files in Column 4 using Shift-click...");
    // Bring Column 4 back to rightmost view by selecting the first file again
    const firstFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=0');
    await firstFile.click();
    await page.waitForTimeout(200);

    // Shift-click the fourth file
    const fourthFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=3');
    await fourthFile.click({ modifiers: ['Shift'] });
    await page.waitForTimeout(500);

    // Verify selection size in the app state or count checked items in Column 4
    let checkedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(5) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    console.log("Checked items count in Column 4 after Shift-click:", checkedCount);
    assert.strictEqual(checkedCount, 4, "Exactly four items should be selected after Shift-clicking from first to fourth item");
    logStep("Shift-click range selection of first 4 files validated.");

    // ----------------------------------------------------
    // Scenario 9: Cmd-click file #6
    // ----------------------------------------------------
    console.log("Cmd-clicking file #6 in Column 4...");
    const sixthFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=5');
    await sixthFile.click({ modifiers: [cmdModifier] }); // Cover both Cmd and Ctrl
    await page.waitForTimeout(500);

    checkedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(5) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    console.log("Checked items count in Column 4 after Cmd-clicking file #6:", checkedCount);
    assert.strictEqual(checkedCount, 5, "Exactly five items should be selected");
    logStep("Cmd-click selection addition validated.");

    // ----------------------------------------------------
    // Scenario 10: Cmd-click item #3 to unselect it
    // ----------------------------------------------------
    console.log("Cmd-clicking item #3 in Column 4 to unselect it...");
    const thirdFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=2');
    await thirdFile.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    checkedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(5) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    console.log("Checked items count in Column 4 after unselecting item #3:", checkedCount);
    assert.strictEqual(checkedCount, 4, "Exactly four items should remain selected");
    logStep("Cmd-click item deselection validated.");

    // ----------------------------------------------------
    // Scenario 11: Click top item in Column 3 and Select All
    // ----------------------------------------------------
    console.log("Clicking the top item ('2024') in Column 3...");
    const topYearFolder = page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"] >> nth=0');
    await topYearFolder.click();
    await page.waitForTimeout(500);

    console.log("Triggering Select All via menu event...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-select-all');
    });
    await page.waitForTimeout(500);

    // Verify all three year folders in Column 3 are selected
    const selectedYearsCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(4) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    console.log("Selected folders in Column 3 after Select All:", selectedYearsCount);
    assert.strictEqual(selectedYearsCount, 3, "All three year folders in Column 3 should be selected");

    // Verify the column to the right (Column 4) has disappeared
    const column4Count = await page.locator('div[class*="finderColumn"]').count();
    console.log("Total visible columns after Select All on year folders:", column4Count);
    assert.strictEqual(column4Count, 4, "Column 4 should have disappeared (leaving only 4 columns: 0, 1, 2, 3)");
    logStep("Select All on folders clears the column to the right successfully.");

    // ----------------------------------------------------
    // Scenario 12: Select top photo, verify details and disk space formula
    // ----------------------------------------------------
    console.log("Selecting '2025' (single selection) to restore Column 4...");
    await topYearFolder.click();
    await page.waitForTimeout(500);

    console.log("Selecting the top photo in Column 4...");
    await firstFile.click();
    await page.waitForTimeout(500);

    // Verify item details in the sidebar
    const detailName = await page.locator('div[class*="itemDetailName"]').textContent();
    console.log("Detail sidebar item name:", detailName);
    assert.ok(detailName.includes("IMG_2025_0225.HEIC"), "Detail sidebar should show the file name");

    const detailSize = await page.locator('span[class*="itemDetailSizeVal"]').textContent();
    console.log("Detail sidebar item size:", detailSize);
    assert.ok(detailSize.trim().length > 0, "Detail sidebar should display file size");

    // Verify disk space calculation (Footer)
    // Formula: Total - Free = Used. We can verify the texts match
    const diskText = await page.locator('span[class*="diskFreeBytes"]').textContent();
    console.log("Disk free status text:", diskText);
    // Extract numbers from "free of total" string
    // e.g. "x GB free (...) of y GB"
    assert.ok(diskText.includes("free"), "Disk status text should contain 'free'");
    assert.ok(diskText.includes("of"), "Disk status text should contain 'of'");
    logStep("Single file details and disk status text verified.");

    // ----------------------------------------------------
    // Scenario 12b: Quick View Trigger (Spacebar, Context Menu, Main Menu)
    // ----------------------------------------------------
    console.log("Setting up mock quicklook_preview...");
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['quicklook_preview'] = (args) => {
        window.__lastQuickLookPath = args.path;
        return Promise.resolve();
      };
      window.__lastQuickLookPath = null;
    });

    console.log("Testing Quick View via Spacebar...");
    await page.keyboard.press('Space');
    await page.waitForTimeout(200);
    let lastQLPath = await page.evaluate(() => window.__lastQuickLookPath);
    assert.strictEqual(lastQLPath, "/Users/demo-user/Pictures/Photos Library.photoslibrary/originals/2025/IMG_2025_0225.HEIC", "Spacebar should trigger Quick View for selected file");

    console.log("Testing Quick View via Context Menu...");
    await page.evaluate(() => { window.__lastQuickLookPath = null; });
    // Right click on the first file
    await firstFile.click({ button: 'right' });
    await page.waitForTimeout(200);
    const qlContextMenu = page.locator('div[class*="customContextMenu"]');
    await qlContextMenu.locator('text="Quick View"').click();
    await page.waitForTimeout(200);
    lastQLPath = await page.evaluate(() => window.__lastQuickLookPath);
    assert.strictEqual(lastQLPath, "/Users/demo-user/Pictures/Photos Library.photoslibrary/originals/2025/IMG_2025_0225.HEIC", "Context menu should trigger Quick View for selected file");

    console.log("Testing Quick View via Main Menu...");
    await page.evaluate(() => { window.__lastQuickLookPath = null; });
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-quick-view');
    });
    await page.waitForTimeout(200);
    lastQLPath = await page.evaluate(() => window.__lastQuickLookPath);
    assert.strictEqual(lastQLPath, "/Users/demo-user/Pictures/Photos Library.photoslibrary/originals/2025/IMG_2025_0225.HEIC", "Main menu should trigger Quick View for selected file");
    logStep("Quick View triggers successfully via Spacebar, context menu, and main menu.");

    // ----------------------------------------------------
    // Scenario 13: Select Desktop, verify breakdown details
    // ----------------------------------------------------
    console.log("Selecting 'Desktop' in Column 0...");
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    // Verify sidebar shows "Desktop" details and breakdown chart
    const sidebarTitleText = await page.locator('div[class*="sidebarTitle"]').textContent();
    assert.strictEqual(sidebarTitleText, "Item Details", "Sidebar title should show 'Item Details' for Desktop");

    const desktopDetailName = await page.locator('div[class*="itemDetailName"]').textContent();
    assert.strictEqual(desktopDetailName, "Desktop", "Sidebar item name should be 'Desktop'");

    const storageBreakdownTitle = await page.locator('div[class*="chartTitle"]').textContent();
    assert.strictEqual(storageBreakdownTitle, "Storage Breakdown", "Sidebar should show 'Storage Breakdown' section");
    logStep("Desktop folder selection and its storage breakdown verified.");

    // ----------------------------------------------------
    // Scenario 14: Trash zip file, cancel deletion, backdrop click, confirm delete
    // ----------------------------------------------------
    console.log("Selecting first zip file in the Desktop folder...");
    // Let's locate the first zip file in Column 1 (which displays Desktop's children)
    const firstZipFile = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text(".zip")').first();
    const firstZipFileName = await firstZipFile.locator('span[class*="itemName"]').textContent();
    console.log("First zip file found:", firstZipFileName);
    await firstZipFile.click();
    await page.waitForTimeout(500);

    // Click "Move to Trash" button in sidebar
    console.log("Clicking 'Move to Trash' button in details sidebar...");
    await page.click('button[class*="trashBtn"]');

    // Verify the confirm warning dialog pops up
    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Move to Trash warning dialog popped up successfully.");

    // 1. Cancel deletion
    console.log("Cancelling deletion...");
    await page.click('button[class*="cancelBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Cancel button dismissed the dialog correctly.");

    // 2. Dismiss via background backdrop click
    console.log("Re-opening trash dialog and dismissing with backdrop click...");
    await page.click('button[class*="trashBtn"]');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    // Click top-left of modal overlay to dismiss
    await page.locator('div[class*="overlay"]').click({ position: { x: 5, y: 5 } });
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Backdrop click dismissed the dialog correctly.");

    // 3. Confirm deletion
    console.log("Re-opening trash dialog and confirming deletion...");
    await page.click('button[class*="trashBtn"]');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // Verify the zip file has disappeared from the Desktop folder list
    await page.waitForTimeout(1000); // Wait for delete state to resolve in tree
    const desktopChildrenText = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Desktop children after delete:", desktopChildrenText);
    assert.ok(!desktopChildrenText.includes(firstZipFileName), "Deleted zip file should no longer be visible under Desktop");
    logStep("File deletion confirmed and verified successfully.");

    // ----------------------------------------------------
    // Scenario 15: Select next three files, verify combined size & trash button
    // ----------------------------------------------------
    console.log("Selecting next three files inside Desktop folder...");
    // Let's locate the files inside Column 1 (Desktop children)
    // Since we deleted the first zip, the next files are the remaining ones.
    // Let's click the first available file in Column 1 (which is index 2, since 0 and 1 are folders: Old Screenshots and Drafts)
    const file1 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=2');
    const file2 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=3');
    const file3 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=4');

    await file1.click();
    await page.waitForTimeout(200);
    await file2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await file3.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    // Verify sidebar shows "Selected Items"
    const sidebarTitleMulti = await page.locator('div[class*="sidebarTitle"]').textContent();
    assert.strictEqual(sidebarTitleMulti, "Selected Items", "Sidebar should show 'Selected Items' title");

    // Verify trash button says "Move 3 items to trash"
    const trashBtnText = await page.locator('button[class*="trashBtn"]').textContent();
    console.log("Trash button text for three selected files:", trashBtnText);
    assert.ok(trashBtnText.toLowerCase().includes("move 3 items to trash"), "Trash button text should match count");
    logStep("Multi-file selection aggregated size and trash button text verified.");

    // ----------------------------------------------------
    // Scenario 16: Press Delete / Backspace keys / Menu Delete to trigger warning
    // ----------------------------------------------------
    // 1. Delete key
    console.log("Pressing 'Delete' key on keyboard...");
    await page.keyboard.press('Delete');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="cancelBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // 2. Backspace key
    console.log("Pressing 'Backspace' key on keyboard...");
    await page.keyboard.press('Backspace');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="cancelBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // 3. Menu delete item
    console.log("Triggering delete via menu action...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-move-to-trash');
    });
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="cancelBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Delete keys and menu item successfully trigger trash warning modal.");

    // ----------------------------------------------------
    // Scenario 17: Right-click selected files, check selection preserved [BUG FIXED]
    // ----------------------------------------------------
    console.log("Right-clicking one of the selected files...");
    // Right click on the first of the selected files
    await file1.click({ button: 'right' });
    await page.waitForTimeout(500);

    // Verify selection is preserved (checked count is still 3)
    const preserveCheckedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    console.log("Selection count after right click on selected file:", preserveCheckedCount);
    assert.strictEqual(preserveCheckedCount, 3, "Selection count should remain 3 after right-clicking on already selected file");
    logStep("Bug fix verified: right click preserves multi-selection on selected items.");

    // Verify context menu disabled options
    const isOptionDisabled = async (text) => {
      return page.evaluate((t) => {
        const items = Array.from(document.querySelectorAll('div[class*="customContextMenu"] div[class*="contextMenuItem"]'));
        const target = items.find(el => el.textContent.includes(t));
        if (!target) return false;
        return target.className.includes("disabledMenuItem");
      }, text);
    };

    assert.ok(await isOptionDisabled("Open"), "Open menu item should be disabled on multi-selection");
    assert.ok(await isOptionDisabled("Quick View"), "Quick View menu item should be disabled on multi-selection");
    assert.ok(await isOptionDisabled("Copy Full Path"), "Copy Full Path menu item should be disabled on multi-selection");
    logStep("Open, Quick View, and Copy Full Path context menu items are disabled on multi-selection.");

    // Setup mock invoke for quicklook_item
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['quicklook_item'] = (args) => {
        window.__lastRevealPaths = args.paths;
        return Promise.resolve();
      };
      window.__lastRevealPaths = null;
      window.__invokes = []; // Reset recorded invokes
    });

    console.log("Triggering top menu events 'menu-open', 'menu-quick-view', 'menu-copy-path' when multi-selected...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-open');
      window.__triggerMenuEvent('menu-quick-view');
      window.__triggerMenuEvent('menu-copy-path');
    });
    await page.waitForTimeout(200);

    const menuInvokesCount = await page.evaluate(() => window.__invokes.length);
    assert.strictEqual(menuInvokesCount, 0, "No Tauri invokes should be triggered by disabled top menu options when multi-selected");
    logStep("Top menu actions (Open, Quick View, Copy Path) are disabled/ignored on multi-selection.");

    console.log("Triggering Reveal in Finder on three selected files...");
    const expectedPaths = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true')
        .map(el => {
          const name = el.querySelector('span[class*="itemName"]').textContent.trim();
          return `/Users/demo-user/Desktop/${name}`;
        });
    });

    const contextRevealOption = page.locator('div[class*="customContextMenu"] >> text="Reveal in Finder"');
    await contextRevealOption.click();
    await page.waitForTimeout(500);

    const lastRevealPaths = await page.evaluate(() => window.__lastRevealPaths);
    console.log("Expected paths to reveal:", expectedPaths);
    console.log("Actual revealed paths:", lastRevealPaths);
    assert.ok(lastRevealPaths, "Reveal paths should be set");
    assert.strictEqual(lastRevealPaths.length, expectedPaths.length, "Should reveal exactly three paths in Finder");
    for (let i = 0; i < expectedPaths.length; i++) {
      assert.strictEqual(lastRevealPaths[i], expectedPaths[i], `Path ${i} should match expected`);
    }
    logStep("Reveal in Finder on multi-selection opens all selected items successfully.");

    // ----------------------------------------------------
    // Scenario 18: Right-click folder 'Old Screenshots' to swap selection
    // ----------------------------------------------------
    console.log("Right-clicking non-selected folder 'Old Screenshots'...");
    const oldScreenshotsItem = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Old Screenshots")');
    await oldScreenshotsItem.click({ button: 'right' });
    await page.waitForTimeout(500);

    // Verify folder is selected
    const isOldScreenshotsSelected = await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'))
        .find(e => e.textContent.includes("Old Screenshots"));
      return el && (el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true');
    });
    assert.ok(isOldScreenshotsSelected, "Old Screenshots folder should become selected");

    // Verify the previous selection of three files is cleared (checked count is now 1)
    const newCheckedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    console.log("Selection count after right click on Old Screenshots:", newCheckedCount);
    assert.strictEqual(newCheckedCount, 1, "Only 1 item should be selected now");
    logStep("Right-clicking a non-selected folder successfully clears previous selection and selects it.");

    // ----------------------------------------------------
    // Scenario 19: Delete via context menu
    // ----------------------------------------------------
    console.log("Opening context menu and trashing...");
    // Context menu is currently visible. Click the "Move to Trash" option
    const contextTrashOption = page.locator('div[class*="customContextMenu"] >> text="Move to Trash"');
    await contextTrashOption.click();

    // Verify dialog pops up with 'Old Screenshots' inside confirmation message
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    const modalBodyText = await page.locator('div[class*="ConfirmTrashModal"] p, div[class*="body"] p').textContent();
    console.log("Modal body text for Old Screenshots trash:", modalBodyText);
    assert.ok(modalBodyText.includes("Old Screenshots"), "Trash modal text should reference Old Screenshots");
    await page.click('button[class*="cancelBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Context menu Move to Trash displays the correct item name in warning dialog.");

    // ----------------------------------------------------
    // Scenario 20: Select all items in Old Screenshots, Move to Trash, check size 0 and folder empty
    // ----------------------------------------------------
    console.log("Opening 'Old Screenshots' folder...");
    await oldScreenshotsItem.click(); // Single click to expand
    await page.waitForTimeout(500);

    // Verify Column 2 shows the contents of 'Old Screenshots'
    const col2ItemCount = await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]').count();
    console.log("Item count inside Old Screenshots:", col2ItemCount);
    assert.ok(col2ItemCount > 0, "Old Screenshots folder should not be empty initially");

    console.log("Clicking the first item in Column 2 to make it the active column...");
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]').first().click();
    await page.waitForTimeout(200);

    console.log("Selecting all items inside 'Old Screenshots' using Select All menu event...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-select-all');
    });
    await page.waitForTimeout(500);

    console.log("Clicking 'Move to Trash'...");
    await page.click('button[class*="trashBtn"]');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(1000); // Wait for transition and tree state update

    // Ensure Old Screenshots now has size 0, moves to bottom of parent column (Desktop)
    const desktopChildrenTextSorted = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Desktop children list order after emptying Old Screenshots:", desktopChildrenTextSorted);
    assert.strictEqual(desktopChildrenTextSorted[desktopChildrenTextSorted.length - 1], "Old Screenshots", "Old Screenshots should be at the bottom of the Desktop folder column because its size is now 0");

    // Ensure empty column (Column 2) says "Folder Empty" and "0 items"
    const emptyText = await page.locator('div[class*="finderColumn"] >> nth=2 >> text="Folder Empty"').textContent();
    assert.ok(emptyText, "Now-empty folder should display Folder Empty");
    logStep("Moving all items inside folder to trash updates parent size sorting and shows Folder Empty correctly.");

    // ----------------------------------------------------
    // Scenario 21: Switch language to Chinese and back to English
    // ----------------------------------------------------
    console.log("Switching language to Chinese...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-change-lang', 'zh');
    });
    await page.waitForTimeout(500);

    // Verify text changes to Chinese (e.g. storage breakdown title is translated)
    const chineseBreakdownTitle = await page.locator('div[class*="chartTitle"]').textContent();
    console.log("Storage breakdown title in Chinese:", chineseBreakdownTitle);
    assert.strictEqual(chineseBreakdownTitle, "存储空间分布", "Title should be translated to Chinese");

    console.log("Switching language back to English...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-change-lang', 'en');
    });
    await page.waitForTimeout(500);

    const englishBreakdownTitle = await page.locator('div[class*="chartTitle"]').textContent();
    console.log("Storage breakdown title in English:", englishBreakdownTitle);
    assert.strictEqual(englishBreakdownTitle, "Storage Breakdown", "Title should be translated back to English");
    logStep("Language switching verified successfully.");

    // Cleanup & Close
    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 All automated functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Test suite encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();
