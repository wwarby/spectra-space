/**
 * scanning.spec.js — migrated from scripts/tests_scanning_screen.js
 *
 * Covers: scan progress stats + cancel, cloud storage provider warnings.
 */
import { test, expect } from './fixtures/app.fixture.js';

test.describe('Scanning Screen', () => {
  test.beforeEach(async ({ context, page, mocks }) => {
    // Register mocks that must survive page reloads via addInitScript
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
  });

  // -----------------------------------------------------------------------
  // Scenario 1: Scan progress stats and cancel
  // -----------------------------------------------------------------------
  test('Scan progress stats update correctly and cancel returns to welcome', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Reset + re-install mocks
    await page.evaluate(() => {
      window.__invokes = [];
      window.__cancelScanCalled = false;
      window.__clearScanStateCalled = false;
    });

    await page.click('button:has-text("Scan Home Directory")');

    const cancelScanBtn = page.locator('button:has-text("Cancel Scan")');
    await expect(cancelScanBtn).toBeVisible({ timeout: 5000 });

    // Emit mock scan-progress event
    await page.evaluate(() => {
      if (window.__mockEventListeners && window.__mockEventListeners['scan-progress']) {
        window.__mockEventListeners['scan-progress'].forEach(h => h({
          payload: {
            current_path: '/Users/mock-user/Downloads/large_file.mov',
            files_scanned: 15420,
            bytes_scanned: 120560000000, // ~120 GB
            top_level_total: 10,
            top_level_done: 4
          }
        }));
      }
    });
    await page.waitForTimeout(500);

    // Verify stats
    const filesFoundVal = await page.locator('div[class*="scanStatLabel"]:has-text("Files Found") + div').textContent();
    expect(filesFoundVal.trim()).toBe('15,420');

    const spaceComputedVal = await page.locator('div[class*="scanStatLabel"]:has-text("Space Computed") + div').textContent();
    expect(spaceComputedVal.includes('112.28 GB') || spaceComputedVal.includes('120.56')).toBe(true);

    const itemsProcessedLabel = await page.locator('div:has(> span:has-text("Top level items processed")) > span').nth(1).textContent();
    expect(itemsProcessedLabel.trim()).toBe('4 / 10');

    // Progress bar width
    const progressFill = page.locator('div[class*="progressFill"]');
    const fillStyle = await progressFill.getAttribute('style');
    expect(fillStyle).toContain('width: 40%');

    // Cancel
    await cancelScanBtn.click();
    await page.waitForTimeout(1000);

    const cancelCalled = await page.evaluate(() => window.__cancelScanCalled);
    const clearCalled = await page.evaluate(() => window.__clearScanStateCalled);
    expect(cancelCalled).toBe(true);
    expect(clearCalled).toBe(true);

    await expect(page.locator('div[class*="proUpgradeNudgeBanner"]')).toBeVisible({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 2: Cloud storage provider warnings
  // -----------------------------------------------------------------------
  test('Cloud storage paths show provider-specific warnings', async ({ page }) => {
    const cloudPaths = [
      { path: '/Users/mock-user/Library/CloudStorage/GoogleDrive-user', provider: 'Google Drive' },
      { path: '/Users/mock-user/Dropbox', provider: 'Dropbox' },
      { path: '/Users/mock-user/OneDrive', provider: 'OneDrive' },
      { path: '/Users/mock-user/Library/Mobile Documents/com~apple~CloudDocs', provider: 'iCloud' }
    ];

    for (const testCase of cloudPaths) {
      // Navigate to root before setting localStorage to avoid SecurityError
      await page.goto('/');
      await page.evaluate((mockPath) => {
        localStorage.setItem('spectra-space-pro', 'true');
        localStorage.setItem('spectra-space-mock-select-dir', mockPath);
      }, testCase.path);

      await page.reload();
      await page.waitForTimeout(500);

      // Click folder select button
      await page.click('button:has-text("Select a Folder & Scan")');

      // Wait for cloud warning alert
      const cloudAlert = page.locator('div[role="alert"]');
      await expect(cloudAlert).toBeVisible({ timeout: 5000 });

      const alertText = await cloudAlert.textContent();
      expect(alertText).toContain(testCase.provider);

      // Cancel scan to reset
      await page.click('button:has-text("Cancel Scan")');
      await page.waitForTimeout(500);
    }

  });
});
