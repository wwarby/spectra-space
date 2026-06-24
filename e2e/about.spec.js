/**
 * about.spec.js — migrated from scripts/tests_about.js
 *
 * Covers: About dialog content, version string, backdrop/Escape non-dismissal,
 * Website and Privacy Policy link URLs.
 */
import { test, expect } from './fixtures/app.fixture.js';
import fs from 'fs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const expectedVersion = `Version ${pkg.version}`;

test.describe('About Dialog', () => {
  test.beforeEach(async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['open_url'] = (args) => {
        window.__lastOpenedUrl = args.url;
        return Promise.resolve();
      };
      window.__lastOpenedUrl = null;
    });
  });

  test('About dialog shows correct version, telemetry text, and link URLs', async ({ page }) => {
    // Open About dialog via menu event
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-about');
    });

    const aboutTitle = page.locator('h2[class*="title"]:has-text("About SpectraSpace")');
    await expect(aboutTitle).toBeVisible({ timeout: 5000 });

    // Version string matches package.json
    const versionSpan = page.locator('span[class*="version"]');
    const versionText = await versionSpan.textContent();
    expect(versionText.trim()).toBe(expectedVersion);

    // Telemetry description
    await expect(page.locator('p:has-text("Telemetry: We capture anonymous system information")')).toBeVisible({ timeout: 2000 });

    // Backdrop click does NOT close the modal
    const overlay = page.locator('div[class*="overlay"]');
    await overlay.click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(500);
    expect(await aboutTitle.isVisible()).toBe(true);

    // Escape key does NOT close the modal
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    expect(await aboutTitle.isVisible()).toBe(true);

    // Website link
    await page.click('a:has-text("Website")');
    await page.waitForTimeout(200);
    const openedWebsiteUrl = await page.evaluate(() => window.__lastOpenedUrl);
    expect(openedWebsiteUrl).toBe('http://localhost:3000');

    // Reset tracker
    await page.evaluate(() => { window.__lastOpenedUrl = null; });

    // Privacy Policy link
    await page.click('a:has-text("Privacy Policy")');
    await page.waitForTimeout(200);
    const openedPrivacyUrl = await page.evaluate(() => window.__lastOpenedUrl);
    expect(openedPrivacyUrl).toBe('https://wwarby.github.io/spectra-space/privacy.html');

    // Close via Close button
    await page.click('button:has-text("Close")');
    await expect(aboutTitle).toBeHidden({ timeout: 5000 });
  });
});
