/**
 * welcome.spec.js — migrated from scripts/tests_welcome.js
 *
 * Covers: disk space diagnostics, scan and cancel, backdrop navigation, scan error.
 */
import { test, expect } from './fixtures/app.fixture.js';

test.describe('Welcome Screen', () => {
  // -----------------------------------------------------------------------
  // Disk Space Diagnostic Panel (Loading & Populated)
  // -----------------------------------------------------------------------
  test('Disk space panel shows loading state then populates', async ({ page, context }) => {
    // Wire up delayed disk space mock via context init script so it survives the reload:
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

    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-mock-delayed-disk', 'true');
    });

    await page.reload();
    await page.waitForTimeout(500);

    // Verify "Loading..." placeholders
    await expect(page.locator('span[class*="widgetVal"]:has-text("Loading...")')).toBeVisible({ timeout: 3000 });
    await expect(page.locator('span:has-text("Loading storage info")')).toBeVisible({ timeout: 3000 });

    // Resolve the promise and clear the delay flag
    await page.evaluate(() => {
      if (window.__resolveDiskSpace) window.__resolveDiskSpace();
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.waitForTimeout(500);

    // Verify populated stats
    await expect(page.locator('span[class*="widgetVal"]:has-text("40% free")')).toBeVisible({ timeout: 3000 });
    const diskStatsRow = page.locator('div[class*="diskStatsRow"]');
    const statsText = await diskStatsRow.textContent();
    expect(statsText).toContain('300 GB / 500 GB');
  });

  // -----------------------------------------------------------------------
  // Scan Home Directory (Non-Demo) & Cancel Scan
  // -----------------------------------------------------------------------
  test('Scan Home Directory with never-resolving scan allows cancel', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['start_scan'] = () => new Promise(() => {}); // never resolves
      window.__mockInvokes['cancel_scan'] = () => Promise.resolve();
      window.__mockInvokes['clear_scan_state'] = () => Promise.resolve();
    });

    await page.click('button:has-text("Scan Home Directory")');

    const cancelScanBtn = page.locator('button:has-text("Cancel Scan")');
    await expect(cancelScanBtn).toBeVisible({ timeout: 5000 });

    await cancelScanBtn.click();
    await page.waitForTimeout(1000);

    await expect(page.locator('div[class*="welcomeScreen"]')).toBeVisible({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Backdrop Click / onCancel Back-navigation (when scanResult exists)
  // -----------------------------------------------------------------------
  test('Backdrop click on WelcomeScreen returns to previous scan result', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Run a demo scan
    await page.click('button:has-text("Scan Home Directory")');
    const resultsWorkspace = page.locator('div[class*="resultsWorkspace"]');
    await expect(resultsWorkspace).toBeVisible({ timeout: 5000 });

    // Click New Scan to return to WelcomeScreen
    const newScanBtn = page.locator('button[class*="newScanBtn"]');
    await newScanBtn.click();

    const welcomeScreen = page.locator('div[class*="welcomeScreen"]');
    await expect(welcomeScreen).toBeVisible({ timeout: 5000 });

    // Click backdrop
    await welcomeScreen.click({ position: { x: 5, y: 5 } });
    await expect(resultsWorkspace).toBeVisible({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Backdrop Click When User Has Never Scanned
  // -----------------------------------------------------------------------
  test('Backdrop click stays on WelcomeScreen when no scan has been performed', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const welcomeScreen = page.locator('div[class*="welcomeScreen"]');
    await expect(welcomeScreen).toBeVisible({ timeout: 5000 });

    await welcomeScreen.click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(500);

    expect(await page.locator('div[class*="welcomeScreen"]').isVisible()).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Scan Error Message Display
  // -----------------------------------------------------------------------
  test('Scan error displays error message on welcome screen', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['start_scan'] = () => Promise.reject(new Error('Path does not exist'));
    });

    await page.click('button:has-text("Scan Home Directory")');

    const errorMsgContainer = page.locator('div[class*="errorMessage"]');
    await expect(errorMsgContainer).toBeVisible({ timeout: 5000 });
    const errorText = await errorMsgContainer.textContent();
    expect(errorText.trim()).toBe('Path does not exist.');
  });

  // -----------------------------------------------------------------------
  // Scan Options
  // -----------------------------------------------------------------------
  test('Shows all 4 scan/cleanup options', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const scanHomeBtn = page.locator('button:has-text("Scan Home Directory")');
    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const scanWholeDiskBtn = page.locator('button:has-text("Scan Whole Hard Drive")');
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');

    await expect(scanHomeBtn).toBeVisible({ timeout: 2000 });
    await expect(selectFolderBtn).toBeVisible({ timeout: 2000 });
    await expect(scanWholeDiskBtn).toBeVisible({ timeout: 2000 });
    await expect(duplicateFinderBtn).toBeVisible({ timeout: 2000 });
  });
});
