/**
 * autoupdate.spec.js — migrated from scripts/tests_autoupdate.js
 *
 * Covers: manual update check via Settings, version badge format, changelog,
 * download progress, relaunch trigger, cancel/dismiss, download error state,
 * and locked UI during active download.
 */
import { test, expect } from './fixtures/app.fixture.js';
import { setupMockUpdateFiles, cleanupMockFiles } from './support/update-files.js';

test.describe('Auto-Update', () => {
  test.beforeAll(() => {
    setupMockUpdateFiles();
  });

  test.afterAll(() => {
    cleanupMockFiles();
  });

  test.beforeEach(async ({ context, page, mocks }) => {
    // Install the full updater IPC mock set via addInitScript so it
    // survives page reloads within each test.
    await context.addInitScript(() => {
      window.__mockInvokes['plugin:app|version'] = () => Promise.resolve('0.1.45');
      window.__mockInvokes['get_license_status'] = () => Promise.resolve(null);

      // Real-network updater check — hits the Vite dev server
      window.__mockInvokes['plugin:updater|check'] = async (args) => {
        window.__updaterChecked = true;
        const includeBeta = args?.headers?.['x-include-beta'] === 'true';
        const url = includeBeta
          ? 'http://localhost:1420/updates/latest-beta.json'
          : 'http://localhost:1420/updates/latest.json';
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`HTTP error ${res.status}`);
          const manifest = await res.json();
          return {
            rid: 8888,
            currentVersion: '0.1.45',
            version: manifest.version,
            date: manifest.pub_date || manifest.date || new Date().toISOString(),
            body: manifest.notes || ''
          };
        } catch (err) {
          console.error('Mock updater check failed:', err);
          return null;
        }
      };

      window.__mockInvokes['plugin:updater|download_and_install'] = async (args) => {
        window.__updaterDownloadStarted = true;

        const channelStr = args.onEvent;
        const channelId = typeof channelStr === 'string' ? Number(channelStr.split(':')[1]) : channelStr;

        const send = (index, message) => {
          window.__TAURI_INTERNALS__.runCallback(channelId, { index, message });
        };
        const end = (index) => {
          window.__TAURI_INTERNALS__.runCallback(channelId, { index, end: true });
        };

        if (window.__mockDownloadBehavior === 'fail') {
          throw new Error('Mock download connection timed out');
        }

        try {
          const resManifest = await fetch('http://localhost:1420/updates/latest.json');
          const manifest = await resManifest.json();
          const platform = manifest.platforms?.['darwin-aarch64'] || manifest.platforms?.['darwin-x86_64'];
          const downloadUrl = platform?.url;
          if (!downloadUrl) throw new Error('No download URL found in manifest');

          const response = await fetch(downloadUrl);
          if (!response.ok) throw new Error(`Failed to download update: HTTP ${response.status}`);

          const contentLength = Number(response.headers.get('content-length')) || 1000;
          const reader = response.body.getReader();
          let index = 0;
          send(index++, { event: 'Started', data: { contentLength } });

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            send(index++, { event: 'Progress', data: { chunkLength: value.length } });
          }

          if (window.__mockDownloadBehavior === 'hang') {
            return new Promise(() => {});
          }

          send(index++, { event: 'Finished' });
          end(index++);
        } catch (err) {
          console.error('Mock download_and_install failed:', err);
          end(0);
          throw err;
        }
        return Promise.resolve();
      };

      window.__mockInvokes['relaunch_app'] = () => {
        window.__relaunchAppCalled = true;
        return Promise.resolve();
      };

      window.__updaterChecked = false;
      window.__updaterDownloadStarted = false;
      window.__relaunchAppCalled = false;
      window.__mockDownloadBehavior = null;
    });

    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('settings.autoUpdate', 'false');
      localStorage.setItem('settings.includeBeta', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);
  });

  // -----------------------------------------------------------------------
  // Scenario 1: Manual check, version badge, changelog, download, relaunch
  // -----------------------------------------------------------------------
  test('Manual update check shows correct version badge, changelog, and completes download', async ({ page }) => {
    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    await page.click('button:has-text("Check for Updates")');

    const updateTitle = page.locator('h2[class*="title"]:has-text("Software Update")');
    await expect(updateTitle).toBeVisible({ timeout: 5000 });

    const versionBadge = page.locator('div[class*="versionBadge"]');
    const versionBadgeText = await versionBadge.innerText();
    expect(versionBadgeText.trim()).toBe('Version 0.1.46 is now available (you have 0.1.45).');

    const changelogBody = await page.locator('div[class*="changelogBody"]').innerText();
    expect(changelogBody).toContain('Friction-free auto-update test passing');

    await page.click('button:has-text("Update and Relaunch")');

    const progressLabel = page.locator('div[class*="progressLabel"]');
    await expect(progressLabel).toBeVisible({ timeout: 3000 });

    await page.waitForFunction(() => window.__relaunchAppCalled === true, null, { timeout: 8000 });

    const updaterChecked = await page.evaluate(() => window.__updaterChecked);
    const updaterDownloadStarted = await page.evaluate(() => window.__updaterDownloadStarted);
    expect(updaterChecked).toBe(true);
    expect(updaterDownloadStarted).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Scenario 2: Cancel / dismiss behavior
  // -----------------------------------------------------------------------
  test('Update modal can be dismissed via Update Later button', async ({ page }) => {
    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    await page.click('button:has-text("Check for Updates")');
    const updateTitle = page.locator('h2[class*="title"]:has-text("Software Update")');
    await expect(updateTitle).toBeVisible({ timeout: 5000 });

    const closeBtn = page.locator('button[class*="closeBtn"]');
    const laterBtn = page.locator('button[class*="laterBtn"]');
    await expect(closeBtn).toBeVisible({ timeout: 2000 });
    await expect(laterBtn).toBeVisible({ timeout: 2000 });

    await laterBtn.click();
    await expect(updateTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 3: Error state during download
  // -----------------------------------------------------------------------
  test('Download failure shows error box and allows cancel', async ({ page }) => {
    await page.evaluate(() => { window.__mockDownloadBehavior = 'fail'; });

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    await page.click('button:has-text("Check for Updates")');
    const updateTitle = page.locator('h2[class*="title"]:has-text("Software Update")');
    await expect(updateTitle).toBeVisible({ timeout: 5000 });

    await page.click('button:has-text("Update and Relaunch")');

    const errorBox = page.locator('div[class*="errorBox"]');
    await expect(errorBox).toBeVisible({ timeout: 5000 });

    const closeBtn = page.locator('button[class*="closeBtn"]');
    await expect(closeBtn).toBeVisible({ timeout: 2000 });

    const actionsCancelBtn = page.locator('div[class*="actions"] button:has-text("Cancel")');
    await expect(actionsCancelBtn).toBeVisible({ timeout: 2000 });

    // Remove dev-error-overlay if it appeared due to Sentry captureException
    await page.evaluate(() => {
      const overlay = document.getElementById('dev-error-overlay');
      if (overlay) overlay.remove();
    });

    await actionsCancelBtn.click();
    await expect(updateTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 4: UI locked during active download
  // -----------------------------------------------------------------------
  test('Dismiss controls are hidden during active download and backdrop click is blocked', async ({ page }) => {
    await page.evaluate(() => { window.__mockDownloadBehavior = 'hang'; });

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    await page.click('button:has-text("Check for Updates")');
    const updateTitle = page.locator('h2[class*="title"]:has-text("Software Update")');
    await expect(updateTitle).toBeVisible({ timeout: 5000 });

    await page.click('button:has-text("Update and Relaunch")');

    const progressLabel = page.locator('div[class*="progressLabel"]');
    await expect(progressLabel).toBeVisible({ timeout: 5000 });

    const closeBtn = page.locator('button[class*="closeBtn"]');
    const closeBtnVisible = await closeBtn.isVisible();
    expect(closeBtnVisible).toBe(false);

    const laterBtnCount = await page.locator('button[class*="laterBtn"]').count();
    expect(laterBtnCount).toBe(0);

    // Backdrop click should not dismiss
    const overlay = page.locator('div[class*="modalOverlay"]');
    if (await overlay.count() > 0) {
      await overlay.click({ position: { x: 5, y: 5 } });
      await page.waitForTimeout(500);
      expect(await updateTitle.isVisible()).toBe(true);
    }
  });
});
