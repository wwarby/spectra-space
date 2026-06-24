import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Duplicate Finder Slider & Screen)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 },
    permissions: ['clipboard-read', 'clipboard-write']
  });

  // Inject mocks to survive page reload
  await context.addInitScript(() => {
    if (!window.__mockInvokes) window.__mockInvokes = {};
    window.__mockInvokes['select_directory'] = () => Promise.resolve('/Users/mock-user/Downloads');
  });

  const page = await context.newPage();
  page.on('console', msg => {
    const type = msg.type();
    if (type === 'error') {
      console.error('PAGE LOG ERROR:', msg.text());
    } else {
      console.log('PAGE LOG:', msg.text());
    }
  });
  page.on('pageerror', err => {
    console.error('PAGE ERROR EXCEPTION:', err.message, err.stack);
  });

  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  try {
    // ----------------------------------------------------
    // Scenario 1: Slider and Checked State Persistence (Existing)
    // ----------------------------------------------------
    console.log("Scenario 1: Slider and check state validations...");
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    console.log("Opening Duplicate Finder...");
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');
    await duplicateFinderBtn.click();
    
    await page.waitForSelector('div[class*="workspace"]', { timeout: 10000 });
    logStep("Duplicate Finder screen loaded.");

    // Verify Default State (10MB)
    const sliderContainer = page.locator('div[class*="sliderContainer"]');
    await sliderContainer.waitFor({ state: 'visible' });

    const minSizeLabel = await page.locator('span[class*="sliderLabel"]').textContent();
    assert.ok(minSizeLabel.includes("10 MB"), "Slider default label should show 10 MB");

    // Verify slider input value
    const sliderInput = page.locator('input[class*="sizeSlider"]');
    const sliderVal = await sliderInput.inputValue();
    assert.strictEqual(sliderVal, "2", "Default slider index should be 2 (10MB)");

    // Verify groups under 10MB are hidden
    const taxReturnCard = page.locator('div[class*="groupCard"]:has-text("tax_return_2025.pdf")');
    const weddingPhotoCard = page.locator('div[class*="groupCard"]:has-text("wedding_photo.png")');
    const xcodeCard = page.locator('div[class*="groupCard"]:has-text("Xcode_17_Beta_2.xip")');
    await xcodeCard.waitFor({ state: 'visible', timeout: 5000 });

    await page.locator('div[class*="groupsList"]').evaluate(el => el.scrollTop = el.scrollHeight);
    await page.waitForTimeout(300);

    assert.strictEqual(await taxReturnCard.count(), 0, "tax_return_2025.pdf (1.25MB) should be hidden at 10MB filter");
    assert.strictEqual(await weddingPhotoCard.count(), 0, "wedding_photo.png (8.2MB) should be hidden at 10MB filter");

    // Verify statistics and Filtered Size calculations
    const potentialSavingsBadge = page.locator('div[class*="wastedSpaceBadge"]');
    const savingsText = await potentialSavingsBadge.textContent();
    assert.ok(savingsText.includes("Potential Savings"), "Wasted space badge should render");

    const filteredStatsCard = page.locator('div[class*="statCard"]:has-text("smaller files filtered")');
    await filteredStatsCard.waitFor({ state: 'visible' });
    const filteredSizeText = await filteredStatsCard.textContent();
    assert.ok(filteredSizeText.includes("4 smaller files filtered"), "Filtered stats label should show file count");
    assert.ok(filteredSizeText.includes("18.9 MB"), "Filtered size should be exactly 18.9 MB");

    // Change Slider to 1MB (index 1)
    console.log("Sliding filter down to 1 MB...");
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(slider, "1");
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    // Verify revealed cards
    await taxReturnCard.waitFor({ state: 'visible', timeout: 5000 });
    await weddingPhotoCard.waitFor({ state: 'visible', timeout: 5000 });
    assert.strictEqual(await filteredStatsCard.count(), 0, "Filtered Size card should be hidden when filtered size is 0 B");

    // Test Checked States & Slider Changes
    const originalSelectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    
    console.log("Sliding filter back to 10 MB...");
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(slider, "2");
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    console.log("Sliding back to 1 MB...");
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(slider, "1");
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    const revertedSelectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    assert.strictEqual(revertedSelectedCountText, originalSelectedCountText, "Checked state should be preserved on slider slide-back");
    logStep("Slider filtering, stat card math, and checked state preservation validated.");

    // ----------------------------------------------------
    // Scenario 2: Loading State and Progress (NEW)
    // ----------------------------------------------------
    console.log("Scenario 2: Validating scanning loading states and progress...");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);

    // Mock get_duplicate_files to return a delayed promise
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_duplicate_files'] = () => {
        return new Promise((resolve) => {
          window.__resolveGetDuplicateFiles = () => {
            resolve([
              {
                size: 20000000, // 20MB
                files: [
                  { path: "/Users/mock-user/Downloads/file.zip", name: "file.zip", modified: Date.now() / 1000 },
                  { path: "/Users/mock-user/Desktop/file.zip", name: "file.zip", modified: Date.now() / 1000 }
                ]
              }
            ]);
          };
        });
      };
    });

    await duplicateFinderBtn.click();
    await page.waitForTimeout(300);

    // Verify loading container is visible and percentage ticks up
    const loadingContainer = page.locator('div[class*="loadingContainer"]');
    await loadingContainer.waitFor({ state: 'visible', timeout: 3000 });
    const loadingText = await loadingContainer.locator('p[class*="loadingText"]').textContent();
    const normalizedText = loadingText.toLowerCase();
    assert.ok(normalizedText.includes("scanning disk") || normalizedText.includes("comparing files"), "Should display scan status text");
    logStep("Loading container and spinner are visible during active scan.");

    // Resolve the scan
    await page.evaluate(() => {
      if (window.__resolveGetDuplicateFiles) window.__resolveGetDuplicateFiles();
    });
    await page.waitForSelector('div[class*="workspace"]', { timeout: 5000 });
    logStep("Scan resolved and workspace loaded.");

    // ----------------------------------------------------
    // Scenario 3: Empty State (NEW)
    // ----------------------------------------------------
    console.log("Scenario 3: Validating empty state...");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_duplicate_files'] = () => Promise.resolve([]);
    });

    await duplicateFinderBtn.click();
    const emptyState = page.locator('div[class*="emptyState"]');
    await emptyState.waitFor({ state: 'visible', timeout: 5000 });
    const emptyText = await emptyState.textContent();
    assert.ok(emptyText.includes("No duplicate files found"), "Should render empty state message");
    logStep("Empty state rendered correctly when no duplicates exist.");

    // ----------------------------------------------------
    // Scenario 4: Smart Select & Unselect All (NEW)
    // ----------------------------------------------------
    console.log("Scenario 4: Smart select and unselect all...");
    await page.goto('http://localhost:1420');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);
    await duplicateFinderBtn.click();
    await page.waitForSelector('div[class*="workspace"]');

    // Click Unselect All
    const unselectBtn = page.locator('button:has-text("Unselect All")');
    await unselectBtn.click();
    await page.waitForTimeout(200);
    let selectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    assert.ok(selectedCountText.includes("0 files"), "Should show 0 files selected after Unselect All");
    logStep("Unselect All clears all checked duplicate copies.");

    // Click Smart Select
    const smartSelectBtn = page.locator('button:has-text("Smart Select Duplicates")');
    await smartSelectBtn.click();
    await page.waitForTimeout(200);
    selectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    assert.ok(!selectedCountText.includes("0 files"), "Should select files after Smart Select");
    logStep("Smart Select Duplicates checks non-original copies automatically.");

    // ----------------------------------------------------
    // Scenario 5: Context Menu Operations (NEW)
    // ----------------------------------------------------
    console.log("Scenario 5: Testing context menu and single-file deletions...");
    await page.evaluate(() => {
      window.__lastQuickLookPath = null;
      window.__lastCopiedPath = null;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['quicklook_preview'] = (args) => {
        window.__lastQuickLookPath = args.path;
        return Promise.resolve();
      };
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.__lastCopiedPath = text;
          }
        },
        configurable: true
      });
    });

    // Clear checkboxes first so context menu targets a single file
    await page.click('button:has-text("Unselect All")');
    await page.waitForTimeout(200);

    // Right-click the second item inside the first card list
    const firstGroupFile = page.locator('div[class*="groupCard"] div[class*="fileRow"]').first();
    await firstGroupFile.click({ button: 'right' });
    await page.waitForTimeout(200);

    const contextMenu = page.locator('div[class*="customContextMenu"]');
    await contextMenu.waitFor({ state: 'visible' });
    logStep("Context menu opens on right-click.");

    // Click Quick View
    await contextMenu.locator('text="Quick View"').click();
    await page.waitForTimeout(200);
    const qlPath = await page.evaluate(() => window.__lastQuickLookPath);
    assert.ok(qlPath, "Quick View invoke should be triggered");
    logStep("Quick View menu action triggered successfully.");

    // Copy path
    await firstGroupFile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await contextMenu.locator('text="Copy Full Path"').click();
    await page.waitForTimeout(200);
    const copiedPath = await page.evaluate(() => window.__lastCopiedPath);
    assert.ok(copiedPath, "Copy Full Path menu action triggered successfully");

    // Click Move to Trash on context menu
    await firstGroupFile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await contextMenu.locator('text="Move to Trash"').click();

    // Confirm Trash Modal for single file
    const confirmModal = page.locator('div[role="dialog"]');
    await confirmModal.waitFor({ state: 'visible' });
    const modalBody = await confirmModal.locator('div[class*="body"] p').textContent();
    assert.ok(modalBody.includes("Are you sure you want to move") && modalBody.includes("to the Trash?"), "Should show single-file warning");
    logStep("Single file Move to Trash triggers single-item warning modal.");

    // Click Cancel
    await confirmModal.locator('button:has-text("Cancel")').click();
    await confirmModal.waitFor({ state: 'hidden' });
    logStep("Single file trash warning modal cancelled.");

    // ----------------------------------------------------
    // Scenario 6: Success & Error Alerts (NEW)
    // ----------------------------------------------------
    console.log("Scenario 6: Checking deletion alerts...");
    // Select a single duplicate file so the workspace remains visible after deletion
    await page.locator('div[class*="groupCard"]').first().locator('div[class*="fileRow"]').nth(1).click();
    await page.waitForTimeout(200);

    // Mock successful deletion
    await page.evaluate(() => {
      window.__mockTrashInvoke = true;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['trash_items'] = () => Promise.resolve();
    });

    const cleanBtn = page.locator('button:has-text("Move Selected to Trash")');
    await cleanBtn.click();
    await confirmModal.waitFor({ state: 'visible' });
    await confirmModal.locator('button:has-text("Confirm")').click();
    await confirmModal.waitFor({ state: 'hidden' });

    // Success alert should appear
    const successAlert = page.locator('div[class*="successAlert"]');
    await successAlert.waitFor({ state: 'visible', timeout: 5000 });
    const successMsg = await successAlert.textContent();
    assert.ok(successMsg.includes("Successfully deleted"), "Should show success reclaim message");
    logStep("Success alert displayed after successful cleanup.");

    // Mock failed deletion
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['trash_items'] = () => Promise.reject(new Error("Cleanup Failed"));
    });

    // Make sure we have selected items and click Clean again
    await smartSelectBtn.click();
    await cleanBtn.click();
    await confirmModal.waitFor({ state: 'visible' });
    await confirmModal.locator('button:has-text("Confirm")').click();
    await confirmModal.waitFor({ state: 'hidden' });

    // Warning alert should appear
    const errorAlert = page.locator('div[class*="errorAlert"]');
    await errorAlert.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Error alert displayed after failed cleanup.");

    // Remove dev-error-overlay if it appeared due to Sentry captureException
    await page.evaluate(() => {
      const overlay = document.getElementById('dev-error-overlay');
      if (overlay) overlay.remove();
    });

    // ----------------------------------------------------
    // Scenario 7: Rescan, New Scan, and Select Folder Buttons (NEW)
    // ----------------------------------------------------
    console.log("Scenario 7: Testing header controls...");
    // Rescan button
    await page.evaluate(() => {
      window.__getDuplicatesCalled = false;
      window.__getDemoDuplicatesCalled = false;
      Object.defineProperty(window, '__demoDuplicates', {
        get() {
          window.__getDemoDuplicatesCalled = true;
          return [];
        },
        configurable: true
      });
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_duplicate_files'] = () => {
        window.__getDuplicatesCalled = true;
        return Promise.resolve([]);
      };
    });
    await page.click('button[class*="rescanBtn"]');
    await page.waitForTimeout(500);
    const called = await page.evaluate(() => window.__getDuplicatesCalled || window.__getDemoDuplicatesCalled);
    assert.ok(called, "Rescan button should trigger a rescan (via demo data or get_duplicate_files)");
    logStep("Rescan button triggers rescan.");

    // Select Folder button
    await page.evaluate(() => {
      window.__selectFolderCalled = false;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['select_directory'] = () => {
        window.__selectFolderCalled = true;
        return Promise.resolve("/Users/mock-user/Pictures");
      };
    });
    await page.click('button[class*="selectFolderBtn"]');
    await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => window.__selectFolderCalled), "Select Folder button should invoke select_directory");
    logStep("Select Folder button triggers directory picker.");

    // New Scan button
    await page.click('button[class*="newScanBtn"]');
    await page.waitForSelector('div[class*="welcomeScreen"]');
    logStep("New Scan button returns to welcome screen.");

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 All Duplicate Finder extended tests completed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Duplicate Finder extended tests encountered a failure", err);
    try {
      const overlay = page.locator('#dev-error-overlay');
      if (await overlay.count() > 0) {
        console.error("Vite Dev Error Overlay is present! Content:");
        const text = await overlay.textContent();
        console.error(text);
      }
      await page.screenshot({ path: '/Users/wwarby/GIT/spectra-space/scratch/duplicate_slider_failure.png', fullPage: true });
      console.log("Failure screenshot saved to scratch/duplicate_slider_failure.png");
    } catch (screenshotErr) {
      console.error("Failed to capture failure details:", screenshotErr);
    }
    await browser.close();
    process.exit(1);
  }
})();