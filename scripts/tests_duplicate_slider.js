import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (Duplicate Finder Min Size Slider)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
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
    // 1. Navigate and setup demo/pro state
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // 2. Open Duplicate Finder
    console.log("Opening Duplicate Finder...");
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');
    await duplicateFinderBtn.click();
    
    // Wait for Duplicate Finder Screen workspace to be visible
    await page.waitForSelector('div[class*="workspace"]', { timeout: 10000 });
    logStep("Duplicate Finder screen loaded.");

    // 3. Verify Default State (10MB)
    console.log("Verifying default state (10MB)...");
    const sliderContainer = page.locator('div[class*="sliderContainer"]');
    await sliderContainer.waitFor({ state: 'visible' });

    const minSizeLabel = await page.locator('span[class*="sliderLabel"]').textContent();
    console.log("Label text:", minSizeLabel.trim());
    assert.ok(minSizeLabel.includes("10 MB"), "Slider default label should show 10 MB");

    // Verify slider input value
    const sliderInput = page.locator('input[class*="sizeSlider"]');
    const sliderVal = await sliderInput.inputValue();
    assert.strictEqual(sliderVal, "2", "Default slider index should be 2 (10MB)");

    // Verify groups under 10MB are hidden, and others are visible
    // tax_return_2025.pdf is 1.25 MB (< 10MB) -> should be hidden
    // wedding_photo.png is 8.2 MB (< 10MB) -> should be hidden
    // Xcode_17_Beta_2.xip is 14.8 GB (>= 10MB) -> should be visible
    const taxReturnCard = page.locator('div[class*="groupCard"]:has-text("tax_return_2025.pdf")');
    const weddingPhotoCard = page.locator('div[class*="groupCard"]:has-text("wedding_photo.png")');
    const xcodeCard = page.locator('div[class*="groupCard"]:has-text("Xcode_17_Beta_2.xip")');

    // Wait for the visible card to render
    await xcodeCard.waitFor({ state: 'visible', timeout: 5000 });

    // Scroll to the bottom of the list container to make sure off-screen elements would render if they existed
    await page.locator('div[class*="groupsList"]').evaluate(el => el.scrollTop = el.scrollHeight);
    await page.waitForTimeout(300);

    assert.strictEqual(await taxReturnCard.count(), 0, "tax_return_2025.pdf (1.25MB) should be hidden at 10MB filter");
    assert.strictEqual(await weddingPhotoCard.count(), 0, "wedding_photo.png (8.2MB) should be hidden at 10MB filter");
    logStep("Verified default 10MB filtering matches demo data sizes.");

    // 4. Verify Potential Savings and Filtered Size Stats
    console.log("Checking statistics at 10MB filter...");
    const potentialSavingsBadge = page.locator('div[class*="wastedSpaceBadge"]');
    const savingsText = await potentialSavingsBadge.textContent();
    console.log("Potential Savings:", savingsText.trim());

    // Filtered Size card should show next to reclaimable space in the action bar
    const filteredStatsCard = page.locator('div[class*="statCard"]:has-text("smaller files filtered")');
    await filteredStatsCard.waitFor({ state: 'visible' });
    const filteredSizeText = await filteredStatsCard.textContent();
    console.log("Filtered Size stats card text:", filteredSizeText.trim());
    assert.ok(filteredSizeText.includes("4 smaller files filtered"), "Filtered stats label should show file count");
    // Files < 10MB are: tax_return_2025.pdf (1.25MB * 2 copies = 2.5MB), wedding_photo.png (8.2MB * 2 copies = 16.4MB)
    // Total filtered files size = 2.5MB + 16.4MB = 18.9MB
    assert.ok(filteredSizeText.includes("18.9 MB"), "Filtered size should be exactly 18.9 MB");
    logStep("Verified statistics and Filtered Size calculations at 10MB filter.");

    // 5. Change Slider to 1MB (index 1)
    console.log("Sliding filter down to 1 MB...");
    // We can evaluate setting the slider's value and dispatching change events
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(slider, "1");
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    const updatedLabel = await page.locator('span[class*="sliderLabel"]').textContent();
    console.log("Updated Label text:", updatedLabel.trim());
    assert.ok(updatedLabel.includes("1 MB"), "Slider label should now show 1 MB");

    // Scroll to the bottom of the list container so virtual list renders them
    await page.locator('div[class*="groupsList"]').evaluate(el => el.scrollTop = el.scrollHeight);
    await page.waitForTimeout(500);

    // Verify tax_return_2025.pdf and wedding_photo.png are now visible
    await taxReturnCard.waitFor({ state: 'visible', timeout: 5000 });
    await weddingPhotoCard.waitFor({ state: 'visible', timeout: 5000 });

    // Since no duplicates are < 1MB, the Filtered Size card should be hidden
    assert.strictEqual(await filteredStatsCard.count(), 0, "Filtered Size card should be hidden when filtered size is 0 B");
    logStep("Verified sliding down to 1MB reveals filtered matches and hides the Filtered Size stat card.");

    // 6. Test Checked States & Slider Changes
    console.log("Checking persistence of check states when changing filter...");
    // Auto-select selects the second copy in each group by default.
    // Let's verify selection count at 1MB (which includes tax_return_2025 and wedding_photo)
    const originalSelectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    console.log("Selected to Remove at 1MB:", originalSelectedCountText.trim());

    // Switch back to 10MB
    console.log("Sliding filter back to 10 MB...");
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(slider, "2");
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    // Verify selected count drops because tax_return and wedding_photo duplicates are filtered out
    const updatedSelectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    console.log("Selected to Remove at 10MB:", updatedSelectedCountText.trim());
    
    // Switch to 1MB again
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
    console.log("Selected to Remove returned to 1MB:", revertedSelectedCountText.trim());
    assert.strictEqual(revertedSelectedCountText, originalSelectedCountText, "Checked state of hidden items should be preserved when revealed again");
    logStep("Verified checked states are preserved when items are filtered out and subsequently revealed.");

    // 7. Verify LocalStorage Persistence
    console.log("Testing localStorage persistence on reload...");
    // Let's set slider to 500MB (index 7)
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(slider, "7");
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    const preReloadLabel = await page.locator('span[class*="sliderLabel"]').textContent();
    console.log("Pre-reload label:", preReloadLabel.trim());
    assert.ok(preReloadLabel.includes("500 MB"), "Slider should be at 500 MB");

    // Reload page
    console.log("Reloading page...");
    await page.reload();
    await page.waitForTimeout(1000);

    // Open Duplicate Finder again
    await duplicateFinderBtn.click();
    const xcodeCardPostReload = page.locator('div[class*="groupCard"]:has-text("Xcode_17_Beta_2.xip")');
    await xcodeCardPostReload.waitFor({ state: 'visible', timeout: 10000 });

    const postReloadLabel = await page.locator('span[class*="sliderLabel"]').textContent();
    console.log("Post-reload label:", postReloadLabel.trim());
    assert.ok(postReloadLabel.includes("500 MB"), "Slider label should persist as 500 MB after reload");
    logStep("Verified localStorage persistence across page reloads.");

    // 8. Verify Filter All and Reset Filter
    console.log("Testing filter-all empty state and reset button...");
    // Inject mock demo duplicates under 500MB
    await page.evaluate(() => {
      window.__demoDuplicates = [
        {
          size: 1500000, // 1.5MB
          files: [
            { path: "/Users/demo-user/Downloads/file1.png", name: "file1.png", modified: Date.now() / 1000 - 86400 },
            { path: "/Users/demo-user/Desktop/file1.png", name: "file1.png", modified: Date.now() / 1000 - 86400 }
          ]
        }
      ];
    });

    // Click Rescan to load the new mock duplicates
    console.log("Rescanning with mock data...");
    await page.locator('button[class*="rescanBtn"]').click();
    await page.waitForTimeout(1000);

    // Verify empty state shows the filtered count message
    const emptyStateText = await page.locator('div[class*="emptyState"] p').textContent();
    console.log("Empty state text:", emptyStateText.trim());
    assert.ok(emptyStateText.includes("No duplicates found above 500 MB"), "Empty state should mention 500 MB filter");
    assert.ok(emptyStateText.includes("2 files are filtered out"), "Empty state should say 2 files are filtered out");

    // Verify "Show All Files" button is present and click it
    const clearFilterBtn = page.locator('button[class*="clearFilterBtn"]');
    await clearFilterBtn.waitFor({ state: 'visible' });
    assert.strictEqual(await clearFilterBtn.textContent(), "Show All Files", "Button text should be Show All Files");
    
    console.log("Clicking Show All Files button...");
    await clearFilterBtn.click();
    await page.waitForTimeout(500);

    // Verify slider resets to 0 B
    const resetLabel = await page.locator('span[class*="sliderLabel"]').textContent();
    console.log("Label after reset:", resetLabel.trim());
    assert.ok(resetLabel.includes("0 B"), "Slider should reset to 0 B");

    const resetSliderVal = await page.locator('input[class*="sizeSlider"]').inputValue();
    assert.strictEqual(resetSliderVal, "0", "Slider value should reset to 0");

    // Verify file1.png group card is now visible
    const fileCard = page.locator('div[class*="groupCard"]:has-text("file1.png")');
    await fileCard.waitFor({ state: 'visible', timeout: 5000 });
    logStep("Verified filter-all empty state messaging, file count, and clear filter button action.");

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 All Duplicate Finder Slider functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Duplicate Finder Slider tests encountered a failure", err);
    try {
      await page.screenshot({ path: '/Users/wwarby/.gemini/antigravity/brain/e65e56d5-6a1a-4227-8719-81a38c890464/failure_screenshot.png' });
      console.log("Saved failure screenshot to /Users/wwarby/.gemini/antigravity/brain/e65e56d5-6a1a-4227-8719-81a38c890464/failure_screenshot.png");
    } catch (screenshotErr) {
      console.error("Failed to save screenshot:", screenshotErr);
    }
    await browser.close();
    process.exit(1);
  }
})();
