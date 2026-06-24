/**
 * treemap-view.spec.js — migrated from scripts/tests_treemap_view.js
 *
 * Covers: navigation to treemap, tile rendering, drill-down, breadcrumb,
 * context menu actions (Open/Reveal/QuickView/CopyPath/MoveToTrash),
 * disabled context menu items for files, Pro paywall gating,
 * Rescan and New Scan buttons.
 */
import { test, expect } from './fixtures/app.fixture.js';

test.describe('Treemap View', () => {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
      window.__mockInvokes['open_item'] = (args) => { window.__lastOpenedItem = args.path; return Promise.resolve(); };
      window.__mockInvokes['quicklook_item'] = (args) => {
        window.__lastRevealedItem = args.paths ? args.paths[0] : args.path;
        return Promise.resolve();
      };
      window.__mockInvokes['quicklook_preview'] = (args) => { window.__lastQuickLookItem = args.path; return Promise.resolve(); };
      window.__mockInvokes['get_license_status'] = () => {
        const isProVal = localStorage.getItem('spectra-space-pro') === 'true';
        if (isProVal) {
          return Promise.resolve({ key: 'SPECT-RAVAL-IDKEY-12345-67890', status: 'active', validated_at: Math.floor(Date.now() / 1000) });
        }
        return Promise.resolve(null);
      };
      window.__lastOpenedItem = null;
      window.__lastRevealedItem = null;
      window.__lastQuickLookItem = null;
      window.__lastCopiedPath = null;
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => { window.__lastCopiedPath = text; } },
        configurable: true
      });
    });
  });

  async function setupAndScan(page) {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.setItem('spectra-space-view-mode', 'column');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.click('button:has-text("Scan Home Directory")');
    await page.locator('div[class*="resultsWorkspace"]').waitFor({ state: 'visible', timeout: 5000 });

    const treemapToggleBtn = page.locator('button[title*="Treemap"], button[aria-pressed]:has([class*="LayoutGrid"]), button:has-text("Treemap")');
    await treemapToggleBtn.click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="treemapContainer"]').waitFor({ state: 'visible', timeout: 5000 });
    return treemapToggleBtn;
  }

  // -----------------------------------------------------------------------
  // Scenario 1: Navigation and tile rendering
  // -----------------------------------------------------------------------
  test('Treemap view renders tiles after switching from column view', async ({ page }) => {
    await setupAndScan(page);
    const tilesCount = await page.locator('div[class*="treemapRect"]').count();
    expect(tilesCount).toBeGreaterThan(0);
  });

  // -----------------------------------------------------------------------
  // Scenario 2: Drill-down and breadcrumb navigation
  // -----------------------------------------------------------------------
  test('Clicking directory tile drills down; breadcrumb click navigates back', async ({ page }) => {
    await setupAndScan(page);

    const dirTile = page.locator('div[class*="treemapRect"]').filter({ hasText: 'Downloads' });
    await expect(dirTile).toBeVisible({ timeout: 5000 });

    await dirTile.click();
    await page.waitForTimeout(500);

    const breadcrumbBar = page.locator('div[class*="breadcrumbBar"]');
    expect(await breadcrumbBar.textContent()).toContain('Downloads');

    // Click into a file tile
    const fileTile = page.locator('div[class*="treemapRect"]').filter({ hasText: 'Docker-Desktop-4.28.0.dmg' });
    await expect(fileTile).toBeVisible({ timeout: 5000 });
    await fileTile.click();
    await page.waitForTimeout(500);

    const itemDetailNameText = await page.locator('div[class*="itemDetailName"]').textContent();
    expect(itemDetailNameText.trim()).toContain('Docker-Desktop-4.28.0.dmg');

    // Navigate back via parent breadcrumb
    await page.locator('button[class*="breadcrumbItem"]').nth(0).click();
    await page.waitForTimeout(500);
    expect(await breadcrumbBar.textContent()).not.toContain('Downloads');
  });

  // -----------------------------------------------------------------------
  // Scenario 3: Context menu actions on directory tile
  // -----------------------------------------------------------------------
  test('Context menu on directory tile: all options enabled and functional', async ({ page }) => {
    await setupAndScan(page);

    const dirTile = page.locator('div[class*="treemapRect"]').filter({ hasText: 'Downloads' });
    await expect(dirTile).toBeVisible({ timeout: 5000 });
    const breadcrumbBar = page.locator('div[class*="breadcrumbBar"]');
    const contextMenu = page.locator('div[class*="customContextMenu"]');

    const openOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Open")');
    const revealOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Reveal in Finder")');
    const quickViewOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Quick View")');
    const copyPathOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Copy Full Path")');
    const deleteOption = contextMenu.locator('div[class*="contextMenuItem"][class*="deleteOption"]');

    // Right-click to verify all enabled
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await expect(contextMenu).toBeVisible({ timeout: 3000 });

    const openClass = await openOption.getAttribute('class');
    const revealClass = await revealOption.getAttribute('class');
    const quickViewClass = await quickViewOption.getAttribute('class');
    const copyPathClass = await copyPathOption.getAttribute('class');
    const deleteClass = await deleteOption.getAttribute('class');
    expect(openClass.includes('disabled')).toBe(false);
    expect(revealClass.includes('disabled')).toBe(false);
    expect(quickViewClass.includes('disabled')).toBe(false);
    expect(copyPathClass.includes('disabled')).toBe(false);
    expect(deleteClass.includes('disabled')).toBe(false);

    // Open — drills down
    await openOption.click();
    await page.waitForTimeout(500);
    expect(await breadcrumbBar.textContent()).toContain('Downloads');

    // Navigate back
    await page.locator('button[class*="breadcrumbItem"]').nth(0).click();
    await page.waitForTimeout(500);

    // Reveal in Finder
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await revealOption.click();
    await page.waitForTimeout(200);
    const lastRevealed = await page.evaluate(() => window.__lastRevealedItem);
    expect(lastRevealed && lastRevealed.endsWith('Downloads')).toBe(true);

    // Quick View
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await quickViewOption.click();
    await page.waitForTimeout(200);
    const lastQuickView = await page.evaluate(() => window.__lastQuickLookItem);
    expect(lastQuickView && lastQuickView.endsWith('Downloads')).toBe(true);

    // Copy Full Path
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await copyPathOption.click();
    await page.waitForTimeout(200);
    const lastCopied = await page.evaluate(() => window.__lastCopiedPath);
    expect(lastCopied && lastCopied.endsWith('Downloads')).toBe(true);

    // Move to Trash — confirmation modal
    await dirTile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await deleteOption.click();
    await page.waitForTimeout(500);
    const trashModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(trashModalTitle).toBeVisible({ timeout: 5000 });
    await page.locator('button[class*="cancelBtn"]').click();
    await expect(trashModalTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 4: Context menu disabled for file tiles
  // -----------------------------------------------------------------------
  test('Context menu on file tile: nav actions disabled, delete enabled', async ({ page }) => {
    await setupAndScan(page);

    const dirTile = page.locator('div[class*="treemapRect"]').filter({ hasText: 'Downloads' });
    await dirTile.click();
    await page.waitForTimeout(500);

    const fileTile = page.locator('div[class*="treemapRect"]').filter({ hasText: 'Docker-Desktop-4.28.0.dmg' });
    await expect(fileTile).toBeVisible({ timeout: 5000 });

    await fileTile.click({ button: 'right' });
    await page.waitForTimeout(200);

    const contextMenu = page.locator('div[class*="customContextMenu"]');
    await expect(contextMenu).toBeVisible({ timeout: 3000 });

    const openClass = await contextMenu.locator('div[class*="contextMenuItem"]:has-text("Open")').getAttribute('class');
    const revealClass = await contextMenu.locator('div[class*="contextMenuItem"]:has-text("Reveal in Finder")').getAttribute('class');
    const quickViewClass = await contextMenu.locator('div[class*="contextMenuItem"]:has-text("Quick View")').getAttribute('class');
    const copyClass = await contextMenu.locator('div[class*="contextMenuItem"]:has-text("Copy Full Path")').getAttribute('class');
    const deleteClass = await contextMenu.locator('div[class*="contextMenuItem"][class*="deleteOption"]').getAttribute('class');

    expect(openClass.includes('disabled')).toBe(true);
    expect(revealClass.includes('disabled')).toBe(true);
    expect(quickViewClass.includes('disabled')).toBe(true);
    expect(copyClass.includes('disabled')).toBe(true);
    expect(deleteClass.includes('disabled')).toBe(false);

    await page.click('div[class*="resultsWorkspace"]', { position: { x: 5, y: 5 } });
    await expect(contextMenu).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 5: Pro paywall gating
  // -----------------------------------------------------------------------
  test('Treemap toggle shows UpgradeModal in Free mode', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'false');
      localStorage.setItem('spectra-space-view-mode', 'column');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.click('button:has-text("Scan Home Directory")');
    await page.locator('div[class*="resultsWorkspace"]').waitFor({ state: 'visible', timeout: 5000 });

    const treemapToggleBtn = page.locator('button[title*="Treemap"], button[aria-pressed]:has([class*="LayoutGrid"]), button:has-text("Treemap")');
    await treemapToggleBtn.click();
    await page.waitForTimeout(500);

    const upgradeModalTitle = page.locator('h2[class*="title"]:has-text("Upgrade to Pro")');
    await expect(upgradeModalTitle).toBeVisible({ timeout: 5000 });

    await page.locator('div[role="dialog"] button:has-text("Cancel")').click();
    await expect(upgradeModalTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 6: Rescan and New Scan buttons
  // -----------------------------------------------------------------------
  test('Rescan re-triggers scan; New Scan returns to welcome screen', async ({ page }) => {
    const treemapToggleBtn = await setupAndScan(page);

    const rescanBtn = page.locator('button[class*="rescanBtn"]');
    await rescanBtn.click();
    await page.locator('div[class*="resultsWorkspace"]').waitFor({ state: 'visible', timeout: 5000 });

    const newScanBtn = page.locator('button[class*="newScanBtn"]');
    await newScanBtn.click();
    await page.locator('div[class*="welcomeScreen"]').waitFor({ state: 'visible', timeout: 5000 });
  });
});
