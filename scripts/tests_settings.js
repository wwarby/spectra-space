import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting exhaustive functional UI tests (Settings)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });

  // Inject mocks before page loads
  await context.addInitScript(() => {
    window.__TAURI_INTERNALS__ = {
      callbacks: new Map(),
      transformCallback(callback, once = false) {
        const identifier = Math.floor(Math.random() * 100000000);
        window.__TAURI_INTERNALS__.callbacks.set(identifier, (data) => {
          if (once) {
            window.__TAURI_INTERNALS__.unregisterCallback(identifier);
          }
          return callback && callback(data);
        });
        return identifier;
      },
      unregisterCallback(id) {
        window.__TAURI_INTERNALS__.callbacks.delete(id);
      },
      runCallback(id, data) {
        const callback = window.__TAURI_INTERNALS__.callbacks.get(id);
        if (callback) {
          callback(data);
        }
      },
      invoke: (cmd, args) => {
        if (!window.__invokes) window.__invokes = [];
        window.__invokes.push({ cmd, args });
        
        if (window.__mockInvokes && window.__mockInvokes[cmd]) {
          return window.__mockInvokes[cmd](args);
        }
        return Promise.resolve();
      }
    };

    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
      unregisterListener: () => {}
    };

    window.__mockEventListeners = {};

    window.__mockInvokes = {};
    window.__mockInvokes["check_app_sandboxed"] = () => {
      const isSandboxed = localStorage.getItem("spectra-space-mock-sandboxed") === "true";
      return Promise.resolve(isSandboxed);
    };
    window.__mockInvokes["get_appstore_purchase"] = () => {
      const isAppStorePro = localStorage.getItem("spectra-space-mock-appstore-pro") === "true";
      return Promise.resolve(isAppStorePro ? "APPSTORE-TXN-00001" : null);
    };
    window.__mockInvokes["get_home_dir"] = () => Promise.resolve("/Users/mock-user");
    window.__mockInvokes["check_directory_read_permission"] = () => Promise.resolve(true);
    window.__mockInvokes["get_disk_space"] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
    window.__mockInvokes["update_pro_status"] = () => Promise.resolve();
    window.__mockInvokes["fetch_pro_price"] = () => {
      window.__fetchProPriceCalled = true;
      return Promise.resolve();
    };
    window.__mockInvokes["purchase_pro_appstore"] = () => {
      window.__purchaseProCalled = true;
      return Promise.resolve();
    };
    window.__mockInvokes["restore_purchases_appstore"] = () => {
      window.__restorePurchasesCalled = true;
      return Promise.resolve();
    };
    window.__mockInvokes["get_license_status"] = () => {
      const mockStatusStr = localStorage.getItem("spectra-space-mock-license-status");
      if (mockStatusStr) {
        return Promise.resolve(JSON.parse(mockStatusStr));
      }
      return Promise.resolve(window.__mockLicenseStatus || null);
    };
    window.__mockInvokes["enter_license_key"] = (args) => {
      window.__enterLicenseKeyArgs = args;
      if (args.key === "SPECT-RAVAL-IDKEY-12345-67890") {
        const statusState = { status: "active", key: args.key, validated_at: Math.floor(Date.now() / 1000) };
        window.__mockLicenseStatus = statusState;
        return Promise.resolve(statusState);
      } else {
        return Promise.resolve({ status: "disabled", key: args.key });
      }
    };
    window.__mockInvokes["remove_license_key"] = () => {
      window.__removeLicenseKeyCalled = true;
      window.__mockLicenseStatus = null;
      return Promise.resolve();
    };
    window.__mockInvokes["open_url"] = (args) => {
      window.__lastOpenedUrl = args.url;
      return Promise.resolve();
    };
    window.__mockInvokes["update_menu_state"] = () => Promise.resolve();
    window.__mockInvokes["get_system_telemetry"] = () => Promise.resolve({ os_version: "macOS 12.0", device_model: "MacBook Pro", device_arch: "arm64" });
    window.__mockInvokes["plugin:app|version"] = () => Promise.resolve("0.1.45");
    window.__mockInvokes["plugin:event|listen"] = () => Promise.resolve(Math.floor(Math.random() * 1000000));
    window.__mockInvokes["plugin:event|unlisten"] = () => Promise.resolve();
    window.__mockInvokes["get_claim_code"] = (args) => {
      window.__getClaimCodeArgs = args;
      if (localStorage.getItem("spectra-space-mock-claim-loading") === "true") {
        return new Promise(() => {}); // never resolves
      }
      return Promise.resolve(localStorage.getItem("spectra-space-mock-claim-code") || "SSMC-MOCKCODE0001-AB12");
    };

    window.__mockInvokes["plugin:updater|check"] = () => {
      const resp = localStorage.getItem("spectra-space-mock-updater-response");
      if (resp === "error") {
        return Promise.reject(new Error("Mock network error"));
      } else if (resp === "available") {
        return Promise.resolve({
          rid: 8888,
          currentVersion: "0.1.45",
          version: "0.1.46",
          date: new Date().toISOString(),
          body: "Friction-free auto-update test passing"
        });
      } else {
        return Promise.resolve(null);
      }
    };

    window.__fetchProPriceCalled = false;
    window.__purchaseProCalled = false;
    window.__restorePurchasesCalled = false;
    window.__enterLicenseKeyArgs = null;
    window.__removeLicenseKeyCalled = false;
    window.__lastOpenedUrl = null;
    window.__mockLicenseStatus = null;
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
    // Scenario 1: Settings Modal in Sandboxed (App Store) Mode - Upsell State
    // ----------------------------------------------------
    console.log("\n--- Scenario 1: Settings Modal in Sandboxed Mode (Upsell) ---");
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Opening Settings dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Settings dialog opened successfully.");

    // Assert that the updates tab button is hidden
    const updatesTabButton = page.locator('button:has-text("Updates")');
    const updatesTabCount = await updatesTabButton.count();
    assert.strictEqual(updatesTabCount, 0, "Updates tab button should be completely hidden in sandboxed mode");
    logStep("Updates tab button is hidden in sandboxed mode.");

    // Verify Buy button shows fallback price
    const buyButton = page.locator('button:has-text("Buy Pro — $9.99")');
    await buyButton.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Buy Pro button shows fallback price ($9.99).");

    // Simulate "pro-price-loaded" event
    console.log("Simulating local currency price loaded event...");
    await page.evaluate(() => {
      if (window.__mockEventListeners && window.__mockEventListeners["pro-price-loaded"]) {
        window.__mockEventListeners["pro-price-loaded"].forEach(h => h({ payload: "9,99 €" }));
      }
    });
    await page.waitForTimeout(500);

    // Verify Buy button updates to local currency
    const buyButtonLocal = page.locator('button:has-text("Buy Pro — 9,99 €")');
    await buyButtonLocal.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Buy Pro button dynamically updated to local currency (9,99 €).");

    // Click Buy Pro
    console.log("Clicking Buy Pro...");
    await buyButtonLocal.click();
    await page.waitForTimeout(200);
    const purchaseCalled = await page.evaluate(() => window.__purchaseProCalled);
    assert.ok(purchaseCalled, "purchase_pro_appstore should be invoked on click");
    logStep("purchase_pro_appstore Tauri command invoked.");

    // Click Restore Purchases
    console.log("Clicking Restore Purchases...");
    const restoreBtn = page.locator('button:has-text("Restore Purchases")');
    await restoreBtn.click();
    await page.waitForTimeout(200);
    const restoreCalled = await page.evaluate(() => window.__restorePurchasesCalled);
    assert.ok(restoreCalled, "restore_purchases_appstore should be invoked on click");
    logStep("restore_purchases_appstore Tauri command invoked.");

    // Close the settings dialog
    console.log("Closing settings dialog...");
    const closeBtn = page.locator('button[class*="closeX"]');
    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Settings dialog closed successfully.");

    // ----------------------------------------------------
    // Scenario 1.5: Settings Modal in Sandboxed (App Store) Mode - Pro Active State (Claim Migration)
    // ----------------------------------------------------
    console.log("\n--- Scenario 1.5: Settings Modal in Sandboxed Mode (Pro Active) ---");
    console.log("Setting Pro Active state...");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-code', 'SSMC-MOCKCODE0001-AB12');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Opening Settings dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    // Assert that the Pro Active badge is visible
    const proActiveBadge = page.locator('div[class*="proBadgeTitle"]:has-text("Pro — Active")');
    await proActiveBadge.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Pro Active badge is visible.");

    // Assert that the Claim Direct Download License button is visible
    const claimBtn = page.locator('button:has-text("Claim Free Direct License")');
    await claimBtn.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Claim Direct License button is visible.");

    // Click it and verify open_url call
    console.log("Clicking Claim Direct License button...");
    await claimBtn.click();
    await page.waitForTimeout(200);
    const lastOpenedUrl = await page.evaluate(() => window.__lastOpenedUrl);
    assert.strictEqual(lastOpenedUrl, "http://localhost:3000/claim?txn=SSMC-MOCKCODE0001-AB12", "Should open correct claim URL");
    logStep("Claim Free Direct License opens the correct /claim page URL.");

    // Close Settings Modal
    console.log("Closing settings dialog...");
    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // ----------------------------------------------------
    // Scenario 2: Settings Modal in Unsandboxed (Direct) Mode - Upsell & Activation
    // ----------------------------------------------------
    console.log("\n--- Scenario 2: Settings Modal in Unsandboxed Mode (Upsell & Activation) ---");
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Opening Settings dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Settings dialog opened successfully.");

    // Assert that the updates tab button is visible
    const updatesTab = page.locator('button:has-text("Updates")');
    await updatesTab.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Updates tab button is visible in unsandboxed mode.");

    // Verify key input and Activate button disabled state
    const keyInput = page.locator('input[placeholder*="XXXXX-XXXXX"]');
    await keyInput.waitFor({ state: 'visible', timeout: 5000 });
    const activateBtn = page.locator('button:has-text("Activate")');
    await activateBtn.waitFor({ state: 'visible', timeout: 5000 });
    
    // Assert disabled when empty
    let isActivateDisabled = await activateBtn.isDisabled();
    assert.ok(isActivateDisabled, "Activate button should be disabled when empty");
    logStep("Activate button is disabled when key is empty.");

    // Enter short key
    console.log("Entering short key...");
    await keyInput.fill("SPECT-RA");
    await page.waitForTimeout(200);
    isActivateDisabled = await activateBtn.isDisabled();
    assert.ok(isActivateDisabled, "Activate button should be disabled when key is too short (< 25 raw chars)");
    logStep("Activate button remains disabled when key is too short.");

    // Enter invalid 25-character license key
    console.log("Entering invalid 25-character license key...");
    await keyInput.fill('SPECT-RAINV-ALIDK-EY123-45678');
    await page.waitForTimeout(200);
    isActivateDisabled = await activateBtn.isDisabled();
    assert.ok(!isActivateDisabled, "Activate button should be enabled when key has 25 raw chars");

    console.log("Clicking Activate...");
    await activateBtn.click();
    await page.waitForTimeout(500);

    // Verify error message is displayed (using role="alert")
    const errorMsg = page.locator('div[role="alert"]:has-text("This license key has been disabled.")');
    await errorMsg.waitFor({ state: 'visible', timeout: 5000 });
    logStep("License key activation error message is displayed.");

    // Enter valid license key
    console.log("Entering valid license key...");
    await keyInput.click();
    // Select all and type the new key
    await page.keyboard.press('Meta+A');
    await page.keyboard.insertText('SPECTRAVALIDKEY1234567890');
    await page.waitForTimeout(200);

    // Verify input formatted with dashes
    const inputValue = await keyInput.inputValue();
    assert.strictEqual(inputValue, "SPECT-RAVAL-IDKEY-12345-67890", "License key input should be formatted with dashes");
    logStep("License key input formatted correctly.");

    console.log("Clicking Activate...");
    await activateBtn.click();
    await page.waitForTimeout(500);

    // Verify activated license state layout
    const activeLabel = page.locator('div[class*="proBadgeTitle"]:has-text("Pro — Active")');
    await activeLabel.waitFor({ state: 'visible', timeout: 5000 });
    logStep("License successfully activated and UI updated.");

    // Click Deactivate
    console.log("Clicking Deactivate License...");
    await page.click('button:has-text("Deactivate")');
    await page.waitForTimeout(500);

    // Verify UI resets to deactivated state (input field is visible again)
    await keyInput.waitFor({ state: 'visible', timeout: 5000 });
    const removeCalled = await page.evaluate(() => window.__removeLicenseKeyCalled);
    assert.ok(removeCalled, "remove_license_key should be invoked on click");
    logStep("License successfully deactivated, remove_license_key invoked, and UI reset.");

    // Close the settings dialog
    console.log("Closing settings dialog...");
    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Settings dialog closed successfully.");

    // ----------------------------------------------------
    // Scenario 3: Settings Modal in Unsandboxed (Direct) Mode - Updates Tab
    // ----------------------------------------------------
    console.log("\n--- Scenario 3: Settings Modal in Unsandboxed Mode (Updates Tab) ---");
    console.log("Opening Settings dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Switching to Updates tab...");
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    // Verify Current Version is rendered
    const versionLabel = page.locator('span[class*="versionLabel"]:has-text("Current Version")');
    await versionLabel.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Current Version label is visible.");

    // Auto-update toggle checks
    const autoUpdateToggle = page.locator('button[role="switch"][aria-label="Automatic updates"]');
    await autoUpdateToggle.waitFor({ state: 'visible', timeout: 5000 });
    let autoUpdateChecked = await autoUpdateToggle.getAttribute("aria-checked");
    assert.strictEqual(autoUpdateChecked, "true", "Auto-update should be enabled by default");
    logStep("Auto-update switch is ON by default.");

    console.log("Toggling Auto-update switch...");
    await autoUpdateToggle.click();
    await page.waitForTimeout(200);
    autoUpdateChecked = await autoUpdateToggle.getAttribute("aria-checked");
    assert.strictEqual(autoUpdateChecked, "false", "Auto-update should be disabled after click");
    let autoUpdateStorage = await page.evaluate(() => localStorage.getItem("settings.autoUpdate"));
    assert.strictEqual(autoUpdateStorage, "false", "localStorage should be updated to false");
    logStep("Auto-update toggled OFF and saved to localStorage.");

    console.log("Toggling Auto-update switch back ON...");
    await autoUpdateToggle.click();
    await page.waitForTimeout(200);
    autoUpdateChecked = await autoUpdateToggle.getAttribute("aria-checked");
    assert.strictEqual(autoUpdateChecked, "true", "Auto-update should be enabled after second click");
    autoUpdateStorage = await page.evaluate(() => localStorage.getItem("settings.autoUpdate"));
    assert.strictEqual(autoUpdateStorage, "true", "localStorage should be updated to true");
    logStep("Auto-update toggled ON and saved to localStorage.");

    // Include-beta toggle checks
    const betaToggle = page.locator('button[role="switch"][aria-label="Include beta releases"]');
    await betaToggle.waitFor({ state: 'visible', timeout: 5000 });
    let betaChecked = await betaToggle.getAttribute("aria-checked");
    assert.strictEqual(betaChecked, "false", "Include beta should be disabled by default");
    logStep("Include beta switch is OFF by default.");

    console.log("Toggling Include beta switch...");
    await betaToggle.click();
    await page.waitForTimeout(200);
    betaChecked = await betaToggle.getAttribute("aria-checked");
    assert.strictEqual(betaChecked, "true", "Include beta should be enabled after click");
    let betaStorage = await page.evaluate(() => localStorage.getItem("settings.includeBeta"));
    assert.strictEqual(betaStorage, "true", "localStorage should be updated to true");
    logStep("Include beta toggled ON and saved to localStorage.");

    console.log("Toggling Include beta switch back OFF...");
    await betaToggle.click();
    await page.waitForTimeout(200);
    betaChecked = await betaToggle.getAttribute("aria-checked");
    assert.strictEqual(betaChecked, "false", "Include beta should be disabled after second click");
    betaStorage = await page.evaluate(() => localStorage.getItem("settings.includeBeta"));
    assert.strictEqual(betaStorage, "false", "localStorage should be updated to false");
    logStep("Include beta toggled OFF and saved to localStorage.");

    // Check for Updates - Up-to-date
    console.log("Checking for updates when app is up-to-date...");
    await page.evaluate(() => {
      localStorage.setItem("spectra-space-mock-updater-response", "up-to-date");
    });
    const checkUpdatesBtn = page.locator('button:has-text("Check for Updates")');
    await checkUpdatesBtn.click();
    
    const upToDateMsg = page.locator('p[class*="successNote"]:has-text("You\'re up to date!")');
    await upToDateMsg.waitFor({ state: 'visible', timeout: 5000 });
    logStep("You're up to date! message displayed successfully.");

    // Check for Updates - Error
    console.log("Checking for updates when network error occurs...");
    await page.evaluate(() => {
      localStorage.setItem("spectra-space-mock-updater-response", "error");
    });
    await checkUpdatesBtn.click();
    const updateErrorMsg = page.locator('div[role="alert"]:has-text("Failed to check for updates. Please try again later.")');
    await updateErrorMsg.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Check update network error alert displayed successfully.");

    // Check for Updates - View Release Notes
    console.log("Clicking View Release Notes...");
    const releasesBtn = page.locator('button:has-text("View Release Notes")');
    await releasesBtn.waitFor({ state: 'visible', timeout: 5000 });
    await page.evaluate(() => { window.__lastOpenedUrl = null; });
    await releasesBtn.click();
    await page.waitForTimeout(200);
    const changelogUrl = await page.evaluate(() => window.__lastOpenedUrl);
    assert.strictEqual(changelogUrl, "http://localhost:3000/changelog", "Should open changelog URL");
    logStep("View Release Notes button opens the correct changelog URL.");

    // Check for Updates - Update Available
    console.log("Checking for updates when update is available...");
    await page.evaluate(() => {
      localStorage.setItem("spectra-space-mock-updater-response", "available");
    });
    await checkUpdatesBtn.click();
    
    // Software update modal should open and Settings modal should close
    const updateModalTitle = page.locator('h2[class*="title"]:has-text("Software Update")');
    await updateModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Software Update modal opened, Settings modal closed.");

    // Dismiss update modal
    const closeUpdateModalBtn = page.locator('button[class*="closeBtn"]');
    await closeUpdateModalBtn.click();
    await updateModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Software Update modal closed.");

    // ----------------------------------------------------
    // Scenario 4: Settings Modal Dismissal Interactions
    // ----------------------------------------------------
    console.log("\n--- Scenario 4: Settings Modal Dismissal Interactions ---");
    console.log("Opening Settings dialog again...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Pressing Escape key to close settings modal...");
    await page.keyboard.press("Escape");
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Settings modal dismissed via Escape key.");

    console.log("Opening Settings dialog again...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Clicking backdrop overlay to close settings modal...");
    // The overlay is settings overlay, click at top-left outside card
    const overlay = page.locator('div[class*="overlay"]');
    await overlay.click({ position: { x: 5, y: 5 } });
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Settings modal dismissed via backdrop click.");

    // ----------------------------------------------------
    // Scenario 5: Settings Modal on Top of Scan Results Page
    // ----------------------------------------------------
    console.log("\n--- Scenario 5: Settings Modal on Top of Scan Results Page ---");
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Clicking scan button...");
    await page.click('button:has-text("Scan Home Directory")');

    console.log("Waiting for scan results (Column View) to render...");
    await page.waitForSelector('div[class*="finderColumn"]', { timeout: 10000 });
    logStep("Scan results page loaded.");

    console.log("Invoking settings dialog via top menu event...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Settings dialog opened on top of scan results page.");

    console.log("Dismissing settings dialog via close button...");
    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Settings dialog dismissed on top of scan results page.");

    // Verify column view is still visible
    const columnView = page.locator('div[class*="finderColumn"]');
    const isColumnViewVisible = await columnView.first().isVisible();
    assert.ok(isColumnViewVisible, "Scan results page should remain visible after settings modal is dismissed");
    logStep("Scan results page is still visible.");

    console.log("Opening Settings dialog again on top of scan results...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Dismissing settings dialog by clicking backdrop overlay...");
    await overlay.click({ position: { x: 5, y: 5 } });
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("Settings dialog dismissed via backdrop on top of scan results page.");

    // ----------------------------------------------------
    // Scenario 6: Claim button enabled state when Pro Active in MAS version
    // ----------------------------------------------------
    console.log("\n--- Scenario 6: Claim Free Direct License Button Enabled Checks ---");
    console.log("Navigating to welcome screen in sandboxed mode...");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-loading', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Opening Settings dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    const claimButtonEnabledCheck = page.locator('button[class*="secondaryBtn"]');
    await claimButtonEnabledCheck.waitFor({ state: 'visible', timeout: 5000 });

    // Assert that the claim button is disabled while the claim code is loading
    const isClaimDisabledWhileLoading = await claimButtonEnabledCheck.isDisabled();
    assert.strictEqual(isClaimDisabledWhileLoading, true, "Claim Free Direct License button must be disabled during claim code loading");
    logStep("Claim Free Direct License button is correctly disabled during claim code loading.");

    // Close settings dialog
    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // Part B: Now test that it becomes enabled once the claim code has loaded successfully
    console.log("Setting Claim Code Loaded state...");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-claim-loading', 'false');
      localStorage.setItem('spectra-space-mock-claim-code', 'SSMC-MOCKCODE0001-AB12');
    });

    console.log("Opening Settings dialog again...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    const claimButtonEnabledCheckLoaded = page.locator('button[class*="secondaryBtn"]');
    await claimButtonEnabledCheckLoaded.waitFor({ state: 'visible', timeout: 5000 });

    const isClaimDisabledAfterLoaded = await claimButtonEnabledCheckLoaded.isDisabled();
    assert.strictEqual(isClaimDisabledAfterLoaded, false, "Claim Free Direct License button must be enabled once claim code is loaded");
    logStep("Claim Free Direct License button is enabled after claim code has loaded.");

    // Close settings dialog
    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // ----------------------------------------------------
    // Scenario 7: Lifetime Pro Unlocked Message Visibility
    // ----------------------------------------------------
    console.log("\n--- Scenario 7: Lifetime Pro Unlocked Message Verification ---");

    // Part A: Mac App Store Mode
    console.log("Verifying Lifetime Pro message in Mac App Store mode...");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-loading', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    const lifetimeTitleMAS = page.locator('h3:has-text("Lifetime Pro Unlocked")');
    await lifetimeTitleMAS.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Lifetime Pro Unlocked message is visible in Mac App Store edition.");

    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // Part B: Direct Mode
    console.log("Verifying Lifetime Pro message in Direct mode...");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      // Set active license status mock in localStorage
      localStorage.setItem('spectra-space-mock-license-status', JSON.stringify({
        status: "active",
        key: "SPECT-RAVAL-IDKEY-12345-67890",
        validated_at: Math.floor(Date.now() / 1000)
      }));
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-settings');
    });
    await settingsTitle.waitFor({ state: 'visible', timeout: 5000 });

    const lifetimeTitleDirect = page.locator('h3:has-text("Lifetime Pro Unlocked")');
    await lifetimeTitleDirect.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Lifetime Pro Unlocked message is visible in Direct edition.");

    await closeBtn.click();
    await settingsTitle.waitFor({ state: 'hidden', timeout: 5000 });

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 All settings exhaustive functional tests passed!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Settings tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();
