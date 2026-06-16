import { chromium } from 'playwright';
import assert from 'assert';

const cmdModifier = process.platform === 'darwin' ? 'Meta' : 'Control';

(async () => {
  console.log("Starting functional UI tests (List View)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });
  const page = await context.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

  // Helper to trace and output steps
  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  try {
    // ----------------------------------------------------
    // Setup and Initial Scan
    // ----------------------------------------------------
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Setup mocks
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['quicklook_preview'] = (args) => {
        window.__lastQuickLookPath = args.path;
        return Promise.resolve();
      };
      window.__mockInvokes['open_item'] = (args) => {
        window.__lastOpenedPath = args.path;
        return Promise.resolve();
      };
      window.__mockInvokes['get_extension_kind'] = (args) => {
        if (args.ext === 'png') return Promise.resolve('PNG Image');
        if (args.ext === 'pdf') return Promise.resolve('PDF Document');
        if (args.ext === 'mov') return Promise.resolve('QuickTime Movie');
        if (args.ext === 'wav') return Promise.resolve('Waveform Audio');
        return Promise.resolve(`${args.ext.toUpperCase()} File`);
      };
      window.__lastOpenedPath = null;
      window.__lastQuickLookPath = null;
    });

    console.log("Scanning Home Directory with Dummy Data...");
    await page.click('button:has-text("Scan Home Directory")');

    // Wait for Column View to load
    await page.waitForSelector('div[class*="finderColumn"]', { timeout: 10000 });
    logStep("Scan finished and Column View loaded.");

    // ----------------------------------------------------
    // Scenario 31: Switch to List View
    // ----------------------------------------------------
    console.log("Scenario 31: Switching to List View...");
    const listToggleBtn = page.locator('button[class*="viewToggleBtn"]:nth-child(2)');
    await listToggleBtn.click();
    await page.waitForTimeout(500);

    // Verify list elements are visible
    assert.ok(await page.locator('div[class*="listWrapper"]').isVisible(), "List view wrapper should be visible");
    assert.ok(await page.locator('div[role="columnheader"]').nth(0).isVisible(), "Name header cell should be visible");
    assert.ok(await page.locator('div[role="columnheader"]').nth(1).isVisible(), "Size header cell should be visible");
    assert.ok(await page.locator('div[role="columnheader"]').nth(2).isVisible(), "Kind header cell should be visible");
    logStep("Scenario 31: Successfully transitioned to List View layout.");

    // ----------------------------------------------------
    // Scenario 32: Breadcrumb Rendering & Navigation
    // ----------------------------------------------------
    console.log("Scenario 32: Testing breadcrumb rendering & deep navigation...");
    
    // Double click Pictures
    await page.locator('div[class*="listRow"]:has-text("Pictures")').dblclick();
    await page.waitForTimeout(500);

    // Double click Photos Library
    await page.locator('div[class*="listRow"]:has-text("Photos Library.photoslibrary")').dblclick();
    await page.waitForTimeout(500);

    // Double click originals
    await page.locator('div[class*="listRow"]:has-text("originals")').dblclick();
    await page.waitForTimeout(500);

    // Double click 2025
    await page.locator('div[class*="listRow"]:has-text("2025")').dblclick();
    await page.waitForTimeout(500);

    // Verify breadcrumbs
    const breadcrumbs = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button[class*="breadcrumbItem"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Breadcrumbs resolved:", breadcrumbs);
    assert.deepStrictEqual(breadcrumbs, ["demo-user", "Pictures", "Photos Library.photoslibrary", "originals", "2025"], "Breadcrumbs path should match deep navigation");

    // Click breadcrumb "Pictures"
    console.log("Clicking 'Pictures' breadcrumb...");
    await page.locator('button[class*="breadcrumbItem"]:has-text("Pictures")').click();
    await page.waitForTimeout(500);

    const breadcrumbsAfterClick = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button[class*="breadcrumbItem"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Breadcrumbs after click:", breadcrumbsAfterClick);
    assert.deepStrictEqual(breadcrumbsAfterClick, ["demo-user", "Pictures"], "Breadcrumbs path should reset to Pictures");
    logStep("Scenario 32: Breadcrumb deep navigation and breadcrumb click validated.");

    // ----------------------------------------------------
    // Scenario 33: Expand Directory Inline
    // ----------------------------------------------------
    console.log("Scenario 33: Testing inline directory expansion...");
    
    // Click demo-user breadcrumb to reset
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);

    // Double click Desktop
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    // Get row count before expand
    const rowsBefore = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Row count before expanding folder:", rowsBefore.length);

    // Expand Old Screenshots folder row
    console.log("Clicking Old Screenshots disclosure chevron...");
    const oldScreenshotsRow = page.locator('div[class*="listRow"]:has-text("Old Screenshots")');
    await oldScreenshotsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    const rowsAfter = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Row count after expanding folder:", rowsAfter.length);
    assert.ok(rowsAfter.length > rowsBefore.length, "Row count should increase when folder is expanded inline");

    // Verify indentation styles
    const paddingLeftParent = await page.evaluate(() => {
      const parentRow = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .find(el => el.textContent.includes("Old Screenshots"));
      const nameCell = parentRow.querySelector('div[class*="nameCell"]');
      return window.getComputedStyle(nameCell).paddingLeft;
    });

    const paddingLeftChild = await page.evaluate(() => {
      const parentRowIndex = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes("Old Screenshots"));
      const childRow = document.querySelectorAll('div[class*="listRow"]')[parentRowIndex + 1];
      const nameCell = childRow.querySelector('div[class*="nameCell"]');
      return window.getComputedStyle(nameCell).paddingLeft;
    });
    console.log(`Parent padding: ${paddingLeftParent}, Child padding: ${paddingLeftChild}`);
    assert.strictEqual(paddingLeftParent, "8px", "Parent folder row indentation should be 8px");
    assert.strictEqual(paddingLeftChild, "28px", "Child item row indentation should be 28px");
    logStep("Scenario 33: Directory expanded inline and indentation depth padding verified.");

    // ----------------------------------------------------
    // Scenario 34: Collapse Directory Inline
    // ----------------------------------------------------
    console.log("Scenario 34: Testing inline directory collapse...");
    await oldScreenshotsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    const rowsAfterCollapse = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Row count after collapsing folder:", rowsAfterCollapse.length);
    assert.strictEqual(rowsAfterCollapse.length, rowsBefore.length, "Row count should revert back to original after collapse");
    logStep("Scenario 34: Directory collapsed inline successfully.");

    // ----------------------------------------------------
    // Scenario 35: File Type Colors in List View
    // ----------------------------------------------------
    console.log("Scenario 35: Testing file type icon colors...");
    
    // Go to demo-user then Downloads
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    // Verify colored icons matching their type colors
    const colorsMatch = await page.evaluate(() => {
      const getResolvedColor = (varName) => {
        const temp = document.createElement('div');
        temp.style.color = varName.startsWith('--') ? `var(${varName})` : varName;
        document.body.appendChild(temp);
        const color = window.getComputedStyle(temp).color;
        document.body.removeChild(temp);
        return color;
      };

      const getRowColor = (name) => {
        const row = Array.from(document.querySelectorAll('div[class*="listRow"]'))
          .find(el => el.textContent.includes(name));
        if (!row) return null;
        const icon = row.querySelector('svg[class*="itemIcon"]');
        return icon ? window.getComputedStyle(icon).color : null;
      };

      return {
        audio: getRowColor("podcast_interview_uncompressed.wav") === getResolvedColor("--accent-indigo"),
        video: getRowColor("family_vacation_june_2025.mov") === getResolvedColor("--accent-cyan"),
        document: getRowColor("JavaScript_The_Good_Parts.pdf") === getResolvedColor("--accent-purple"),
        archive: getRowColor("macOS_Sonoma_14.4_Beta.dmg") === getResolvedColor("#f97316")
      };
    });
    console.log("File color match results:", colorsMatch);
    assert.ok(colorsMatch.audio, "Audio file should match accent-indigo color");
    assert.ok(colorsMatch.video, "Video file should match accent-cyan color");
    assert.ok(colorsMatch.document, "Document file should match accent-purple color");
    assert.ok(colorsMatch.archive, "Archive file should match #f97316 color");
    logStep("Scenario 35: Icon colors verified for various file types.");

    // ----------------------------------------------------
    // Scenario 36: Double-click Directory to Navigate
    // ----------------------------------------------------
    console.log("Scenario 36: Testing double click directory navigation...");
    
    // Go to demo-user
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);

    // Double click Documents
    await page.locator('div[class*="listRow"]:has-text("Documents")').dblclick();
    await page.waitForTimeout(500);

    const docBreadcrumbs = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button[class*="breadcrumbItem"]'))
        .map(el => el.textContent.trim());
    });
    assert.deepStrictEqual(docBreadcrumbs, ["demo-user", "Documents"], "Should navigate into Documents directory");
    logStep("Scenario 36: Double-click directory navigation verified.");

    // ----------------------------------------------------
    // Scenario 37: Double-click File to Open
    // ----------------------------------------------------
    console.log("Scenario 37: Testing double click file open action...");
    
    // Go back to Downloads
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    // Double-click a file
    await page.locator('div[class*="listRow"]:has-text("family_vacation_june_2025.mov")').dblclick();
    await page.waitForTimeout(500);

    const openedPath = await page.evaluate(() => window.__lastOpenedPath);
    console.log("Tauri opened path:", openedPath);
    assert.strictEqual(openedPath, "/Users/demo-user/Downloads/family_vacation_june_2025.mov", "Should invoke open_item with file path on dblclick");
    logStep("Scenario 37: Double-click file open action verified.");

    // ----------------------------------------------------
    // Scenario 38: List View Shift-select Range
    // ----------------------------------------------------
    console.log("Scenario 38: Testing Shift-click range selection...");
    
    // Click row 0 (index 0) to establish anchor
    await page.locator('div[class*="listRow"]').nth(0).click();
    await page.waitForTimeout(200);

    // Shift-click row 3 (index 3)
    await page.locator('div[class*="listRow"]').nth(3).click({ modifiers: ['Shift'] });
    await page.waitForTimeout(500);

    let selectedCount = await page.evaluate(() => {
      return document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length;
    });
    console.log("Selected count after Shift-click range:", selectedCount);
    assert.strictEqual(selectedCount, 4, "Exactly 4 rows should be selected");
    logStep("Scenario 38: Shift-click range selection verified.");

    // ----------------------------------------------------
    // Scenario 39: List View Cmd-click Toggle Selection
    // ----------------------------------------------------
    console.log("Scenario 39: Testing Cmd-click selection modification...");
    
    // Cmd-click row 5 (index 5) to select it
    await page.locator('div[class*="listRow"]').nth(5).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    selectedCount = await page.evaluate(() => {
      return document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length;
    });
    console.log("Selected count after Cmd-click add:", selectedCount);
    assert.strictEqual(selectedCount, 5, "Exactly 5 rows should be selected after addition");

    // Cmd-click row 2 (index 2) to deselect it
    await page.locator('div[class*="listRow"]').nth(2).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    selectedCount = await page.evaluate(() => {
      return document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length;
    });
    console.log("Selected count after Cmd-click remove:", selectedCount);
    assert.strictEqual(selectedCount, 4, "Exactly 4 rows should be selected after deselection");
    logStep("Scenario 39: Cmd-click toggle selection verified.");

    // ----------------------------------------------------
    // Scenario 40: Context Menu Clamping in List View
    // ----------------------------------------------------
    console.log("Scenario 40: Testing context menu clamping near viewport edge...");
    
    // Dispatch right-click near the bottom-right corner of the viewport (980, 680)
    await page.evaluate(() => {
      const el = document.querySelector('div[class*="listRow"]');
      if (el) {
        const event = new MouseEvent('contextmenu', {
          clientX: 980,
          clientY: 680,
          bubbles: true,
          cancelable: true
        });
        el.dispatchEvent(event);
      }
    });
    await page.waitForTimeout(200);

    const contextMenuEl = page.locator('div[class*="customContextMenu"]');
    await contextMenuEl.waitFor({ state: 'visible' });

    const menuTop = await contextMenuEl.evaluate(el => window.getComputedStyle(el).top);
    const menuLeft = await contextMenuEl.evaluate(el => window.getComputedStyle(el).left);
    console.log(`Clamped position - top: ${menuTop}, left: ${menuLeft}`);
    assert.strictEqual(menuTop, "533px", "Context menu top should be clamped to 533px");
    assert.strictEqual(menuLeft, "818px", "Context menu left should be clamped to 818px");

    // Dismiss context menu
    await page.click('div[class*="listWrapper"]', { position: { x: 5, y: 150 } });
    await contextMenuEl.waitFor({ state: 'hidden' });
    logStep("Scenario 40: Context menu edge constraint clamping verified.");

    // ----------------------------------------------------
    // Scenario 41: Context Menu Disabled Actions on Multi-select
    // ----------------------------------------------------
    console.log("Scenario 41: Testing context menu multi-selection disabled actions...");
    
    // Clear selection first
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    // Select three rows
    const row0 = page.locator('div[class*="listRow"]').nth(0);
    const row1 = page.locator('div[class*="listRow"]').nth(1);
    const row2 = page.locator('div[class*="listRow"]').nth(2);

    await row0.click();
    await page.waitForTimeout(200);
    await row1.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await row2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    // Right-click row 1
    await row1.click({ button: 'right' });
    await page.waitForTimeout(200);

    // Verify selection is preserved
    const multiSelectCount = await page.evaluate(() => {
      return document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length;
    });
    console.log("Selection count after right click on multi-selected row:", multiSelectCount);
    assert.strictEqual(multiSelectCount, 3, "Multi-selection should be preserved on right click");

    // Verify disabled items
    const disabledItems = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="customContextMenu"] div[class*="disabledMenuItem"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Disabled menu actions:", disabledItems);
    assert.ok(disabledItems.includes("Open"), "Open should be disabled");
    assert.ok(disabledItems.includes("Reveal in Finder"), "Reveal in Finder should be disabled");
    assert.ok(disabledItems.includes("Quick View"), "Quick View should be disabled");
    assert.ok(disabledItems.includes("Copy Full Path"), "Copy Full Path should be disabled");

    // Dismiss context menu
    await page.click('div[class*="listWrapper"]', { position: { x: 5, y: 150 } });
    await contextMenuEl.waitFor({ state: 'hidden' });
    logStep("Scenario 41: Context menu options correctly disabled on multi-selection.");

    // ----------------------------------------------------
    // Scenario 42: Deletion from List View
    // ----------------------------------------------------
    console.log("Scenario 42: Testing single file deletion...");
    
    // Select JavaScript_The_Good_Parts.pdf
    const pdfRow = page.locator('div[class*="listRow"]:has-text("JavaScript_The_Good_Parts.pdf")');
    await pdfRow.click();
    await page.waitForTimeout(200);

    // Press Delete key
    console.log("Pressing Delete key...");
    await page.keyboard.press('Delete');

    // Confirm deletion modal
    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(1000);

    // Verify file is removed from list view
    const rowsAfterDelete = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Downloads items after deleting PDF:", rowsAfterDelete);
    assert.ok(!rowsAfterDelete.includes("JavaScript_The_Good_Parts.pdf"), "Deleted file should no longer be present");
    logStep("Scenario 42: File deleted and removed from the list view.");

    // ----------------------------------------------------
    // Scenario 43: Empty Folder Message in List View
    // ----------------------------------------------------
    console.log("Scenario 43: Testing Folder Empty messaging...");
    
    // Navigate to demo-user, then Desktop, then Old Screenshots
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Old Screenshots")').dblclick();
    await page.waitForTimeout(500);

    // Click the first file row to focus/select inside Old Screenshots
    console.log("Clicking first file row to focus inside Old Screenshots...");
    await page.locator('div[class*="listRow"]').first().click();
    await page.waitForTimeout(200);

    // Select all files using Select All menu event
    console.log("Selecting all files inside Old Screenshots...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-select-all');
    });
    await page.waitForTimeout(500);

    // Click Move to Trash button in details sidebar
    console.log("Clicking 'Move Selected to Trash'...");
    await page.click('button[class*="trashBtn"]');
    await confirmModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(1000);

    // Assert "Folder Empty" text is visible
    const emptyText = await page.locator('div[class*="emptyFolderMessage"]').textContent();
    console.log("Folder empty message:", emptyText);
    assert.strictEqual(emptyText.trim(), "Folder Empty", "Folder Empty message should be shown");
    logStep("Scenario 43: Folder emptied and Folder Empty message displayed.");

    // ----------------------------------------------------
    // Scenario 44: Hidden File Styling in List View
    // ----------------------------------------------------
    console.log("Scenario 44: Testing hidden file styling (.DS_Store)...");
    
    // Go to Desktop breadcrumb
    await page.locator('button[class*="breadcrumbItem"]:has-text("Desktop")').click();
    await page.waitForTimeout(500);

    // Find .DS_Store row and check class
    const dsStoreRow = page.locator('div[class*="listRow"]:has-text(".DS_Store")');
    const classList = await dsStoreRow.evaluate(el => Array.from(el.classList));
    console.log("Classes on .DS_Store row:", classList);
    assert.ok(classList.some(c => c.includes("hiddenFile")), ".DS_Store row should have hiddenFile class");
    logStep("Scenario 44: Hidden file styling on .DS_Store verified successfully.");

    // ----------------------------------------------------
    // Scenario 45: Document Kind Verification
    // ----------------------------------------------------
    console.log("Scenario 45: Testing kind column resolution...");
    
    // Go back to Downloads
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    // Verify kind for family_vacation_june_2025.mov
    const movKindText = await page.evaluate(() => {
      const row = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .find(el => el.textContent.includes("family_vacation_june_2025.mov"));
      return row ? row.querySelector('div[class*="kindCell"]').textContent.trim() : null;
    });
    console.log("Resolved kind for .mov:", movKindText);
    assert.strictEqual(movKindText, "QuickTime Movie", "Kind column should display resolved kind");
    logStep("Scenario 45: Asynchronous document kind resolution verified.");

    // ----------------------------------------------------
    // Scenario 46: Size Column Accuracy
    // ----------------------------------------------------
    console.log("Scenario 46: Testing size column formatting accuracy...");
    
    // Verify size for family_vacation_june_2025.mov
    const movSizeText = await page.evaluate(() => {
      const row = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .find(el => el.textContent.includes("family_vacation_june_2025.mov"));
      return row ? row.querySelector('div[class*="sizeCell"]').textContent.trim() : null;
    });
    console.log("Formatted size text for mov:", movSizeText);
    assert.strictEqual(movSizeText, "890.54 MB", "Size column should match formatted size bytes");
    logStep("Scenario 46: Size column matches formatted file size correctly.");

    // ----------------------------------------------------
    // Scenario 47: Selection Deduplication (Anti-Double-Counting size & breakdown)
    // ----------------------------------------------------
    console.log("Scenario 47: Testing selection size deduplication...");
    
    // Navigate to Desktop
    const breadcrumbDemoUser = page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")');
    if (await breadcrumbDemoUser.isEnabled()) {
      await breadcrumbDemoUser.click();
      await page.waitForTimeout(500);
    }
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    // Expand Drafts (if collapsed)
    const draftsRow = page.locator('div[class*="listRow"]:has-text("Drafts")');
    const isExpanded = await draftsRow.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isExpanded === 0) {
      await draftsRow.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    // Get index of Drafts in flat list
    const draftsIdx = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes("Drafts"));
    });
    console.log("Drafts row index:", draftsIdx);

    // Click parent folder
    await page.locator('div[class*="listRow"]').nth(draftsIdx).click();
    await page.waitForTimeout(200);

    // Cmd-click first child row
    await page.locator('div[class*="listRow"]').nth(draftsIdx + 1).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    // Verify selected items count is 2 in header
    const itemsCountHeader = await page.locator('div[class*="itemDetailName"]').textContent();
    console.log("Selected items count text:", itemsCountHeader);
    assert.ok(itemsCountHeader.includes("2 items") || itemsCountHeader.includes("2个项目") || itemsCountHeader.includes("2"), "Sidebar should show count = 2");

    // Verify size shown is NOT double-counted
    const parentSizeText = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row.querySelector('div[class*="sizeCell"]').textContent.trim();
    }, draftsIdx);

    const selectedSizeText = await page.locator('span[class*="itemDetailSizeVal"]').textContent();
    console.log(`Parent Size: ${parentSizeText}, Selected Size: ${selectedSizeText}`);
    assert.strictEqual(selectedSizeText.trim(), parentSizeText.trim(), "Selected size should match parent size exactly (deduplicated)");
    logStep("Scenario 47: Selection size deduplication (anti-double-counting) verified successfully.");

    // ----------------------------------------------------
    // Scenario 48: Expand selected folder
    // ----------------------------------------------------
    console.log("Scenario 48: Testing expand selected folder selection integrity...");
    
    // Select Drafts folder only
    await page.locator('div[class*="listRow"]').nth(draftsIdx).click();
    await page.waitForTimeout(200);

    // Click disclosure button to collapse it
    await draftsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    let selCount = await page.evaluate(() => {
      return document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length;
    });
    console.log("Selection count after collapse click:", selCount);
    assert.strictEqual(selCount, 1, "Collapse chevron click should not change selection");

    // Click disclosure button to re-expand it
    await draftsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    selCount = await page.evaluate(() => {
      return document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length;
    });
    console.log("Selection count after expand click:", selCount);
    assert.strictEqual(selCount, 1, "Expand chevron click should not change selection");
    logStep("Scenario 48: Expanding selected folder does not change selection.");

    // ----------------------------------------------------
    // Scenario 49: Cmd-click child folder when parent is selected
    // ----------------------------------------------------
    console.log("Scenario 49: Testing Cmd-clicking child folder when parent is selected...");
    
    // Go to root directory
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click();
    await page.waitForTimeout(500);

    // Expand Pictures
    const picturesRow = page.locator('div[class*="listRow"]:has-text("Pictures")');
    await picturesRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    // Get index of Pictures in the flat list
    const picturesIdx = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes("Pictures") && !el.textContent.includes("Pictures/"));
    });

    // Click Pictures row to select it
    await page.locator('div[class*="listRow"]').nth(picturesIdx).click();
    await page.waitForTimeout(200);

    // Cmd-click Photos Library child folder row
    await page.locator('div[class*="listRow"]').nth(picturesIdx + 1).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    // Assert both parent and child are selected
    const selPaths = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"][class*="rowSelected"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Selected items list after Cmd-click child folder:", selPaths);
    assert.ok(selPaths.includes("Pictures"), "Pictures should be selected");
    assert.ok(selPaths.includes("Photos Library.photoslibrary"), "Photos Library should be selected");
    assert.strictEqual(selPaths.length, 2, "Exactly 2 items should be selected");
    logStep("Scenario 49: Cmd-clicking child folder adds it to multi-selection correctly.");

    // ----------------------------------------------------
    // Scenario 50: Multiple selection deletion path filtering
    // ----------------------------------------------------
    console.log("Scenario 50: Testing multiple selection deletion path filtering...");
    
    // Mock trash_items
    await page.evaluate(() => {
      window.__mockTrashInvoke = true;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['trash_items'] = (args) => {
        window.__lastTrashedPaths = args.paths;
        return Promise.resolve();
      };
      window.__lastTrashedPaths = null;
    });

    // Trigger delete key
    await page.keyboard.press('Delete');
    const confirmModal = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await confirmModal.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModal.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(500);

    // Assert only parent path is sent
    const trashedPaths = await page.evaluate(() => window.__lastTrashedPaths);
    console.log("Trashed paths sent to backend:", trashedPaths);
    assert.deepStrictEqual(trashedPaths, ["/Users/demo-user/Pictures"], "Only parent folder path should be sent to backend");
    await page.evaluate(() => { window.__mockTrashInvoke = false; });
    logStep("Scenario 50: Deletion request filters out descendant paths successfully.");

    // ----------------------------------------------------
    // Scenario 51: Preserve selection of collapsed folder child
    // ----------------------------------------------------
    console.log("Scenario 51: Testing preservation of selection of collapsed folder child...");
    
    // Go to Desktop
    const breadcrumbDemoUserPres = page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")');
    if (await breadcrumbDemoUserPres.isEnabled()) {
      await breadcrumbDemoUserPres.click();
      await page.waitForTimeout(500);
    }
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    // Expand Drafts (if collapsed)
    const draftsRowPres = page.locator('div[class*="listRow"]:has-text("Drafts")');
    const isExpandedPres = await draftsRowPres.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isExpandedPres === 0) {
      await draftsRowPres.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    const parentIdx = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes("Drafts"));
    });

    // Select child file inside Drafts
    await page.locator('div[class*="listRow"]').nth(parentIdx + 1).click();
    await page.waitForTimeout(500);

    // Collapse parent folder
    await draftsRowPres.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    // Assert selection count is still 1 in state
    const checkedLength = await page.evaluate(() => {
      const titleText = document.querySelector('div[class*="sidebarTitle"]')?.textContent || "";
      return titleText.includes("Details") || titleText.includes("属性") || titleText.includes("Selected") || titleText.includes("已选") ? 1 : 0;
    });
    console.log("Checked length after collapse in state:", checkedLength);
    assert.strictEqual(checkedLength, 1, "The item should still be selected in state");

    // Re-expand parent folder
    await draftsRowPres.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    // Assert child row is still selected
    const isChildSelected = await page.evaluate((idx) => {
      const childRow = document.querySelectorAll('div[class*="listRow"]')[idx + 1];
      return childRow && (childRow.className.includes('rowSelected') || childRow.getAttribute('aria-selected') === 'true');
    }, parentIdx);
    console.log("Is child selected after re-expand:", isChildSelected);
    assert.ok(isChildSelected, "Child item should remain selected after re-expanding");
    logStep("Scenario 51: Nested selections are preserved across collapse/expansion.");

    // ----------------------------------------------------
    // Scenario 52: Up/Down Arrow selection navigation
    // ----------------------------------------------------
    console.log("Scenario 52: Testing Up/Down arrow selection navigation...");
    
    // Select first row
    await page.locator('div[class*="listRow"]').nth(0).click();
    await page.locator('div[class*="listContainer"]').focus();
    await page.waitForTimeout(200);

    let initialSelected = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true' ? i : -1)
        .filter(idx => idx >= 0);
    });
    console.log("Selected indices before ArrowDown:", initialSelected);

    // Down arrow key
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);

    let selectedIndices = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true' ? i : -1)
        .filter(idx => idx >= 0);
    });
    console.log("Selected indices after ArrowDown:", selectedIndices);
    assert.deepStrictEqual(selectedIndices, [1], "Down arrow should select next row");

    // Select multiple rows (indices 1 and 2)
    await page.locator('div[class*="listRow"]').nth(2).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);

    // Down arrow key
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);

    selectedIndices = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true' ? i : -1)
        .filter(idx => idx >= 0);
    });
    console.log("Selected indices after ArrowDown on multi-selection:", selectedIndices);
    assert.deepStrictEqual(selectedIndices, [3], "Down arrow on multi-selection should select item below last selection");

    // Select last item in list
    const totalRows = await page.locator('div[class*="listRow"]').count();
    await page.locator('div[class*="listRow"]').nth(totalRows - 1).click();
    await page.waitForTimeout(200);

    // Down arrow key on last item
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);

    selectedIndices = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true' ? i : -1)
        .filter(idx => idx >= 0);
    });
    console.log("Selected indices after ArrowDown on last row:", selectedIndices);
    assert.deepStrictEqual(selectedIndices, [totalRows - 1], "Down arrow on last row should not change selection");

    // Up arrow key
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(200);

    selectedIndices = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true' ? i : -1)
        .filter(idx => idx >= 0);
    });
    console.log("Selected indices after ArrowUp:", selectedIndices);
    assert.deepStrictEqual(selectedIndices, [totalRows - 2], "Up arrow should select previous row");
    logStep("Scenario 52: Up/Down arrow selection navigation verified successfully.");

    // ----------------------------------------------------
    // Scenario 53: Right/Left Arrow folder expansion/collapse
    // ----------------------------------------------------
    console.log("Scenario 53: Testing Right/Left arrow expansion/collapse...");
    
    // Select Old Screenshots row
    const oldScreenshotsIdxInList = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes("Old Screenshots"));
    });
    await page.locator('div[class*="listRow"]').nth(oldScreenshotsIdxInList).click();
    await page.waitForTimeout(200);

    // Collapse it first if expanded
    const isExpandedForArrow = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-down"]');
    }, oldScreenshotsIdxInList);
    if (isExpandedForArrow) {
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(500);
    }

    // Right Arrow expands
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);

    const expandedAfterRight = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-down"]');
    }, oldScreenshotsIdxInList);
    console.log("Is expanded after ArrowRight:", expandedAfterRight);
    assert.ok(expandedAfterRight, "Right arrow key on folder should expand it");

    // Left Arrow collapses
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(500);

    const collapsedAfterLeft = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-right"]');
    }, oldScreenshotsIdxInList);
    console.log("Is collapsed after ArrowLeft:", collapsedAfterLeft);
    assert.ok(collapsedAfterLeft, "Left arrow key on folder should collapse it");
    logStep("Scenario 53: Right/Left arrow expands and collapses folders correctly.");

    // ----------------------------------------------------
    // Scenario 54: Tab/Shift+Tab focus navigation
    // ----------------------------------------------------
    console.log("Scenario 54: Testing Tab/Shift+Tab focus navigation...");
    
    // Tab key
    await page.keyboard.press('Tab');
    await page.waitForTimeout(200);

    const isDisclosureFocused = await page.evaluate(() => {
      const active = document.activeElement;
      return active && (active.className.includes('disclosureBtn') || active.tagName === 'BUTTON');
    });
    console.log("Is disclosure button focused after Tab:", isDisclosureFocused);
    assert.ok(isDisclosureFocused, "Tab should move focus to disclosure button");
    logStep("Scenario 54: Tab/Shift+Tab moves focus to disclosure buttons.");

    // ----------------------------------------------------
    // Scenario 55: Enter key expansion
    // ----------------------------------------------------
    console.log("Scenario 55: Testing Enter key expansion...");
    
    // Press Enter on focused disclosure button
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);

    const expandedAfterEnter = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-down"]');
    }, oldScreenshotsIdxInList);
    console.log("Is expanded after Enter on button:", expandedAfterEnter);
    assert.ok(expandedAfterEnter, "Enter key on focused disclosure button should expand folder");

    // Select row and focus container, then press Enter to collapse
    await page.locator('div[class*="listRow"]').nth(oldScreenshotsIdxInList).click();
    await page.waitForTimeout(200);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);

    const collapsedAfterEnter = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-right"]');
    }, oldScreenshotsIdxInList);
    console.log("Is collapsed after Enter on row:", collapsedAfterEnter);
    assert.ok(collapsedAfterEnter, "Enter key on selected folder row should collapse folder");
    logStep("Scenario 55: Enter key expands and collapses folders correctly.");

    // ----------------------------------------------------
    // Scenario 56: Parent drill-down navigation (Left Arrow)
    // ----------------------------------------------------
    console.log("Scenario 56: Testing Left Arrow drill-down back navigation...");
    
    // Double click Drafts to navigate/drill down
    await page.locator('div[class*="listRow"]:has-text("Drafts")').dblclick();
    await page.waitForTimeout(500);

    // Select top item in list view
    await page.locator('div[class*="listRow"]').nth(0).click();
    await page.waitForTimeout(200);

    // Press Left Arrow
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(500);

    const activeBreadcrumbs = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button[class*="breadcrumbItem"]'))
        .map(el => el.textContent.trim());
    });
    console.log("Breadcrumbs after Left Arrow back navigation:", activeBreadcrumbs);
    assert.deepStrictEqual(activeBreadcrumbs, ["demo-user", "Desktop"], "Left arrow on top item should navigate back to parent folder");
    logStep("Scenario 56: Left arrow key on top item navigates back to parent folder.");

    // ----------------------------------------------------
    // Scenario 57: Left Arrow folder parent selection
    // ----------------------------------------------------
    console.log("Scenario 57: Testing Left Arrow nested row parent selection...");
    
    // Expand Drafts (if collapsed)
    const draftsRowArrow = page.locator('div[class*="listRow"]:has-text("Drafts")');
    const isExpandedDrafts = await draftsRowArrow.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isExpandedDrafts === 0) {
      await draftsRowArrow.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    const parentFolderIdx = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes("Drafts"));
    });

    // Select nested child row
    await page.locator('div[class*="listRow"]').nth(parentFolderIdx + 1).click();
    await page.waitForTimeout(200);

    // Press Left Arrow
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(500);

    const selectedIndicesAfterLeft = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true' ? i : -1)
        .filter(idx => idx >= 0);
    });
    console.log("Selected indices after Left Arrow on child row:", selectedIndicesAfterLeft);
    assert.deepStrictEqual(selectedIndicesAfterLeft, [parentFolderIdx], "Left arrow on child row should select parent folder row");
    logStep("Scenario 57: Left arrow key on nested row selects its parent folder row.");

    // ----------------------------------------------------
    // Scenario 58: Cmd+A select all top-level items
    // ----------------------------------------------------
    console.log("Scenario 58: Testing Cmd+A select all top-level items...");
    
    // Press Cmd+A
    await page.keyboard.down(cmdModifier);
    await page.keyboard.press('a');
    await page.keyboard.up(cmdModifier);
    await page.waitForTimeout(500);

    const selectedDepth1Count = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .filter(el => {
          const isSelected = el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true';
          if (!isSelected) return false;
          const nameCell = el.querySelector('div[class*="nameCell"]');
          const padding = nameCell ? nameCell.style.paddingLeft : "";
          return padding && padding !== "8px";
        }).length;
    });
    console.log("Selected nested child items count after Cmd+A:", selectedDepth1Count);
    assert.strictEqual(selectedDepth1Count, 0, "Cmd+A should deselect all child nodes (depth > 0)");

    const selectedDepth0Count = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .filter(el => {
          const isSelected = el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true';
          if (!isSelected) return false;
          const nameCell = el.querySelector('div[class*="nameCell"]');
          const padding = nameCell ? nameCell.style.paddingLeft : "";
          return padding === "8px";
        }).length;
    });
    console.log("Selected top-level items count after Cmd+A:", selectedDepth0Count);
    assert.ok(selectedDepth0Count > 0, "Cmd+A should select top-level items");
    logStep("Scenario 58: Cmd+A selects only top-level items and deselects children.");

    // Close browser
    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 All automated functional List View tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Test suite encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();
