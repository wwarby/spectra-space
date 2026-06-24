import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Scanning Screen)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });

  // Inject mocks before page loads to persist across reloads
  await context.addInitScript(() => {
    if (!window.__mockInvokes) window.__mockInvokes = {};
    window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
    window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
    window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
    window.__mockInvokes['start_scan'] = () => new Promise(() => {}); // never resolves
    window.__mockInvokes['cancel_scan'] = () => {
      window.__cancelScanCalled = true;
      return Promise.resolve();
    };
    window.__mockInvokes['clear_scan_state'] = () => {
      window.__clearScanStateCalled = true;
      return Promise.resolve();
    };
    window.__mockInvokes['select_directory'] = () => {
      const mockPath = localStorage.getItem('spectra-space-mock-select-dir') || '/Users/mock-user';
      return Promise.resolve(mockPath);
    };
    window.__cancelScanCalled = false;
    window.__clearScanStateCalled = false;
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
    // Scenario 1: Scan Progress stats and cancel
    // ----------------------------------------------------
    console.log("Navigating to welcome screen for cancellation and stats test...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Setup mocks
    await page.evaluate(() => {
      window.__invokes = [];
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['start_scan'] = () => new Promise(() => {}); // never resolves
      window.__mockInvokes['cancel_scan'] = () => {
        window.__cancelScanCalled = true;
        return Promise.resolve();
      };
      window.__mockInvokes['clear_scan_state'] = () => {
        window.__clearScanStateCalled = true;
        return Promise.resolve();
      };
      window.__cancelScanCalled = false;
      window.__clearScanStateCalled = false;
    });

    console.log("Clicking 'Scan Home Directory'...");
    await page.click('button:has-text("Scan Home Directory")');

    // Wait for the Scanning Screen cancel button to be visible
    const cancelScanBtn = page.locator('button:has-text("Cancel Scan")');
    await cancelScanBtn.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Scanning screen is visible.");

    // Trigger mock progress updates
    console.log("Emitting mock scan-progress event...");
    await page.evaluate(() => {
      if (window.__mockEventListeners && window.__mockEventListeners["scan-progress"]) {
        window.__mockEventListeners["scan-progress"].forEach(h => h({
          payload: {
            current_path: "/Users/mock-user/Downloads/large_file.mov",
            files_scanned: 15420,
            bytes_scanned: 120560000000, // ~120 GB
            top_level_total: 10,
            top_level_done: 4
          }
        }));
      }
    });
    await page.waitForTimeout(500);

    // Verify stats updates
    const filesFoundVal = await page.locator('div[class*="scanStatLabel"]:has-text("Files Found") + div').textContent();
    assert.strictEqual(filesFoundVal.trim(), "15,420", "Files found stat should be 15,420");

    const spaceComputedVal = await page.locator('div[class*="scanStatLabel"]:has-text("Space Computed") + div').textContent();
    assert.ok(spaceComputedVal.includes("112.28 GB") || spaceComputedVal.includes("120.56"), "Space computed stat should format correctly");

    const itemsProcessedLabel = await page.locator('div:has(> span:has-text("Top level items processed")) > span').nth(1).textContent();
    assert.strictEqual(itemsProcessedLabel.trim(), "4 / 10", "Items processed label should show 4 / 10");

    // Verify progress bar width (40%)
    const progressFill = page.locator('div[class*="progressFill"]');
    const fillStyle = await progressFill.getAttribute("style");
    assert.ok(fillStyle.includes("width: 40%"), "Progress bar fill style should have width: 40%");
    logStep("Progress bar, stats cards, and processed counters render correct values.");

    // Click cancel
    console.log("Clicking 'Cancel Scan'...");
    await cancelScanBtn.click();
    await page.waitForTimeout(1000);

    const cancelCalled = await page.evaluate(() => window.__cancelScanCalled);
    const clearCalled = await page.evaluate(() => window.__clearScanStateCalled);
    assert.ok(cancelCalled, "Tauri cancel_scan command should be invoked");
    assert.ok(clearCalled, "Tauri clear_scan_state command should be invoked");

    // Verify we are back to the welcome screen (upgrade banner is visible)
    const welcomeUpgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await welcomeUpgradeBanner.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Successfully cancelled scan and returned to the welcome screen.");

    // ----------------------------------------------------
    // Scenario 2: Cloud Storage Provider Warnings
    // ----------------------------------------------------
    console.log("Testing cloud storage warning banners...");
    const cloudPaths = [
      { path: "/Users/mock-user/Library/CloudStorage/GoogleDrive-user", provider: "Google Drive" },
      { path: "/Users/mock-user/Dropbox", provider: "Dropbox" },
      { path: "/Users/mock-user/OneDrive", provider: "OneDrive" },
      { path: "/Users/mock-user/Library/Mobile Documents/com~apple~CloudDocs", provider: "iCloud" }
    ];

    for (const testCase of cloudPaths) {
      console.log(`Setting directory picker to return: ${testCase.path}`);
      await page.evaluate((mockPath) => {
        localStorage.setItem('spectra-space-pro', 'true'); // Pro to click select folder
        localStorage.setItem('spectra-space-mock-select-dir', mockPath);
      }, testCase.path);

      await page.reload();
      await page.waitForTimeout(500);

      // Click folder select button
      console.log("Clicking Select Folder button...");
      await page.click('button:has-text("Select a Folder & Scan")');

      // Wait for scanning screen
      const cloudAlert = page.locator('div[role="alert"]');
      await cloudAlert.waitFor({ state: 'visible', timeout: 5000 });

      const alertText = await cloudAlert.textContent();
      console.log(`Warning text: ${alertText.trim()}`);
      assert.ok(alertText.includes(testCase.provider), `Warning text should mention ${testCase.provider}`);
      logStep(`Cloud warning correctly displayed for ${testCase.provider} path.`);

      // Cancel scan to reset
      await page.click('button:has-text("Cancel Scan")');
      await page.waitForTimeout(500);
    }

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 Scanning Screen functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Scanning Screen tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();