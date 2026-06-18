import { chromium } from 'playwright';
import assert from 'assert';

const cmdModifier = process.platform === 'darwin' ? 'Meta' : 'Control';

(async () => {
  console.log("Starting functional UI tests (macOS Sandbox Deletion Tooltips)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });

  // Mock tree structure
  const mockTree = {
    path: "/Users/mock-user",
    name: "mock-user",
    is_dir: true,
    size: 5000,
    children: [
      {
        path: "/Users/mock-user/deletable_file.txt",
        name: "deletable_file.txt",
        is_dir: false,
        size: 500
      },
      {
        path: "/Users/mock-user/deletable_folder",
        name: "deletable_folder",
        is_dir: true,
        size: 1000,
        children: []
      },
      {
        path: "/System/Library/Fonts/SFNS.ttf",
        name: "SFNS.ttf",
        is_dir: false,
        size: 2000
      },
      {
        path: "/Library/Logs",
        name: "Logs",
        is_dir: true,
        size: 1500
      }
    ]
  };

  // Add Init Script mocks to guarantee they are registered before React mounts
  await context.addInitScript((tree) => {
    if (!window.__mockInvokes) window.__mockInvokes = {};
    window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
    window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
    window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
    window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(true); // Force sandboxed mode!
    window.__mockInvokes['start_scan'] = () => Promise.resolve({ tree, blocked_time_ms: 0 });
    window.__mockInvokes['get_directory_children'] = (args) => {
      const findNode = (node, targetPath) => {
        if (node.path === targetPath) return node;
        if (node.is_dir && node.children) {
          for (const child of node.children) {
            const res = findNode(child, targetPath);
            if (res) return res;
          }
        }
        return null;
      };
      const targetNode = findNode(tree, args.path);
      return Promise.resolve(targetNode ? targetNode.children || [] : []);
    };
    window.__scannedTree = tree;
  }, mockTree);

  const page = await context.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  try {
    // Navigate to welcome screen
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Scanning Home Directory with custom Sandboxed Tree...");
    await page.click('button:has-text("Scan Home Directory")');

    // Wait for column view layout to load
    await page.waitForSelector('div[class*="finderColumn"]', { timeout: 10000 });
    logStep("Sandboxed scan loaded and Column View displayed.");

    // ----------------------------------------------------
    // Case 1: Select normal deletable file
    // ----------------------------------------------------
    console.log("Selecting deletable_file.txt...");
    const deletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("deletable_file.txt")');
    await deletableFileItem.click();
    await page.waitForTimeout(500);

    // Verify Delete Button text is "Move to Trash" (not Reveal in Finder)
    const trashBtn = page.locator('button[class*="trashBtn"]');
    const trashBtnText = await trashBtn.textContent();
    console.log("Trash button text (deletable file):", trashBtnText.trim());
    assert.ok(trashBtnText.includes("Move to Trash") || trashBtnText.includes("Move 1 Item to Trash"), "Should be standard Trash text");
    assert.ok(!await trashBtn.isDisabled(), "Button should be active");

    // Tooltip should not be rendered
    const tooltip = page.locator('div[class*="tooltipBubble"]');
    assert.strictEqual(await tooltip.count(), 0, "Tooltip should not exist for deletable file");
    logStep("Case 1: Deletable file selection behaves normally (active, standard name, no tooltip).");

    // ----------------------------------------------------
    // Case 2: Select single undeletable/sandboxed file
    // ----------------------------------------------------
    console.log("Selecting SFNS.ttf (undeletable file)...");
    const undeletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("SFNS.ttf")');
    await undeletableFileItem.click();
    await page.waitForTimeout(500);

    // Verify Button Text changes to "Reveal in Finder to Delete" and is ACTIVE
    const revealFileBtnText = await trashBtn.textContent();
    console.log("Trash button text (single undeletable file):", revealFileBtnText.trim());
    assert.ok(revealFileBtnText.includes("Reveal in Finder to Delete"), "Button text should be Reveal in Finder to Delete");
    assert.ok(!await trashBtn.isDisabled(), "Button should be active (to trigger Reveal in Finder)");

    // Tooltip should be present and contain "This file cannot be moved to Trash"
    const singleFileTooltipText = await tooltip.textContent();
    console.log("Tooltip text (single undeletable file):", singleFileTooltipText.trim());
    assert.ok(singleFileTooltipText.includes("This file cannot be moved to Trash directly due to macOS sandbox restrictions."), "Tooltip should mention file and sandbox restrictions");
    logStep("Case 2: Single undeletable file selection changes name to Reveal in Finder and shows file-specific tooltip.");

    // ----------------------------------------------------
    // Case 3: Select single undeletable/sandboxed folder
    // ----------------------------------------------------
    console.log("Selecting Logs (undeletable folder)...");
    const undeletableFolderItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Logs")');
    await undeletableFolderItem.click();
    await page.waitForTimeout(500);

    // Verify Button Text is "Reveal in Finder to Delete" and ACTIVE
    const revealFolderBtnText = await trashBtn.textContent();
    console.log("Trash button text (single undeletable folder):", revealFolderBtnText.trim());
    assert.ok(revealFolderBtnText.includes("Reveal in Finder to Delete"), "Button text should be Reveal in Finder to Delete");
    assert.ok(!await trashBtn.isDisabled(), "Button should be active");

    // Tooltip should mention "This folder cannot be moved to Trash"
    const singleFolderTooltipText = await tooltip.textContent();
    console.log("Tooltip text (single undeletable folder):", singleFolderTooltipText.trim());
    assert.ok(singleFolderTooltipText.includes("This folder cannot be moved to Trash directly due to macOS sandbox restrictions."), "Tooltip should mention folder and sandbox restrictions");
    logStep("Case 3: Single undeletable folder selection changes name to Reveal in Finder and shows folder-specific tooltip.");

    // ----------------------------------------------------
    // Case 4: Multiple selection containing an undeletable item
    // ----------------------------------------------------
    console.log("Multi-selecting SFNS.ttf (undeletable) and deletable_file.txt...");
    // We already have Logs selected. Let's Command-click SFNS.ttf to select both
    await undeletableFileItem.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    // Verify button is disabled
    assert.ok(await trashBtn.isDisabled(), "Button should be disabled when multiple items selected contain an undeletable item");

    // Tooltip should be present and contain "Some of the selected files cannot be moved to Trash"
    const multiTooltipText = await tooltip.textContent();
    console.log("Tooltip text (multi-selection containing undeletable):", multiTooltipText.trim());
    assert.ok(multiTooltipText.includes("Some of the selected files cannot be moved to Trash directly due to macOS sandbox restrictions."), "Tooltip should show multiple-item sandbox warning");
    logStep("Case 4: Multi-selection with undeletable item disables button and shows multiple-item tooltip.");

    // ----------------------------------------------------
    // Case 5: Multiple selection containing only deletable items
    // ----------------------------------------------------
    console.log("Multi-selecting deletable_file.txt and deletable_folder...");
    // Start a new single selection by clicking deletable_file.txt
    await deletableFileItem.click();
    await page.waitForTimeout(200);
    // Command-click deletable_folder to select both deletable items
    const deletableFolderItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("deletable_folder")');
    await deletableFolderItem.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    // Verify button is ACTIVE and text matches "Move 2 Items to Trash" or standard text
    assert.ok(!await trashBtn.isDisabled(), "Button should be active for multiple deletable selection");
    const multiDeletableBtnText = await trashBtn.textContent();
    console.log("Trash button text (multi-selection deletable):", multiDeletableBtnText.trim());
    assert.ok(multiDeletableBtnText.includes("Move 2 Items to Trash") || multiDeletableBtnText.includes("Move items to Trash"), "Should show multiple item move text");

    // Tooltip should NOT exist
    assert.strictEqual(await tooltip.count(), 0, "Tooltip should not exist for multi-selection of only deletable items");
    logStep("Case 5: Multi-selection of only deletable items behaves normally (active, no tooltip).");

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 All Sandbox Deletion Tooltip functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Sandbox Deletion Tooltip tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();
