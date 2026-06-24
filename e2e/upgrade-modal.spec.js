/**
 * upgrade-modal.spec.js — migrated from scripts/tests_upgrade_modal.js
 *
 * Covers: paywall gating (sandboxed + unsandboxed UpgradeModal), SandboxModal,
 * UpgradeSuccessModal with claim code copy and Settings navigation.
 */
import { test, expect } from './fixtures/app.fixture.js';

test.describe('Upgrade Modal', () => {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
      window.__mockInvokes['check_app_sandboxed'] = () => {
        const isSandboxedVal = localStorage.getItem('spectra-space-mock-sandboxed') === 'true';
        return Promise.resolve(isSandboxedVal);
      };
      window.__lastCopiedPath = null;
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => { window.__lastCopiedPath = text; } },
        configurable: true
      });
    });
  });

  // -----------------------------------------------------------------------
  // Scenario 1: Paywall gating — sandboxed mode
  // -----------------------------------------------------------------------
  test('Sandboxed UpgradeModal: Buy and Restore buttons are functional, modal dismisses via Escape and backdrop', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      window.__purchaseProCalled = false;
      window.__restorePurchasesCalled = false;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(true);
      window.__mockInvokes['purchase_pro_appstore'] = () => { window.__purchaseProCalled = true; return Promise.resolve(); };
      window.__mockInvokes['restore_purchases_appstore'] = () => { window.__restorePurchasesCalled = true; return Promise.resolve(); };
    });

    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const upgradeModalTitle = page.locator('h2[class*="title"]:has-text("Upgrade to Pro")');

    await selectFolderBtn.click();
    await expect(upgradeModalTitle).toBeVisible({ timeout: 5000 });

    const buyBtn = page.locator('button:has-text("Buy Pro — $9.99")');
    const restoreBtn = page.locator('button:has-text("Restore Purchases")');
    await expect(buyBtn).toBeVisible({ timeout: 2000 });
    await expect(restoreBtn).toBeVisible({ timeout: 2000 });

    await buyBtn.click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__purchaseProCalled)).toBe(true);

    await restoreBtn.click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__restorePurchasesCalled)).toBe(true);

    // Escape key dismisses
    await page.keyboard.press('Escape');
    await expect(upgradeModalTitle).toBeHidden({ timeout: 5000 });

    // Backdrop click dismisses
    await selectFolderBtn.click();
    await expect(upgradeModalTitle).toBeVisible({ timeout: 5000 });
    await page.locator('div[class*="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(upgradeModalTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 2: Paywall gating — unsandboxed/direct mode
  // -----------------------------------------------------------------------
  test('Direct UpgradeModal: Buy License opens store URL, license key input validates and submits', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      window.__lastOpenedUrl = null;
      window.__enterLicenseKeyArgs = null;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(false);
      window.__mockInvokes['open_url'] = (args) => { window.__lastOpenedUrl = args.url; return Promise.resolve(); };
      window.__mockInvokes['enter_license_key'] = (args) => {
        window.__enterLicenseKeyArgs = args;
        return Promise.resolve({ status: 'active', key: args.key });
      };
    });

    const selectFolderBtn = page.locator('button:has-text("Select a Folder & Scan")');
    const upgradeModalTitle = page.locator('h2[class*="title"]:has-text("Upgrade to Pro")');

    await selectFolderBtn.click();
    await expect(upgradeModalTitle).toBeVisible({ timeout: 5000 });

    // Buy License opens correct URL
    await page.locator('button:has-text("Buy License")').click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__lastOpenedUrl)).toBe('https://store.spectraspace.app');

    // License key input validation
    const licenseInput = page.locator('input[placeholder*="XXXXX-XXXXX"]');
    const activateBtn = page.locator('button:has-text("Activate")');

    expect(await activateBtn.isDisabled()).toBe(true);

    await licenseInput.fill('SPECTRA');
    await page.waitForTimeout(100);
    expect(await activateBtn.isDisabled()).toBe(true);

    await licenseInput.click();
    await page.keyboard.press('Meta+A');
    await page.keyboard.insertText('SPECTRAVALIDKEY1234567890');
    await page.waitForTimeout(200);
    expect(await licenseInput.inputValue()).toBe('SPECT-RAVAL-IDKEY-12345-67890');

    expect(await activateBtn.isDisabled()).toBe(false);
    await activateBtn.click();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__enterLicenseKeyArgs?.key)).toBe('SPECT-RAVAL-IDKEY-12345-67890');

    await page.locator('button:has-text("Cancel")').click();
    await expect(upgradeModalTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 3: SandboxModal on "Scan Whole Hard Drive"
  // -----------------------------------------------------------------------
  test('SandboxModal: Cancel does not call select_directory; Select a Folder does', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-demo-data', 'false');
    });
    await page.reload();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      window.__selectDirCalled = false;
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['select_directory'] = () => { window.__selectDirCalled = true; return Promise.resolve('/Users/mock-user/Documents'); };
      window.__mockInvokes['start_scan'] = () => new Promise(() => {}); // never resolves
      window.__mockInvokes['cancel_scan'] = () => Promise.resolve();
      window.__mockInvokes['clear_scan_state'] = () => Promise.resolve();
    });

    await page.click('button:has-text("Scan Whole Hard Drive")');

    const sandboxModalTitle = page.locator('h2[class*="title"]:has-text("macOS Sandbox")');
    await expect(sandboxModalTitle).toBeVisible({ timeout: 5000 });

    // Cancel — no select_directory call
    await page.locator('div[role="dialog"] button:has-text("Cancel")').click();
    await expect(sandboxModalTitle).toBeHidden({ timeout: 5000 });
    expect(await page.evaluate(() => window.__selectDirCalled)).toBe(false);

    // Confirm — select_directory called
    await page.click('button:has-text("Scan Whole Hard Drive")');
    await expect(sandboxModalTitle).toBeVisible({ timeout: 5000 });
    await page.locator('div[role="dialog"] button:has-text("Select a Folder & Scan")').click();
    await expect(sandboxModalTitle).toBeHidden({ timeout: 5000 });
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__selectDirCalled)).toBe(true);

    await page.click('button:has-text("Cancel Scan")');
    await page.waitForTimeout(500);
  });

  // -----------------------------------------------------------------------
  // Scenario 4: UpgradeSuccessModal — claim code, copy, open settings
  // -----------------------------------------------------------------------
  test('UpgradeSuccessModal shows claim code, copy button works, and Learn more opens settings', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-code', 'SS-CLAIM-12345-67890');
    });
    await page.reload();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_claim_code'] = () => Promise.resolve('SS-CLAIM-12345-67890');
    });

    // Trigger via native pro-purchased-success event
    await page.evaluate(() => {
      if (window.__mockEventListeners?.['pro-purchased-success']) {
        window.__mockEventListeners['pro-purchased-success'].forEach(h => h({ payload: 'MOCK_TXN_ID_9999' }));
      }
    });
    await page.waitForTimeout(1000);

    const successModalTitle = page.locator('h2[class*="title"]:has-text("Welcome to Pro!")');
    await expect(successModalTitle).toBeVisible({ timeout: 5000 });

    // Claim code visible
    const claimCodeBox = page.locator('div:has-text("SS-CLAIM-12345-67890")').first();
    await expect(claimCodeBox).toBeVisible({ timeout: 2000 });

    // Copy button
    await page.locator('button:has-text("Copy")').click();
    await page.waitForTimeout(200);
    const lastCopied = await page.evaluate(() => window.__lastCopiedPath);
    expect(lastCopied).toBe('SS-CLAIM-12345-67890');

    // Learn more opens settings
    await page.locator('button:has-text("Learn more")').click();
    await expect(successModalTitle).toBeHidden({ timeout: 5000 });
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });
});
