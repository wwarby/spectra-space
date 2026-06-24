import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Welcome)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });

  // Inject delayed disk space mock conditionally based on localStorage
  await context.addInitScript(() => {
    if (!window.__mockInvokes) window.__mockInvokes = {};
    window.__mockInvokes['get_disk_space'] = () => {
      const delayed = localStorage.getItem('spectra-space-mock-delayed-disk') === 'true';
      if (delayed) {
        return new Promise(resolve => {
          window.__resolveDiskSpace = () => resolve({ available: 200000000000, total: 500000000000 });
        });
      }
      return Promise.resolve({ available: 200000000000, total: 500000000000 });
    };
    window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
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
    // Scenario: Settings Button Opens SettingsModal
    // ----------------------------------------------------
    console.log("\n--- Scenario: Settings Button Opens SettingsModal ---");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const settingsBtn = page.locator('button[class*="settingsBtn"]');
    await settingsBtn.waitFor({ state: 'visible', timeout: 5000 });
    console.log("Clicking settings button...");
    await settingsBtn.click();

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("SettingsModal opened successfully via header button click.");

    const closeBtn = page.locator('button[class*="closeX"]');
    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("SettingsModal closed successfully.");

    // ----------------------------------------------------
    // Scenario: Disk Space Diagnostic Panel (Loading & Populated)
    // ----------------------------------------------------
    console.log("\n--- Scenario: Disk Space Diagnostic Panel (Loading & Populated) ---");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.setItem('spectra-space-mock-delayed-disk', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);

    // Verify "Loading..." and "Loading storage info"
    const loadingVal = page.locator('span[class*="widgetVal"]:has-text("Loading...")');
    const loadingInfo = page.locator('span:has-text("Loading storage info")');
    await loadingVal.waitFor({ state: 'visible', timeout: 3000 });
    await loadingInfo.waitFor({ state: 'visible', timeout: 3000 });
    logStep("Disk space loading placeholders are visible.");

    // Resolve the promise and clear the delay flag
    await page.evaluate(() => {
      if (window.__resolveDiskSpace) window.__resolveDiskSpace();
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.waitForTimeout(500);

    // Verify populated stats
    const freeVal = page.locator('span[class*="widgetVal"]:has-text("40% free")');
    const diskStatsRow = page.locator('div[class*="diskStatsRow"]');
    await freeVal.waitFor({ state: 'visible', timeout: 3000 });
    const statsText = await diskStatsRow.textContent();
    assert.ok(statsText.includes("300 GB used"), "Disk space stats should show 300 GB used");
    assert.ok(statsText.includes("500 GB total"), "Disk space stats should show 500 GB total");
    logStep("Disk space stats populated correctly.");

    // ----------------------------------------------------
    // Scenario: Nudge Banner Keyboard Activation (Enter/Space)
    // ----------------------------------------------------
    console.log("\n--- Scenario: Nudge Banner Keyboard Activation ---");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const nudgeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await nudgeBanner.waitFor({ state: 'visible', timeout: 5000 });

    const upgradeModal = page.locator('div[role="dialog"] h2:has-text("Upgrade to Pro")');
    const cancelModalBtn = page.locator('div[role="dialog"] button:has-text("Cancel")');

    // Enter Keydown
    console.log("Triggering keydown Enter on nudge banner...");
    await nudgeBanner.focus();
    await page.keyboard.press("Enter");
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed via Enter keypress.");

    // Close the upgrade modal
    await cancelModalBtn.click();
    await upgradeModal.waitFor({ state: 'hidden', timeout: 5000 });

    // Space Keydown
    console.log("Triggering keydown Space on nudge banner...");
    await nudgeBanner.focus();
    await page.keyboard.press("Space");
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed via Space keypress.");

    // Close the upgrade modal
    await cancelModalBtn.click();
    await upgradeModal.waitFor({ state: 'hidden', timeout: 5000 });

    // ----------------------------------------------------
    // Scenario: Scan Home Directory (Non-Demo Data) & Cancel Scan
    // ----------------------------------------------------
    console.log("\n--- Scenario: Scan Home Directory (Non-Demo Data) & Cancel Scan ---");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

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

    // Verify we are back to the welcome screen
    const welcomeUpgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await welcomeUpgradeBanner.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Successfully cancelled scan and returned to the welcome screen.");

    // ----------------------------------------------------
    // Scenario: Backdrop Click / onCancel Back-navigation (when scanResult exists)
    // ----------------------------------------------------
    console.log("\n--- Scenario: Backdrop Click / onCancel Back-navigation ---");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Run a demo scan to populate scanResult (in demo mode, clicking Scan Home Directory immediately finishes)
    console.log("Clicking Scan Home Directory in Demo mode...");
    await page.click('button:has-text("Scan Home Directory")');

    // Wait for results screen
    const resultsWorkspace = page.locator('div[class*="resultsWorkspace"]');
    await resultsWorkspace.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Navigated to ResultsScreen.");

    // Click "New Scan" to return to WelcomeScreen
    console.log("Clicking 'New Scan' button...");
    const newScanBtn = page.locator('button[class*="newScanBtn"]');
    await newScanBtn.click();

    // Verify we are back to the Welcome screen
    const welcomeScreen = page.locator('div[class*="welcomeScreen"]');
    await welcomeScreen.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Returned to Welcome screen (previous scan results kept in memory).");

    // Click the backdrop of the WelcomeScreen to go back to ResultsScreen
    console.log("Clicking backdrop of WelcomeScreen...");
    await welcomeScreen.click({ position: { x: 5, y: 5 } });

    // Verify we are back to ResultsScreen
    await resultsWorkspace.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Backdrop click successfully returned to the previous scan result.");

    // ----------------------------------------------------
    // Scenario: Backdrop Click on Welcome Screen When User Hasn't Scanned
    // ----------------------------------------------------
    console.log("\n--- Scenario: Backdrop Click on Welcome Screen When User Hasn't Scanned ---");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Verify we are on the welcome screen
    await welcomeScreen.waitFor({ state: 'visible', timeout: 5000 });

    // Perform backdrop click
    console.log("Clicking the welcome screen background...");
    await welcomeScreen.click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(500);

    // Assert that we are STILL on the welcome screen
    const welcomeUpgradeBannerAfterClick = page.locator('div[class*="proUpgradeNudgeBanner"]');
    assert.ok(await welcomeUpgradeBannerAfterClick.isVisible(), "Should remain on the welcome screen after background click if no scan was performed");
    logStep("Backdrop click ignored when no scan has been performed in current session.");

    // ----------------------------------------------------
    // Scenario: Scan Error Message Display
    // ----------------------------------------------------
    console.log("\n--- Scenario: Scan Error Message Display ---");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['start_scan'] = () => Promise.reject(new Error("Path does not exist"));
    });

    console.log("Clicking 'Scan Home Directory' to trigger error...");
    await page.click('button:has-text("Scan Home Directory")');

    const errorMsgContainer = page.locator('div[class*="errorMessage"]');
    await errorMsgContainer.waitFor({ state: 'visible', timeout: 5000 });
    const errorText = await errorMsgContainer.textContent();
    assert.strictEqual(errorText.trim(), "Path does not exist.", "Error message should match directory path not exist");
    logStep("Error message for failed scan displayed correctly on Welcome screen.");

    // ----------------------------------------------------
    // Scenario: Welcome Screen in Free Mode
    // ----------------------------------------------------
    console.log("\n--- Scenario: Welcome Screen in Free Mode ---");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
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
    console.log("\n--- Scenario: Click Gated Buttons in Free Mode & Verify Paywall ---");

    // Setup window overrides and clear invokes list
    await page.evaluate(() => {
      window.__mockIsDev = false;
      window.__invokes = []; // Reset tracked invokes
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['select_directory'] = () => Promise.resolve('/Mock/Selected/Path');
    });

    const cancelModalBtn2 = page.locator('div[role="dialog"] button:has-text("Cancel")');

    // 1. Click "Select a Folder & Scan"
    console.log("Clicking 'Select a Folder & Scan' button...");
    await selectFolderBtn.click();
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed when clicking gated Select Folder button.");

    // Close the upgrade modal
    await cancelModalBtn2.click();
    await upgradeModal.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Upgrade modal closed successfully.");

    // 2. Click "Scan Whole Hard Drive"
    console.log("Clicking 'Scan Whole Hard Drive' button...");
    await scanWholeDiskBtn.click();
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed when clicking gated Scan Whole Hard Drive button.");

    // Close the upgrade modal
    await cancelModalBtn2.click();
    await upgradeModal.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Upgrade modal closed successfully.");

    // 3. Click "Duplicate Finder"
    console.log("Clicking 'Duplicate Finder' button...");
    await duplicateFinderBtn.click();
    await upgradeModal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Upgrade modal is displayed when clicking gated Duplicate Finder button.");

    // Close the upgrade modal
    await cancelModalBtn2.click();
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
    console.log("\n--- Scenario: Welcome Screen in Pro Mode ---");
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