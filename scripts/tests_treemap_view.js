import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Treemap View)...");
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

    window.__mockInvokes = {};
    window.__mockInvokes["check_app_sandboxed"] = () => Promise.resolve(false);
    window.__mockInvokes["get_home_dir"] = () => Promise.resolve("/Users/mock-user");
    window.__mockInvokes["check_directory_read_permission"] = () => Promise.resolve(true);
    window.__mockInvokes["get_disk_space"] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
    window.__mockInvokes["update_pro_status"] = () => Promise.resolve();
    window.__mockInvokes["update_menu_state"] = () => Promise.resolve();
    window.__mockInvokes["get_license_status"] = () => {
      const isProVal = localStorage.getItem('spectra-space-pro') === 'true';
      if (isProVal) {
        return Promise.resolve({
          key: "SPECT-RAVAL-IDKEY-12345-67890",
          status: "active",
          validated_at: Math.floor(Date.now() / 1000)
        });
      }
      return Promise.resolve(null);
    };
    window.__mockInvokes["get_system_telemetry"] = () => Promise.resolve({ os_version: "macOS 12.0", device_model: "MacBook Pro", device_arch: "arm64" });
    window.__mockInvokes["plugin:event|listen"] = () => Promise.resolve(Math.floor(Math.random() * 1000000));
    window.__mockInvokes["plugin:event|unlisten"] = () => Promise.resolve();

    window.__mockInvokes["open_item"] = (args) => {
      window.__lastOpenedItem = args.path;
      return Promise.resolve();
    };
    window.__mockInvokes["quicklook_item"] = (args) => {
      window.__lastRevealedItem = args.paths ? args.paths[0] : args.path;
      return Promise.resolve();
    };
    window.__mockInvokes["quicklook_preview"] = (args) => {
      window.__lastQuickLookItem = args.path;
      return Promise.resolve();
    };

    window.__lastOpenedItem = null;
    window.__lastRevealedItem = null;
    window.__lastQuickLookItem = null;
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
    // Scenario 1: Setup and Navigation to Treemap
    // ----------------------------------------------------
    console.log("\n--- Scenario 1: Setup and Navigation to Treemap ---");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-view-mode', 'column');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Running demo scan...");
    await page.click('button:has-text("Scan Home Directory")');

    const resultsWorkspace = page.locator('div[class*="resultsWorkspace"]');
    await resultsWorkspace.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Switching to Treemap view...");
    const treemapToggleBtn = page.locator('button[title*="Treemap"], button[aria-pressed]:has([class*="LayoutGrid"]), button:has-text("Treemap")');
    await treemapToggleBtn.click();
    await page.waitForTimeout(500);

    const treemapContainer = page.locator('div[class*="treemapContainer"]');
    await treemapContainer.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Navigated to Treemap view successfully.");

    // Assert that tiles are rendered
    const tilesCount = await page.locator('div[class*="treemapRect"]').count();
    assert.ok(tilesCount > 0, "Treemap should render at least one rectangle tile");
    logStep("Treemap tiles are rendered.");

    // ----------------------------------------------------
    // Scenario 2: Selecting and Drilling Down
    // ----------------------------------------------------
    console.log("\n--- Scenario 2: Selecting and Drilling Down ---");
    
    // Find a directory tile (e.g. Downloads)
    const dirTile = page.locator('div[class*="treemapRect"]').filter({ hasText: 'Downloads' });
    await dirTile.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Clicking a directory tile to drill into it...");
    await dirTile.click();
    await page.waitForTimeout(500);

    // Verify breadcrumb updates
    const breadcrumbBar = page.locator('div[class*="breadcrumbBar"]');
    const breadcrumbText = await breadcrumbBar.textContent();
    assert.ok(breadcrumbText.includes("Downloads"), "Breadcrumb should now include 'Downloads'");
    logStep("Clicking a directory tile drills down and updates breadcrumbs.");

    // Find a file tile (e.g. Docker-Desktop-4.28.0.dmg)
    const fileTile = page.locator('div[class*="treemapRect"]').filter({ hasText: 'Docker-Desktop-4.28.0.dmg' });
    await fileTile.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Clicking a file tile to select it...");
    const textContent = await fileTile.textContent();
    console.log(`[Debug] fileTile textContent: "${textContent}"`);
    await fileTile.click();
    await page.waitForTimeout(500);

    // Verify DetailsSidebar is updated
    const itemDetailName = page.locator('div[class*="itemDetailName"]');
    const itemDetailNameText = await itemDetailName.textContent();
    console.log(`[Debug] Sidebar item name text is: "${itemDetailNameText.trim()}"`);
    assert.ok(itemDetailNameText.trim().includes("Docker-Desktop-4.28.0.dmg"), `Sidebar should show details for Docker-Desktop-4.28.0.dmg, but was "${itemDetailNameText.trim()}"`);
    logStep("Clicking a file tile updates the DetailsSidebar.");

    // Click the root breadcrumb to navigate back
    console.log("Clicking parent breadcrumb to navigate back...");
    const parentBreadcrumb = page.locator('button[class*="breadcrumbItem"]').nth(0);
    await parentBreadcrumb.click();
    await page.waitForTimeout(500);

    // Verify breadcrumb reset
    const resetBreadcrumbText = await breadcrumbBar.textContent();
    assert.ok(!resetBreadcrumbText.includes("Downloads"), "Breadcrumb should no longer include 'Downloads' after navigating back");
    logStep("Breadcrumb click successfully navigates back.");

    // ----------------------------------------------------
    // Scenario 3: Context Menu Actions
    // ----------------------------------------------------
    console.log("\n--- Scenario 3: Context Menu Actions ---");
    
    console.log("Right-clicking Downloads directory tile...");
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);

    const contextMenu = page.locator('div[class*="customContextMenu"]');
    await contextMenu.waitFor({ state: 'visible', timeout: 3000 });
    logStep("Right-click opens custom context menu.");

    // Verify context menu options exist and are enabled for folder
    const openOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Open")');
    const revealOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Reveal in Finder")');
    const quickViewOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Quick View")');
    const copyPathOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Copy Full Path")');
    const deleteOption = contextMenu.locator('div[class*="contextMenuItem"][class*="deleteOption"]');

    assert.ok(!await openOption.getAttribute("class").then(c => c.includes("disabled")), "Open option should be enabled for directories");
    assert.ok(!await revealOption.getAttribute("class").then(c => c.includes("disabled")), "Reveal option should be enabled for directories");
    assert.ok(!await quickViewOption.getAttribute("class").then(c => c.includes("disabled")), "Quick View option should be enabled for directories");
    assert.ok(!await copyPathOption.getAttribute("class").then(c => c.includes("disabled")), "Copy Path option should be enabled for directories");
    assert.ok(!await deleteOption.getAttribute("class").then(c => c.includes("disabled")), "Delete option should be enabled for directories");
    logStep("All context menu items are enabled for directories.");

    // Test Open command
    console.log("Clicking 'Open' from context menu...");
    await openOption.click();
    await page.waitForTimeout(500);
    const breadcrumbTextOpen = await breadcrumbBar.textContent();
    assert.ok(breadcrumbTextOpen.includes("Downloads"), "Should drill down to Downloads after clicking Open");
    logStep("Context menu 'Open' command successfully drills down.");

    // Navigate back
    await parentBreadcrumb.click();
    await page.waitForTimeout(500);

    // Test Reveal in Finder command
    console.log("Right-clicking Downloads directory tile again...");
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);
    
    console.log("Clicking 'Reveal in Finder'...");
    await revealOption.click();
    await page.waitForTimeout(200);
    const lastRevealed = await page.evaluate(() => window.__lastRevealedItem);
    assert.ok(lastRevealed && lastRevealed.endsWith("Downloads"), "quicklook_item should be invoked with Downloads path");
    logStep("Context menu 'Reveal in Finder' command successfully invokes quicklook_item.");

    // Test Quick View command
    console.log("Right-clicking Downloads directory tile again...");
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);

    console.log("Clicking 'Quick View'...");
    await quickViewOption.click();
    await page.waitForTimeout(200);
    const lastQuickView = await page.evaluate(() => window.__lastQuickLookItem);
    assert.ok(lastQuickView && lastQuickView.endsWith("Downloads"), "quicklook_preview should be invoked with Downloads path");
    logStep("Context menu 'Quick View' command successfully invokes quicklook_preview.");

    // Test Copy Full Path command
    console.log("Right-clicking Downloads directory tile again...");
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);

    console.log("Clicking 'Copy Full Path'...");
    await copyPathOption.click();
    await page.waitForTimeout(200);
    const lastCopied = await page.evaluate(() => window.__lastCopiedPath);
    assert.ok(lastCopied && lastCopied.endsWith("Downloads"), "Clipboard should receive Downloads path");
    logStep("Context menu 'Copy Full Path' command successfully copies path.");

    // Test Move to Trash command
    console.log("Right-clicking Downloads directory tile again...");
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);

    console.log("Clicking 'Move to Trash'...");
    await deleteOption.click();
    await page.waitForTimeout(500);

    const trashModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await trashModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Context menu 'Move to Trash' command successfully triggers confirmation modal.");

    // Close the trash modal
    const cancelTrashBtn = page.locator('button[class*="cancelBtn"]');
    await cancelTrashBtn.click();
    await trashModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // ----------------------------------------------------
    // Scenario 4: Context Menu Items Disabled for Files
    // ----------------------------------------------------
    console.log("\n--- Scenario 4: Context Menu Items Disabled for Files ---");
    
    console.log("Drilling into Downloads directory tile...");
    await dirTile.click();
    await page.waitForTimeout(500);
    
    console.log("Right-clicking Docker-Desktop-4.28.0.dmg file tile...");
    await fileTile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await contextMenu.waitFor({ state: 'visible', timeout: 3000 });

    // Assert that Open, Reveal, Quick View, Copy Path are disabled
    assert.ok(await openOption.getAttribute("class").then(c => c.includes("disabled")), "Open option should be disabled for files");
    assert.ok(await revealOption.getAttribute("class").then(c => c.includes("disabled")), "Reveal option should be disabled for files");
    assert.ok(await quickViewOption.getAttribute("class").then(c => c.includes("disabled")), "Quick View option should be disabled for files");
    assert.ok(await copyPathOption.getAttribute("class").then(c => c.includes("disabled")), "Copy Path option should be disabled for files");
    
    // Assert that Move to Trash is STILL enabled
    assert.ok(!await deleteOption.getAttribute("class").then(c => c.includes("disabled")), "Delete option should be enabled for files");
    logStep("Context menu items are correctly gated (disabled for files, delete allowed).");

    // Dismiss context menu
    await page.click('div[class*="resultsWorkspace"]', { position: { x: 5, y: 5 } });
    await contextMenu.waitFor({ state: 'hidden', timeout: 5000 });

    // ----------------------------------------------------
    // Scenario 5: Pro Paywall Gating
    // ----------------------------------------------------
    console.log("\n--- Scenario 5: Pro Paywall Gating ---");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Running scan in Free mode...");
    await page.click('button:has-text("Scan Home Directory")');
    await resultsWorkspace.waitFor({ state: 'visible', timeout: 5000 });

    console.log("Attempting to click Treemap view toggle in Free mode...");
    // Free mode toggle button should have the locked badge
    await treemapToggleBtn.click();
    await page.waitForTimeout(500);

    const upgradeModalTitle = page.locator('h2[class*="title"]:has-text("Upgrade to Pro")');
    await upgradeModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Paywall Upgrade modal opens when Treemap is clicked in Free mode.");

    // Close the upgrade modal
    const cancelUpgradeBtn = page.locator('div[role="dialog"] button:has-text("Cancel")');
    await cancelUpgradeBtn.click();
    await upgradeModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    // ----------------------------------------------------
    // Scenario 6: Rescan and New Scan Actions
    // ----------------------------------------------------
    console.log("\n--- Scenario 6: Rescan and New Scan Actions ---");
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Running scan...");
    await page.click('button:has-text("Scan Home Directory")');
    await resultsWorkspace.waitFor({ state: 'visible', timeout: 5000 });

    await treemapToggleBtn.click();
    await treemapContainer.waitFor({ state: 'visible', timeout: 5000 });

    // Test Rescan
    console.log("Clicking Rescan button...");
    const rescanBtn = page.locator('button[class*="rescanBtn"]');
    await rescanBtn.click();

    // Verify it triggers scan and results screen remains
    await resultsWorkspace.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Rescan button re-triggers scan successfully.");

    // Test New Scan
    console.log("Clicking New Scan button...");
    const newScanBtn = page.locator('button[class*="newScanBtn"]');
    await newScanBtn.click();

    // Verify we are returned to WelcomeScreen
    const welcomeScreen = page.locator('div[class*="welcomeScreen"]');
    await welcomeScreen.waitFor({ state: 'visible', timeout: 5000 });
    logStep("New Scan button successfully returns to WelcomeScreen.");

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 Treemap View functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Treemap View tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();