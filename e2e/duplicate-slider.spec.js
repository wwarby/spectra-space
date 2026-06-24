/**
 * duplicate-slider.spec.js — migrated from scripts/tests_duplicate_slider.js
 *
 * Covers: slider default state, stat card math, checked state persistence
 * across slider changes, loading state, empty state, smart select/unselect,
 * context menu (quick view / copy path / move to trash), success/error alerts,
 * rescan / select folder / new scan buttons.
 */
import { test, expect } from './fixtures/app.fixture.js';

test.describe('Duplicate Finder Slider & Screen', () => {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
      window.__mockInvokes['select_directory'] = () => Promise.resolve('/Users/mock-user/Downloads');
    });
  });

  // -----------------------------------------------------------------------
  // Scenario 1: Slider default state, stat cards, checked-state persistence
  // -----------------------------------------------------------------------
  test('Slider shows default 10MB, filters small groups, stat cards are accurate, and checked state persists on slide-back', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.click('button:has-text("Duplicate Finder")');
    await page.waitForSelector('div[class*="workspace"]', { timeout: 10000 });

    // Default state — 10MB
    const sliderContainer = page.locator('div[class*="sliderContainer"]');
    await expect(sliderContainer).toBeVisible();

    const minSizeLabel = await page.locator('span[class*="sliderLabel"]').textContent();
    expect(minSizeLabel).toContain('10 MB');

    const sliderInput = page.locator('input[class*="sizeSlider"]');
    expect(await sliderInput.inputValue()).toBe('2');

    // Small groups are hidden
    await page.locator('div[class*="groupsList"]').evaluate(el => el.scrollTop = el.scrollHeight);
    await page.waitForTimeout(300);
    expect(await page.locator('div[class*="groupCard"]:has-text("tax_return_2025.pdf")').count()).toBe(0);
    expect(await page.locator('div[class*="groupCard"]:has-text("wedding_photo.png")').count()).toBe(0);

    // Stat card shows correct filtered count
    const filteredStatsCard = page.locator('div[class*="statCard"]:has-text("smaller files filtered")');
    await expect(filteredStatsCard).toBeVisible();
    const filteredSizeText = await filteredStatsCard.textContent();
    expect(filteredSizeText).toContain('4 smaller files filtered');
    expect(filteredSizeText).toContain('18.9 MB');

    // Slide to 1MB
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(slider, '1');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    await expect(page.locator('div[class*="groupCard"]:has-text("tax_return_2025.pdf")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('div[class*="groupCard"]:has-text("wedding_photo.png")')).toBeVisible({ timeout: 5000 });
    expect(await filteredStatsCard.count()).toBe(0);

    // Checked-state preserved through slide back and forward
    const originalSelectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();

    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(slider, '2');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(slider, '1');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(500);

    const revertedSelectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    expect(revertedSelectedCountText).toBe(originalSelectedCountText);
  });

  // -----------------------------------------------------------------------
  // Scenario 2: Loading state and progress
  // -----------------------------------------------------------------------
  test('Loading spinner shows during scan and disappears when resolved', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_duplicate_files'] = () => new Promise((resolve) => {
        window.__resolveGetDuplicateFiles = () => resolve([{
          size: 20000000,
          files: [
            { path: '/Users/mock-user/Downloads/file.zip', name: 'file.zip', modified: Date.now() / 1000 },
            { path: '/Users/mock-user/Desktop/file.zip', name: 'file.zip', modified: Date.now() / 1000 }
          ]
        }]);
      });
    });

    await page.click('button:has-text("Duplicate Finder")');
    await page.waitForTimeout(300);

    const loadingContainer = page.locator('div[class*="loadingContainer"]');
    await expect(loadingContainer).toBeVisible({ timeout: 3000 });
    const loadingText = await loadingContainer.locator('p[class*="loadingText"]').textContent();
    const normalizedText = loadingText.toLowerCase();
    expect(normalizedText.includes('scanning disk') || normalizedText.includes('comparing files')).toBe(true);

    await page.evaluate(() => { if (window.__resolveGetDuplicateFiles) window.__resolveGetDuplicateFiles(); });
    await page.waitForSelector('div[class*="workspace"]', { timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 3: Empty state
  // -----------------------------------------------------------------------
  test('Empty state message shows when no duplicates exist', async ({ page }) => {
    await page.goto('/');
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

    await page.click('button:has-text("Duplicate Finder")');

    const emptyState = page.locator('div[class*="emptyState"]');
    await expect(emptyState).toBeVisible({ timeout: 5000 });
    const emptyText = await emptyState.textContent();
    expect(emptyText).toContain('No duplicate files found');
  });

  // -----------------------------------------------------------------------
  // Scenario 4: Smart Select & Unselect All
  // -----------------------------------------------------------------------
  test('Unselect All clears and Smart Select re-selects duplicates', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);
    await page.click('button:has-text("Duplicate Finder")');
    await page.waitForSelector('div[class*="workspace"]');

    await page.locator('button:has-text("Unselect All")').click();
    await page.waitForTimeout(200);
    let selectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    expect(selectedCountText).toContain('0 files');

    await page.locator('button:has-text("Smart Select Duplicates")').click();
    await page.waitForTimeout(200);
    selectedCountText = await page.locator('div[class*="statCard"]:has-text("Selected to Remove")').textContent();
    expect(selectedCountText.includes('0 files')).toBe(false);
  });

  // -----------------------------------------------------------------------
  // Scenario 5: Context menu operations
  // -----------------------------------------------------------------------
  test('Context menu: Quick View, Copy Full Path, and Move to Trash single-item modal', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);
    await page.click('button:has-text("Duplicate Finder")');
    await page.waitForSelector('div[class*="workspace"]');

    await page.evaluate(() => {
      window.__lastQuickLookPath = null;
      window.__lastCopiedPath = null;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['quicklook_preview'] = (args) => {
        window.__lastQuickLookPath = args.path;
        return Promise.resolve();
      };
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => { window.__lastCopiedPath = text; } },
        configurable: true
      });
    });

    await page.click('button:has-text("Unselect All")');
    await page.waitForTimeout(200);

    const firstGroupFile = page.locator('div[class*="groupCard"] div[class*="fileRow"]').first();
    const contextMenu = page.locator('div[class*="customContextMenu"]');

    // Quick View
    await firstGroupFile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await expect(contextMenu).toBeVisible();
    await contextMenu.locator('text="Quick View"').click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__lastQuickLookPath)).toBeTruthy();

    // Copy Full Path
    await firstGroupFile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await contextMenu.locator('text="Copy Full Path"').click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__lastCopiedPath)).toBeTruthy();

    // Move to Trash → single-item modal
    await firstGroupFile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await contextMenu.locator('text="Move to Trash"').click();

    const confirmModal = page.locator('div[role="dialog"]');
    await expect(confirmModal).toBeVisible();
    const modalBody = await confirmModal.locator('div[class*="body"] p').textContent();
    expect(modalBody.includes('Are you sure you want to move') && modalBody.includes('to the Trash?')).toBe(true);

    await confirmModal.locator('button:has-text("Cancel")').click();
    await expect(confirmModal).toBeHidden();
  });

  // -----------------------------------------------------------------------
  // Scenario 6: Success & error alerts after bulk deletion
  // -----------------------------------------------------------------------
  test('Successful deletion shows success alert; failed deletion shows error alert', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);
    await page.click('button:has-text("Duplicate Finder")');
    await page.waitForSelector('div[class*="workspace"]');

    const smartSelectBtn = page.locator('button:has-text("Smart Select Duplicates")');
    const cleanBtn = page.locator('button:has-text("Move Selected to Trash")');
    const confirmModal = page.locator('div[role="dialog"]');

    // Select a single file for the success test
    await page.locator('div[class*="groupCard"]').first().locator('div[class*="fileRow"]').nth(1).click();
    await page.waitForTimeout(200);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['trash_items'] = () => Promise.resolve();
      window.__mockTrashInvoke = true;
    });

    await cleanBtn.click();
    await expect(confirmModal).toBeVisible();
    await confirmModal.locator('button:has-text("Confirm")').click();
    await expect(confirmModal).toBeHidden();

    const successAlert = page.locator('div[class*="successAlert"]');
    await expect(successAlert).toBeVisible({ timeout: 5000 });
    expect(await successAlert.textContent()).toContain('Successfully deleted');

    // Error case
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['trash_items'] = () => Promise.reject(new Error('Cleanup Failed'));
      window.__mockTrashInvoke = true;
    });

    await smartSelectBtn.click();
    await cleanBtn.click();
    await expect(confirmModal).toBeVisible();
    await confirmModal.locator('button:has-text("Confirm")').click();
    await expect(confirmModal).toBeHidden();

    const errorAlert = page.locator('div[class*="errorAlert"]');
    await expect(errorAlert).toBeVisible({ timeout: 5000 });

    // Clean up dev-error-overlay if present
    await page.evaluate(() => {
      const overlay = document.getElementById('dev-error-overlay');
      if (overlay) overlay.remove();
    });
  });

  // -----------------------------------------------------------------------
  // Scenario 7: Rescan, Select Folder, New Scan buttons
  // -----------------------------------------------------------------------
  test('Rescan triggers rescan, Select Folder opens picker, New Scan returns to welcome screen', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(500);

    // Set up get_duplicate_files mock before navigating to duplicate finder
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_duplicate_files'] = () => Promise.resolve([
        {
          size: 20000000,
          files: [
            { path: '/Users/mock-user/Downloads/file.zip', name: 'file.zip', modified: Date.now() / 1000 },
            { path: '/Users/mock-user/Desktop/file.zip', name: 'file.zip', modified: Date.now() / 1000 }
          ]
        }
      ]);
    });

    await page.click('button:has-text("Duplicate Finder")');
    await page.waitForSelector('div[class*="workspace"]');

    // Rescan
    await page.evaluate(() => {
      window.__getDuplicatesCalled = false;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_duplicate_files'] = () => {
        window.__getDuplicatesCalled = true;
        return Promise.resolve([]);
      };
    });
    await page.click('button[class*="rescanBtn"]');
    await page.waitForTimeout(500);
    const called = await page.evaluate(() => window.__getDuplicatesCalled);
    expect(called).toBe(true);


    // Select Folder
    await page.evaluate(() => {
      window.__selectFolderCalled = false;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['select_directory'] = () => { window.__selectFolderCalled = true; return Promise.resolve('/Users/mock-user/Pictures'); };
    });
    await page.click('button[class*="selectFolderBtn"]');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__selectFolderCalled)).toBe(true);

    // New Scan returns to welcome screen
    await page.click('button[class*="newScanBtn"]');
    await page.waitForSelector('div[class*="welcomeScreen"]');
  });
});
