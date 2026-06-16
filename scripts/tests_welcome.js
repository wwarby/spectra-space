import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Welcome)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });
  const page = await context.newPage();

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
