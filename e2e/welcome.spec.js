/**
 * welcome.spec.js — migrated from scripts/tests_welcome.js
 *
 * Covers: settings button, disk space diagnostics, nudge banner keyboard
 * activation, scan + cancel, backdrop navigation, scan error, free/pro modes.
 */
import { test, expect } from './fixtures/app.fixture.js';

test.describe('Welcome Screen', () => {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['check_app_sandboxed'] = () => {
        const isSandboxedVal = localStorage.getItem('spectra-space-mock-sandboxed') === 'true';
        return Promise.resolve(isSandboxedVal);
      };
    });
  });
  // -----------------------------------------------------------------------
  // Settings Button Opens SettingsModal
  // -----------------------------------------------------------------------
  test('Settings button opens and closes SettingsModal', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const settingsBtn = page.locator('button[class*="settingsBtn"]');
    await expect(settingsBtn).toBeVisible({ timeout: 5000 });
    await settingsBtn.click();

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    const closeBtn = page.locator('button[class*="closeX"]');
    await closeBtn.click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });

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
      localStorage.setItem('spectra-space-pro', 'false');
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
    expect(statsText).toContain('300 GB used');
    expect(statsText).toContain('500 GB total');
  });

  // -----------------------------------------------------------------------
  // Nudge Banner Keyboard Activation (Enter/Space)
  // -----------------------------------------------------------------------
  test('Nudge banner opens upgrade modal via Enter and Space keys', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const nudgeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await expect(nudgeBanner).toBeVisible({ timeout: 5000 });

    const upgradeModal = page.locator('div[role="dialog"] h2:has-text("Upgrade to Pro")');
    const cancelModalBtn = page.locator('div[role="dialog"] button:has-text("Cancel")');

    // Enter Keydown
    await nudgeBanner.focus();
    await page.keyboard.press('Enter');
    await expect(upgradeModal).toBeVisible({ timeout: 5000 });
    await cancelModalBtn.click();
    await expect(upgradeModal).toBeHidden({ timeout: 5000 });

    // Space Keydown
    await nudgeBanner.focus();
    await page.keyboard.press('Space');
    await expect(upgradeModal).toBeVisible({ timeout: 5000 });
    await cancelModalBtn.click();
    await expect(upgradeModal).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scan Home Directory (Non-Demo) & Cancel Scan
  // -----------------------------------------------------------------------
  test('Scan Home Directory with never-resolving scan allows cancel', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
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

    await expect(page.locator('div[class*="proUpgradeNudgeBanner"]')).toBeVisible({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Backdrop Click / onCancel Back-navigation (when scanResult exists)
  // -----------------------------------------------------------------------
  test('Backdrop click on WelcomeScreen returns to previous scan result', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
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
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const welcomeScreen = page.locator('div[class*="welcomeScreen"]');
    await expect(welcomeScreen).toBeVisible({ timeout: 5000 });

    await welcomeScreen.click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(500);

    expect(await page.locator('div[class*="proUpgradeNudgeBanner"]').isVisible()).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Scan Error Message Display
  // -----------------------------------------------------------------------
  test('Scan error displays error message on welcome screen', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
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
  // Welcome Screen in Free Mode
  // -----------------------------------------------------------------------
  test('Free mode (sandboxed) shows upgrade banner and only one scan button', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const upgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await expect(upgradeBanner).toBeVisible({ timeout: 5000 });
    const upgradeBannerText = await upgradeBanner.textContent();
    expect(upgradeBannerText).toContain('Upgrade to Pro');

    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    await expect(selectFolderBtn).toBeVisible({ timeout: 2000 });

    const scanWholeDiskBtn = page.locator('button:has-text("Scan Whole Hard Drive")');
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');
    const scanHomeBtn = page.locator('button:has-text("Scan Home Directory")');

    await expect(scanWholeDiskBtn).toBeHidden({ timeout: 2000 });
    await expect(duplicateFinderBtn).toBeHidden({ timeout: 2000 });
    await expect(scanHomeBtn).toBeHidden({ timeout: 2000 });
  });

  test('Free mode (unsandboxed) shows upgrade banner and 4 options (3 gated)', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const upgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await expect(upgradeBanner).toBeVisible({ timeout: 5000 });

    const scanHomeBtn = page.locator('button:has-text("Scan Home Directory")');
    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const scanWholeDiskBtn = page.locator('button:has-text("Scan Whole Hard Drive")');
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');

    await expect(scanHomeBtn).toBeVisible({ timeout: 2000 });
    await expect(selectFolderBtn).toBeVisible({ timeout: 2000 });
    await expect(scanWholeDiskBtn).toBeVisible({ timeout: 2000 });
    await expect(duplicateFinderBtn).toBeVisible({ timeout: 2000 });

    expect(await selectFolderBtn.locator('span[class*="proBadgeLabel"]').isVisible()).toBe(true);
    expect(await scanWholeDiskBtn.locator('span[class*="proBadgeLabel"]').isVisible()).toBe(true);
    expect(await duplicateFinderBtn.locator('span[class*="proBadgeLabel"]').isVisible()).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Click Gated Buttons in Free Mode & Verify Paywall
  // -----------------------------------------------------------------------
  test('Selecting a folder outside home in free mode opens upgrade modal', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      window.__mockIsDev = false;
      window.__invokes = [];
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(false);
      window.__mockInvokes['select_directory'] = () => Promise.resolve('/Volumes/ExternalDrive'); // Outside Home!
    });

    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const upgradeModal = page.locator('div[role="dialog"] h2:has-text("Upgrade to Pro")');
    const cancelModalBtn = page.locator('div[role="dialog"] button:has-text("Cancel")');

    await selectFolderBtn.click();
    await expect(upgradeModal).toBeVisible({ timeout: 5000 });
    await cancelModalBtn.click();
    await expect(upgradeModal).toBeHidden({ timeout: 5000 });

    // Verify no start_scan was invoked
    const startScanInvoked = await page.evaluate(() => {
      return (window.__invokes || []).some(inv => inv.cmd === 'start_scan');
    });
    expect(startScanInvoked).toBe(false);
  });

  // -----------------------------------------------------------------------
  // Welcome Screen in Pro Mode
  // -----------------------------------------------------------------------
  test('Pro mode hides upgrade banner and shows all 4 scan/cleanup options', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const upgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await expect(upgradeBanner).toBeHidden({ timeout: 5000 });

    const scanHomeBtn = page.locator('button:has-text("Scan Home Directory")');
    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const scanWholeDiskBtn = page.locator('button:has-text("Scan Whole Hard Drive")');
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');

    await expect(scanHomeBtn).toBeVisible({ timeout: 2000 });
    await expect(selectFolderBtn).toBeVisible({ timeout: 2000 });
    await expect(scanWholeDiskBtn).toBeVisible({ timeout: 2000 });
    await expect(duplicateFinderBtn).toBeVisible({ timeout: 2000 });
  });

  test('Sandboxed Pro mode hides upgrade banner and shows only 2 options (Select Folder & Duplicate Finder)', async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.removeItem('spectra-space-mock-delayed-disk');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const upgradeBanner = page.locator('div[class*="proUpgradeNudgeBanner"]');
    await expect(upgradeBanner).toBeHidden({ timeout: 5000 });

    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const duplicateFinderBtn = page.locator('button:has-text("Duplicate Finder")');
    const scanHomeBtn = page.locator('button:has-text("Scan Home Directory")');
    const scanWholeDiskBtn = page.locator('button:has-text("Scan Whole Hard Drive")');

    await expect(selectFolderBtn).toBeVisible({ timeout: 2000 });
    await expect(duplicateFinderBtn).toBeVisible({ timeout: 2000 });

    await expect(scanHomeBtn).toBeHidden({ timeout: 2000 });
    await expect(scanWholeDiskBtn).toBeHidden({ timeout: 2000 });
  });
});
