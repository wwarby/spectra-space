/**
 * settings.spec.js — migrated from scripts/tests_settings.js
 *
 * Covers: sandboxed/unsandboxed Settings modal, App Store buy/restore,
 * claim direct download, license key entry/activation/deactivation,
 * Updates tab toggles, check-for-updates states, modal dismissal,
 * claim-loading disabled state, Lifetime Pro message.
 */
import { test, expect } from './fixtures/app.fixture.js';

test.describe('Settings Modal', () => {
  // The settings tests use their own elaborate addInitScript — we use context
  // fixture from app.fixture.js (which already sets up __TAURI_INTERNALS__),
  // then add the settings-specific mocks via context.addInitScript per group.

  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
      window.__mockEventListeners = {};

      window.__mockInvokes['check_app_sandboxed'] = () => {
        const isSandboxed = localStorage.getItem('spectra-space-mock-sandboxed') === 'true';
        return Promise.resolve(isSandboxed);
      };
      window.__mockInvokes['get_appstore_purchase'] = () => {
        const isAppStorePro = localStorage.getItem('spectra-space-mock-appstore-pro') === 'true';
        return Promise.resolve(isAppStorePro ? 'APPSTORE-TXN-00001' : null);
      };
      window.__mockInvokes['update_pro_status'] = () => Promise.resolve();
      window.__mockInvokes['fetch_pro_price'] = () => {
        window.__fetchProPriceCalled = true;
        return Promise.resolve();
      };
      window.__mockInvokes['purchase_pro_appstore'] = () => {
        window.__purchaseProCalled = true;
        return Promise.resolve();
      };
      window.__mockInvokes['restore_purchases_appstore'] = () => {
        window.__restorePurchasesCalled = true;
        return Promise.resolve();
      };
      window.__mockInvokes['get_license_status'] = () => {
        const mockStatusStr = localStorage.getItem('spectra-space-mock-license-status');
        if (mockStatusStr) return Promise.resolve(JSON.parse(mockStatusStr));
        return Promise.resolve(window.__mockLicenseStatus || null);
      };
      window.__mockInvokes['enter_license_key'] = (args) => {
        window.__enterLicenseKeyArgs = args;
        if (args.key === 'SPECT-RAVAL-IDKEY-12345-67890') {
          const statusState = { status: 'active', key: args.key, validated_at: Math.floor(Date.now() / 1000) };
          window.__mockLicenseStatus = statusState;
          return Promise.resolve(statusState);
        } else {
          return Promise.resolve({ status: 'disabled', key: args.key });
        }
      };
      window.__mockInvokes['remove_license_key'] = () => {
        window.__removeLicenseKeyCalled = true;
        window.__mockLicenseStatus = null;
        return Promise.resolve();
      };
      window.__mockInvokes['open_url'] = (args) => {
        window.__lastOpenedUrl = args.url;
        return Promise.resolve();
      };
      window.__mockInvokes['plugin:app|version'] = () => Promise.resolve('0.1.45');
      window.__mockInvokes['get_claim_code'] = (args) => {
        window.__getClaimCodeArgs = args;
        if (localStorage.getItem('spectra-space-mock-claim-loading') === 'true') {
          return new Promise(() => {}); // never resolves
        }
        return Promise.resolve(localStorage.getItem('spectra-space-mock-claim-code') || 'SSMC-MOCKCODE0001-AB12');
      };
      window.__mockInvokes['plugin:updater|check'] = () => {
        const resp = localStorage.getItem('spectra-space-mock-updater-response');
        if (resp === 'error') return Promise.reject(new Error('Mock network error'));
        if (resp === 'available') {
          return Promise.resolve({
            rid: 8888, currentVersion: '0.1.45', version: '0.1.46',
            date: new Date().toISOString(), body: 'Friction-free auto-update test passing'
          });
        }
        return Promise.resolve(null);
      };

      window.__fetchProPriceCalled = false;
      window.__purchaseProCalled = false;
      window.__restorePurchasesCalled = false;
      window.__enterLicenseKeyArgs = null;
      window.__removeLicenseKeyCalled = false;
      window.__lastOpenedUrl = null;
      window.__mockLicenseStatus = null;
    });
  });

  // -----------------------------------------------------------------------
  // Scenario 1: Sandboxed mode — upsell state
  // -----------------------------------------------------------------------
  test('Sandboxed mode: Updates tab hidden, Buy/Restore Pro visible and functional', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    const updatesTabButton = page.locator('button:has-text("Updates")');
    expect(await updatesTabButton.count()).toBe(0);

    const buyButton = page.locator('button:has-text("Buy Pro — $9.99")');
    await expect(buyButton).toBeVisible({ timeout: 5000 });

    // Simulate price-loaded event
    await page.evaluate(() => {
      if (window.__mockEventListeners?.['pro-price-loaded']) {
        window.__mockEventListeners['pro-price-loaded'].forEach(h => h({ payload: '9,99 €' }));
      }
    });
    await page.waitForTimeout(500);

    const buyButtonLocal = page.locator('button:has-text("Buy Pro — 9,99 €")');
    await expect(buyButtonLocal).toBeVisible({ timeout: 5000 });

    await buyButtonLocal.click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__purchaseProCalled)).toBe(true);

    await page.locator('button:has-text("Restore Purchases")').click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__restorePurchasesCalled)).toBe(true);

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 1.5: Sandboxed Pro active — claim direct download
  // -----------------------------------------------------------------------
  test('Sandboxed Pro active: claim direct license button opens correct URL', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-code', 'SSMC-MOCKCODE0001-AB12');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    const proActiveBadge = page.locator('div[class*="proBadgeTitle"]:has-text("Pro — Active")');
    await expect(proActiveBadge).toBeVisible({ timeout: 5000 });

    const claimBtn = page.locator('button:has-text("Claim Free Direct License")');
    await expect(claimBtn).toBeVisible({ timeout: 5000 });

    await claimBtn.click();
    await page.waitForTimeout(200);
    const lastOpenedUrl = await page.evaluate(() => window.__lastOpenedUrl);
    expect(lastOpenedUrl).toBe('http://localhost:3000/claim?txn=SSMC-MOCKCODE0001-AB12');

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 2: Unsandboxed mode — license key entry and activation
  // -----------------------------------------------------------------------
  test('Unsandboxed mode: license key validation, activation, and deactivation', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    await expect(page.locator('button:has-text("Updates")')).toBeVisible({ timeout: 5000 });

    const keyInput = page.locator('input[placeholder*="XXXXX-XXXXX"]');
    const activateBtn = page.locator('button:has-text("Activate")');
    await expect(keyInput).toBeVisible({ timeout: 5000 });

    // Disabled when empty
    expect(await activateBtn.isDisabled()).toBe(true);

    // Short key — still disabled
    await keyInput.fill('SPECT-RA');
    await page.waitForTimeout(200);
    expect(await activateBtn.isDisabled()).toBe(true);

    // Invalid 25-char key — enabled but returns error
    await keyInput.fill('SPECT-RAINV-ALIDK-EY123-45678');
    await page.waitForTimeout(200);
    expect(await activateBtn.isDisabled()).toBe(false);

    await activateBtn.click();
    await page.waitForTimeout(500);
    const errorMsg = page.locator('div[role="alert"]:has-text("This license key has been disabled.")');
    await expect(errorMsg).toBeVisible({ timeout: 5000 });

    // Valid key — formatted with dashes
    await keyInput.click();
    await page.keyboard.press('Meta+A');
    await page.keyboard.insertText('SPECTRAVALIDKEY1234567890');
    await page.waitForTimeout(200);
    const inputValue = await keyInput.inputValue();
    expect(inputValue).toBe('SPECT-RAVAL-IDKEY-12345-67890');

    await activateBtn.click();
    await page.waitForTimeout(500);

    const activeLabel = page.locator('div[class*="proBadgeTitle"]:has-text("Pro — Active")');
    await expect(activeLabel).toBeVisible({ timeout: 5000 });

    // Deactivate
    await page.click('button:has-text("Deactivate")');
    await page.waitForTimeout(500);
    await expect(keyInput).toBeVisible({ timeout: 5000 });
    expect(await page.evaluate(() => window.__removeLicenseKeyCalled)).toBe(true);

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 3: Updates tab toggles and check-for-updates states
  // -----------------------------------------------------------------------
  test('Updates tab: auto-update/beta toggles persist to localStorage and check states work', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    const versionLabel = page.locator('span[class*="versionLabel"]:has-text("Current Version")');
    await expect(versionLabel).toBeVisible({ timeout: 5000 });

    const autoUpdateToggle = page.locator('button[role="switch"][aria-label="Automatic updates"]');
    await expect(autoUpdateToggle).toBeVisible({ timeout: 5000 });
    expect(await autoUpdateToggle.getAttribute('aria-checked')).toBe('true');

    await autoUpdateToggle.click();
    await page.waitForTimeout(200);
    expect(await autoUpdateToggle.getAttribute('aria-checked')).toBe('false');
    expect(await page.evaluate(() => localStorage.getItem('settings.autoUpdate'))).toBe('false');

    await autoUpdateToggle.click();
    await page.waitForTimeout(200);
    expect(await autoUpdateToggle.getAttribute('aria-checked')).toBe('true');
    expect(await page.evaluate(() => localStorage.getItem('settings.autoUpdate'))).toBe('true');

    const betaToggle = page.locator('button[role="switch"][aria-label="Include beta releases"]');
    await expect(betaToggle).toBeVisible({ timeout: 5000 });
    expect(await betaToggle.getAttribute('aria-checked')).toBe('false');

    await betaToggle.click();
    await page.waitForTimeout(200);
    expect(await betaToggle.getAttribute('aria-checked')).toBe('true');
    expect(await page.evaluate(() => localStorage.getItem('settings.includeBeta'))).toBe('true');

    await betaToggle.click();
    await page.waitForTimeout(200);
    expect(await betaToggle.getAttribute('aria-checked')).toBe('false');
    expect(await page.evaluate(() => localStorage.getItem('settings.includeBeta'))).toBe('false');

    // Up-to-date
    await page.evaluate(() => { localStorage.setItem('spectra-space-mock-updater-response', 'up-to-date'); });
    await page.locator('button:has-text("Check for Updates")').click();
    await expect(page.locator('p[class*="successNote"]:has-text("You\'re up to date!")')).toBeVisible({ timeout: 5000 });

    // Error
    await page.evaluate(() => { localStorage.setItem('spectra-space-mock-updater-response', 'error'); });
    await page.locator('button:has-text("Check for Updates")').click();
    await expect(page.locator('div[role="alert"]:has-text("Failed to check for updates. Please try again later.")')).toBeVisible({ timeout: 5000 });

    // View Release Notes
    await page.evaluate(() => { window.__lastOpenedUrl = null; });
    await page.locator('button:has-text("View Release Notes")').click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__lastOpenedUrl)).toBe('http://localhost:3000/changelog');

    // Update available — opens Software Update modal and closes Settings
    await page.evaluate(() => { localStorage.setItem('spectra-space-mock-updater-response', 'available'); });
    await page.locator('button:has-text("Check for Updates")').click();
    const updateModalTitle = page.locator('h2[class*="title"]:has-text("Software Update")');
    await expect(updateModalTitle).toBeVisible({ timeout: 5000 });
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });

    await page.locator('button[class*="closeBtn"]').click();
    await expect(updateModalTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 4: Modal dismissal (Escape, backdrop)
  // -----------------------------------------------------------------------
  test('Settings modal dismisses via Escape key and backdrop click', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await page.locator('div[class*="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 5: Settings modal on top of scan results page
  // -----------------------------------------------------------------------
  test('Settings modal opens and dismisses correctly over scan results', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.click('button:has-text("Scan Home Directory")');
    await page.waitForSelector('div[class*="finderColumn"]', { timeout: 10000 });

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
    expect(await page.locator('div[class*="finderColumn"]').first().isVisible()).toBe(true);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await page.locator('div[class*="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 6: Claim button disabled during loading, enabled after
  // -----------------------------------------------------------------------
  test('Claim Direct License button is disabled while loading and enabled after', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-loading', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    const claimBtn = page.locator('button[class*="secondaryBtn"]');
    await expect(claimBtn).toBeVisible({ timeout: 5000 });
    expect(await claimBtn.isDisabled()).toBe(true);

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });

    // Loaded state
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-claim-loading', 'false');
      localStorage.setItem('spectra-space-mock-claim-code', 'SSMC-MOCKCODE0001-AB12');
    });
    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });

    const claimBtnLoaded = page.locator('button[class*="secondaryBtn"]');
    await expect(claimBtnLoaded).toBeVisible({ timeout: 5000 });
    expect(await claimBtnLoaded.isDisabled()).toBe(false);

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 7: Lifetime Pro Unlocked message visible in both modes
  // -----------------------------------------------------------------------
  test('Lifetime Pro Unlocked message visible in MAS and Direct editions', async ({ page }) => {
    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');

    // Part A: Mac App Store
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'true');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-appstore-pro', 'true');
      localStorage.setItem('spectra-space-mock-claim-loading', 'false');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await expect(page.locator('h3:has-text("Lifetime Pro Unlocked")')).toBeVisible({ timeout: 5000 });

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });

    // Part B: Direct mode
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-mock-sandboxed', 'false');
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-mock-license-status', JSON.stringify({
        status: 'active', key: 'SPECT-RAVAL-IDKEY-12345-67890', validated_at: Math.floor(Date.now() / 1000)
      }));
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-settings'); });
    await expect(settingsTitle).toBeVisible({ timeout: 5000 });
    await expect(page.locator('h3:has-text("Lifetime Pro Unlocked")')).toBeVisible({ timeout: 5000 });

    await page.locator('button[class*="closeX"]').click();
    await expect(settingsTitle).toBeHidden({ timeout: 5000 });
  });
});
