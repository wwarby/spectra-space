import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Welcome)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });
  const page = await context.newPage();
  page.on('pageerror', exception => {
    console.error(`Uncaught exception:`, exception);
  });
  page.on('console', msg => {
    console.log(`BROWSER CONSOLE: [${msg.type()}] ${msg.text()}`);
  });

  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  try {
    // ----------------------------------------------------
    // Scenario: Scan Home Directory (Non-Demo Data) & Cancel Scan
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
    // Scenario: Backdrop Click on Welcome Screen When User Hasn't Scanned
    // ----------------------------------------------------
    console.log("Navigating to welcome screen for backdrop click test (no scan)...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Verify we are on the welcome screen
    const welcomeScreen = page.locator('div[class*="welcomeScreen"]');
    await welcomeScreen.waitFor({ state: 'visible', timeout: 5000 });

    // Perform backdrop click (clicking exactly on the welcome screen container outside the card)
    console.log("Clicking the welcome screen background...");
    await welcomeScreen.click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(500);

    // Assert that we are STILL on the welcome screen (upgrade banner is still visible)
    const welcomeUpgradeBannerAfterClick = page.locator('div[class*="proUpgradeNudgeBanner"]');
    assert.ok(await welcomeUpgradeBannerAfterClick.isVisible(), "Should remain on the welcome screen after background click if no scan was performed");
    logStep("Backdrop click ignored when no scan has been performed in current session.");

    // ----------------------------------------------------
    // Scenario: Welcome Screen in Free Mode
    // ----------------------------------------------------
    console.log("Navigating to welcome screen for Free Mode test...");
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
    // Scenario: Click Gated Buttons in Free Mode & Verify Paywall
    // ----------------------------------------------------
    console.log("Testing clicks on gated buttons in Free Mode...");

    // Setup window overrides and clear invokes list
    await page.evaluate(() => {
      window.__mockIsDev = false;
      window.__invokes = []; // Reset tracked invokes
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['select_directory'] = () => Promise.resolve('/Mock/Selected/Path');
    });

    const upgradeModal = page.locator('div[role="dialog"] h2:has-text("Upgrade to Pro")');
    const cancelModalBtn = page.locator('div[role="dialog"] button:has-text("Cancel")');

    // 1. Click "Select a Folder & Scan"
    console.log("Clicking 'Select a Folder & Scan' button...");
    await selectFolderBtn.click();
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed when clicking gated Select Folder button.");

    // Close the upgrade modal
    await cancelModalBtn.click();
    await upgradeModal.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Upgrade modal closed successfully.");

    // 2. Click "Scan Whole Hard Drive"
    console.log("Clicking 'Scan Whole Hard Drive' button...");
    await scanWholeDiskBtn.click();
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed when clicking gated Scan Whole Hard Drive button.");

    // Close the upgrade modal
    await cancelModalBtn.click();
    await upgradeModal.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Upgrade modal closed successfully.");

    // 3. Click "Duplicate Finder"
    console.log("Clicking 'Duplicate Finder' button...");
    await duplicateFinderBtn.click();
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed when clicking gated Duplicate Finder button.");

    // Close the upgrade modal
    await cancelModalBtn.click();
    await upgradeModal.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Upgrade modal closed successfully.");

    // Verify no restricted actions (like select_directory) were invoked
    const selectDirInvoked = await page.evaluate(() => {
      return (window.__invokes || []).some(inv => inv.cmd === 'select_directory');
    });
    assert.ok(!selectDirInvoked, "select_directory should NOT have been invoked for gated features");
    logStep("Confirmed no restricted directory picker commands were invoked.");

    // ----------------------------------------------------
    // Scenario: Welcome Screen in Pro Mode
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

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 Welcome functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Welcome tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();
