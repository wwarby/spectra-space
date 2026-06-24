import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Upgrade, Sandbox, Success Modals)...");
  const browser = await chromium.launch({ headless: true });

  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 },
    permissions: ['clipboard-read', 'clipboard-write']
  });

  // Inject mocks to survive page reload
  await context.addInitScript(() => {
    if (!window.__mockInvokes) window.__mockInvokes = {};
    window.__mockInvokes['check_app_sandboxed'] = () => {
      const isSandboxedVal = localStorage.getItem('spectra-space-mock-sandboxed') === 'true';
      return Promise.resolve(isSandboxedVal);
    };

    window.__lastCopiedPath = null;
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.__lastCopiedPath = text;
        }
      },
      configurable: true
    });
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
    // Scenario 1: Paywall Gating & UpgradeModal in Sandboxed Mode
    // ----------------------------------------------------
    console.log("Testing UpgradeModal in Sandboxed Mode...");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Setup mocks
    await page.evaluate(() => {
      window.__purchaseProCalled = false;
      window.__restorePurchasesCalled = false;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(true);
      window.__mockInvokes['purchase_pro_appstore'] = () => {
        window.__purchaseProCalled = true;
        return Promise.resolve();
      };
      window.__mockInvokes['restore_purchases_appstore'] = () => {
        window.__restorePurchasesCalled = true;
        return Promise.resolve();
      };
    });

    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const upgradeModalTitle = page.locator('h2[class*="title"]:has-text("Upgrade to Pro")');

    // Click gated button to open UpgradeModal
    console.log("Clicking 'Select a Folder & Scan' button...");
    await selectFolderBtn.click();
    await upgradeModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("UpgradeModal opens on clicking Pro-locked select folder button.");

    // Verify App Store / Sandboxed mode buttons (Buy, Restore)
    const buyBtn = page.locator('button:has-text("Buy Pro — $9.99")');
    const restoreBtn = page.locator('button:has-text("Restore Purchases")');
    await buyBtn.waitFor({ state: 'visible', timeout: 2000 });
    await restoreBtn.waitFor({ state: 'visible', timeout: 2000 });

    // Click Buy Pro
    console.log("Clicking Buy Pro...");
    await buyBtn.click();
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => window.__purchaseProCalled), "purchase_pro_appstore should be called");

    // Click Restore
    console.log("Clicking Restore Purchases...");
    await restoreBtn.click();
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => window.__restorePurchasesCalled), "restore_purchases_appstore should be called");

    // Close UpgradeModal via Escape key
    console.log("Dismissing modal via Escape...");
    await page.keyboard.press("Escape");
    await upgradeModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("UpgradeModal dismissed via Escape key.");

    // Re-open and close via backdrop click
    await selectFolderBtn.click();
    await upgradeModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    console.log("Dismissing modal via backdrop click...");
    const backdropOverlay = page.locator('div[class*="overlay"]');
    await backdropOverlay.click({ position: { x: 5, y: 5 } });
    await upgradeModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("UpgradeModal dismissed via backdrop overlay click.");

    // ----------------------------------------------------
    // Scenario 2: UpgradeModal in Unsandboxed/Direct Mode
    // ----------------------------------------------------
    console.log("Testing UpgradeModal in Direct Mode...");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
    });
    await page.reload();
    await page.waitForTimeout(500);

    // Setup mocks
    await page.evaluate(() => {
      window.__lastOpenedUrl = null;
      window.__enterLicenseKeyArgs = null;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(false);
      window.__mockInvokes['open_url'] = (args) => {
        window.__lastOpenedUrl = args.url;
        return Promise.resolve();
      };
      window.__mockInvokes['enter_license_key'] = (args) => {
        window.__enterLicenseKeyArgs = args;
        return Promise.resolve({ status: "active", key: args.key });
      };
    });

    console.log("Clicking 'Select a Folder & Scan' button...");
    await selectFolderBtn.click();
    await upgradeModalTitle.waitFor({ state: 'visible', timeout: 5000 });

    // Verify Buy License button opens website store URL
    const buyLicenseBtn = page.locator('button:has-text("Buy License")');
    await buyLicenseBtn.click();
    await page.waitForTimeout(200);
    const openedUrl = await page.evaluate(() => window.__lastOpenedUrl);
    assert.strictEqual(openedUrl, "https://store.spectraspace.app", "Should open correct checkout page URL");
    logStep("Buy License button opens store checkout URL.");

    // License input validation
    const licenseInput = page.locator('input[placeholder*="XXXXX-XXXXX"]');
    const activateBtn = page.locator('button:has-text("Activate")');
    
    // Check initially disabled
    assert.ok(await activateBtn.isDisabled(), "Activate button should be disabled initially");

    // Check too short key
    await licenseInput.fill("SPECTRA");
    await page.waitForTimeout(100);
    assert.ok(await activateBtn.isDisabled(), "Activate button should remain disabled if key is < 25 chars");

    // Fill valid key
    await licenseInput.click();
    await page.keyboard.press('Meta+A');
    await page.keyboard.insertText('SPECTRAVALIDKEY1234567890');
    await page.waitForTimeout(200);

    // Check dash formatting
    const inputValue = await licenseInput.inputValue();
    assert.strictEqual(inputValue, "SPECT-RAVAL-IDKEY-12345-67890", "Key input should format with dashes");

    // Click Activate
    assert.ok(!await activateBtn.isDisabled(), "Activate button should be enabled for 25-character key");
    await activateBtn.click();
    await page.waitForTimeout(500);
    const enteredKey = await page.evaluate(() => window.__enterLicenseKeyArgs?.key);
    assert.strictEqual(enteredKey, "SPECT-RAVAL-IDKEY-12345-67890", "Should enter license key with dashes");
    logStep("Direct mode license activation inputs, dash formatting, and submit mock validated.");

    // Close modal
    await page.locator('button:has-text("Cancel")').click();
    await upgradeModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // ----------------------------------------------------
    // Scenario 3: SandboxModal (App Store Mode + Pro)
    // ----------------------------------------------------
    console.log("Testing SandboxModal...");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-demo-data', 'false');
    });
    await page.reload();
    await page.waitForTimeout(500);

    // Mock select_directory
    await page.evaluate(() => {
      window.__selectDirCalled = false;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['select_directory'] = () => {
        window.__selectDirCalled = true;
        return Promise.resolve("/Users/mock-user/Documents");
      };
      window.__mockInvokes['start_scan'] = () => new Promise(() => {}); // never resolves
      window.__mockInvokes['cancel_scan'] = () => Promise.resolve();
      window.__mockInvokes['clear_scan_state'] = () => Promise.resolve();
    });

    // Click "Scan Whole Hard Drive"
    console.log("Clicking Scan Whole Hard Drive in sandboxed Pro mode...");
    await page.click('button:has-text("Scan Whole Hard Drive")');

    const sandboxModalTitle = page.locator('h2[class*="title"]:has-text("macOS Sandbox")');
    await sandboxModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("SandboxModal opens when sandboxed Pro user attempts disk scan.");

    // Click Cancel
    console.log("Clicking Cancel in SandboxModal...");
    await page.locator('div[role="dialog"] button:has-text("Cancel")').click();
    await sandboxModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    assert.ok(!await page.evaluate(() => window.__selectDirCalled), "select_directory should NOT be called on cancel");

    // Re-open and confirm
    await page.click('button:has-text("Scan Whole Hard Drive")');
    await sandboxModalTitle.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Clicking Select Folder in SandboxModal...");
    await page.locator('div[role="dialog"] button:has-text("Select a Folder & Scan")').click();
    await sandboxModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => window.__selectDirCalled), "select_directory should be called on SandboxModal confirm");
    logStep("SandboxModal confirmation triggers select_directory command.");

    // Cancel scan
    await page.click('button:has-text("Cancel Scan")');
    await page.waitForTimeout(500);

    // ----------------------------------------------------
    // Scenario 4: UpgradeSuccessModal
    // ----------------------------------------------------
    console.log("Testing UpgradeSuccessModal...");
    // Let's trigger the modal using the window helpers we exposed in ModalProvider
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-code', 'SS-CLAIM-12345-67890');
      // Set transactionId to simulate post-purchase state
      // We will set transactionId in localStorage and reload or inject in window
      window.__mockSelectDirectoryPath = null;
    });

    // Let's trigger via page.evaluate
    await page.evaluate(() => {
      // Setup mock get_claim_code
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_claim_code'] = () => Promise.resolve("SS-CLAIM-12345-67890");
    });

    console.log("Simulating native pro-purchased-success event to set transactionId...");
    await page.evaluate(() => {
      if (window.__mockEventListeners && window.__mockEventListeners["pro-purchased-success"]) {
        window.__mockEventListeners["pro-purchased-success"].forEach(h => h({ payload: "MOCK_TXN_ID_9999" }));
      }
    });
    await page.waitForTimeout(1000);

    const successModalTitle = page.locator('h2[class*="title"]:has-text("Welcome to Pro!")');
    await successModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("UpgradeSuccessModal opened successfully.");

    // Verify claim code is displayed
    const claimCodeBox = page.locator('div:has-text("SS-CLAIM-12345-67890")').first();
    await claimCodeBox.waitFor({ state: 'visible', timeout: 2000 });
    logStep("Claim code is displayed correctly.");

    // Copy button
    console.log("Clicking copy claim code button...");
    const copyCodeBtn = page.locator('button:has-text("Copy")');
    await copyCodeBtn.click();
    await page.waitForTimeout(200);

    // Verify copied to clipboard (our mocked browser navigator.clipboard works, check window.__lastCopiedPath)
    const lastCopied = await page.evaluate(() => window.__lastCopiedPath);
    assert.strictEqual(lastCopied, "SS-CLAIM-12345-67890", "Claim code should be copied to clipboard");
    logStep("Copy Code button copies the claim code to clipboard.");

    // Open Settings link
    console.log("Clicking Open Settings link...");
    const openSettingsLink = page.locator('button:has-text("Learn more")');
    await openSettingsLink.click();
    await successModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // Verify Settings Modal is now open
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Open Settings link closes success modal and opens SettingsModal.");

    // Close settings modal
    await page.locator('button[class*="closeX"]').click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 Upgrade modal tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Upgrade modal tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();