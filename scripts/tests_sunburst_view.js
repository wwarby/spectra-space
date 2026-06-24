import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Sunburst View)...");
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

  const clickPath = async (selector, options = {}) => {
    const coords = await page.evaluate((sel) => {
      const path = document.querySelector(sel);
      if (!path) {
        console.log(`[clickPath] Path element not found for selector: ${sel}`);
        return null;
      }
      const bbox = path.getBBox();
      const svg = path.ownerSVGElement;
      const matrix = path.getScreenCTM();
      
      const steps = 15;
      for (let i = 0; i <= steps; i++) {
        for (let j = 0; j <= steps; j++) {
          const x = bbox.x + (bbox.width * i) / steps;
          const y = bbox.y + (bbox.height * j) / steps;
          const pt = svg.createSVGPoint();
          pt.x = x;
          pt.y = y;
          if (path.isPointInFill(pt)) {
            const screenPt = pt.matrixTransform(matrix);
            const el = document.elementFromPoint(screenPt.x, screenPt.y);
            if (el === path) {
              console.log(`[clickPath] target: ${path.getAttribute('data-path')}, Match found at local (${x.toFixed(1)}, ${y.toFixed(1)}), screen (${screenPt.x.toFixed(1)}, ${screenPt.y.toFixed(1)}). Element under point: <${el?.tagName} class="${el?.className}" data-path="${el?.getAttribute('data-path')}">`);
              return { x: screenPt.x, y: screenPt.y };
            }
          }
        }
      }
      const pt = svg.createSVGPoint();
      pt.x = bbox.x + bbox.width / 2;
      pt.y = bbox.y + bbox.height / 2;
      const screenPt = pt.matrixTransform(matrix);
      const el = document.elementFromPoint(screenPt.x, screenPt.y);
      console.log(`[clickPath] Fallback used. screen (${screenPt.x.toFixed(1)}, ${screenPt.y.toFixed(1)}). Element under point: <${el?.tagName} class="${el?.className}">`);
      return { x: screenPt.x, y: screenPt.y };
    }, selector);

    assert.ok(coords, `Could not find coordinates for path: ${selector}`);
    console.log(`[clickPath] Clicking at viewport (${coords.x.toFixed(1)}, ${coords.y.toFixed(1)})`);
    await page.mouse.click(coords.x, coords.y, options);
  };

  try {
    // ----------------------------------------------------
    // Scenario 1: Setup and Navigation to Sunburst
    // ----------------------------------------------------
    console.log("\n--- Scenario 1: Setup and Navigation to Sunburst ---");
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

    console.log("Switching to Sunburst view...");
    const sunburstToggleBtn = page.locator('button[title*="Sunburst"], button[aria-pressed]:has([class*="PieChart"]), button:has-text("Sunburst")');
    await sunburstToggleBtn.click();
    await page.waitForTimeout(500);

    const sunburstSvg = page.locator('svg[class*="sunburstSvg"]');
    await sunburstSvg.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Navigated to Sunburst view successfully.");

    // Assert that sectors are rendered
    const sectorsCount = await page.locator('path[class*="sector"]').count();
    assert.ok(sectorsCount > 0, "Sunburst should render at least one sector path");
    logStep("Sunburst sector paths are rendered.");

    // ----------------------------------------------------
    // Scenario 2: Selecting and Drilling Down
    // ----------------------------------------------------
    console.log("\n--- Scenario 2: Selecting and Drilling Down ---");
    
    // Find a directory sector (e.g. Downloads)
    const dirSector = page.locator('path[data-path$="Downloads"]');
    await dirSector.waitFor({ state: 'attached', timeout: 5000 });

    console.log("Clicking a directory sector to drill into it...");
    await clickPath('path[data-path$="Downloads"]');
    await page.waitForTimeout(500);

    // Verify breadcrumb updates
    const breadcrumbBar = page.locator('div[class*="breadcrumbBar"]');
    const breadcrumbText = await breadcrumbBar.textContent();
    assert.ok(breadcrumbText.includes("Downloads"), "Breadcrumb should now include 'Downloads'");
    logStep("Clicking a directory sector drills down and updates breadcrumbs.");

    const paths = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('path[data-path]')).map(el => el.getAttribute('data-path'));
    });
    console.log("All data-paths currently rendered:", paths);

    // Find a file sector path (using data-path ending with Docker-Desktop-4.28.0.dmg)
    const fileSector = page.locator('path[data-path$="Docker-Desktop-4.28.0.dmg"]');
    await fileSector.waitFor({ state: 'attached', timeout: 5000 });

    console.log("Clicking a file sector to select it...");
    await clickPath('path[data-path$="Docker-Desktop-4.28.0.dmg"]');
    await page.waitForTimeout(500);

    // Verify DetailsSidebar is updated
    const itemDetailName = page.locator('div[class*="itemDetailName"]');
    const itemDetailNameText = await itemDetailName.textContent();
    assert.strictEqual(itemDetailNameText.trim(), "Docker-Desktop-4.28.0.dmg", "Sidebar should show details for Docker-Desktop-4.28.0.dmg");
    logStep("Clicking a file sector updates the DetailsSidebar.");

    // Click the center circle (centerReadout) to navigate back up
    console.log("Clicking the center readout circle to navigate back up...");
    const centerReadout = page.locator('div[class*="centerReadout"]');
    await centerReadout.click();
    await page.waitForTimeout(500);

    // Verify breadcrumb reset
    const resetBreadcrumbText = await breadcrumbBar.textContent();
    assert.ok(!resetBreadcrumbText.includes("Downloads"), "Breadcrumb should no longer include 'Downloads' after center readout click");
    logStep("Center readout click successfully navigates back up.");

    // ----------------------------------------------------
    // Scenario 3: Context Menu Actions
    // ----------------------------------------------------
    console.log("\n--- Scenario 3: Context Menu Actions ---");
    
    console.log("Right-clicking Downloads directory sector...");
    await clickPath('path[data-path$="Downloads"]', { button: 'right' });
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

    // Navigate back via center readout
    await centerReadout.click();
    await page.waitForTimeout(500);

    // Test Reveal in Finder command
    console.log("Right-clicking Downloads directory sector again...");
    await clickPath('path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);
    
    console.log("Clicking 'Reveal in Finder'...");
    await revealOption.click();
    await page.waitForTimeout(200);
    const lastRevealed = await page.evaluate(() => window.__lastRevealedItem);
    assert.ok(lastRevealed && lastRevealed.endsWith("Downloads"), "quicklook_item should be invoked with Downloads path");
    logStep("Context menu 'Reveal in Finder' command successfully invokes quicklook_item.");

    // Test Quick View command
    console.log("Right-clicking Downloads directory sector again...");
    await clickPath('path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);

    console.log("Clicking 'Quick View'...");
    await quickViewOption.click();
    await page.waitForTimeout(200);
    const lastQuickView = await page.evaluate(() => window.__lastQuickLookItem);
    assert.ok(lastQuickView && lastQuickView.endsWith("Downloads"), "quicklook_preview should be invoked with Downloads path");
    logStep("Context menu 'Quick View' command successfully invokes quicklook_preview.");

    // Test Copy Full Path command
    console.log("Right-clicking Downloads directory sector again...");
    await clickPath('path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);

    console.log("Clicking 'Copy Full Path'...");
    await copyPathOption.click();
    await page.waitForTimeout(200);
    const lastCopied = await page.evaluate(() => window.__lastCopiedPath);
    assert.ok(lastCopied && lastCopied.endsWith("Downloads"), "Clipboard should receive Downloads path");
    logStep("Context menu 'Copy Full Path' command successfully copies path.");

    // Test Move to Trash command
    console.log("Right-clicking Downloads directory sector again...");
    await clickPath('path[data-path$="Downloads"]', { button: 'right' });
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
    
    console.log("Right-clicking Docker-Desktop-4.28.0.dmg file sector...");
    await clickPath('path[data-path$="Docker-Desktop-4.28.0.dmg"]', { button: 'right' });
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

    console.log("Attempting to click Sunburst view toggle in Free mode...");
    await sunburstToggleBtn.click();
    await page.waitForTimeout(500);

    const upgradeModalTitle = page.locator('h2[class*="title"]:has-text("Upgrade to Pro")');
    await upgradeModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Paywall Upgrade modal opens when Sunburst is clicked in Free mode.");

    // Close the upgrade modal
    const cancelUpgradeBtn = page.locator('div[role="dialog"] button:has-text("Cancel")');
    await cancelUpgradeBtn.click();
    await upgradeModalTitle.waitFor({ state: 'hidden', timeout: 5000 });

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 Sunburst View functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Sunburst View tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();