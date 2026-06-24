/**
 * sunburst-view.spec.js — migrated from scripts/tests_sunburst_view.js
 *
 * Covers: navigation to sunburst, sector rendering, drill-down via SVG path
 * click, center readout back-navigation, breadcrumb, context menu actions
 * (Open/Reveal/QuickView/CopyPath/MoveToTrash), disabled actions for files,
 * Pro paywall gating.
 *
 * NOTE: SVG path elements cannot be reliably clicked by Playwright's standard
 * locator.click() due to hit-testing on irregular shapes. This spec uses a
 * coordinate-resolving helper (clickSvgPath) that mimics the original
 * clickPath() from the source script.
 */
import { test, expect } from './fixtures/app.fixture.js';

// Helper: resolve screen coordinates for an SVG path and mouse-click it.
async function clickSvgPath(page, selector, options = {}) {
  const coords = await page.evaluate((sel) => {
    const path = document.querySelector(sel);
    if (!path) return null;
    const bbox = path.getBBox();
    const svg = path.ownerSVGElement;
    const matrix = path.getScreenCTM();

    const steps = 15;
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= steps; j++) {
        const x = bbox.x + (bbox.width * i) / steps;
        const y = bbox.y + (bbox.height * j) / steps;
        const pt = svg.createSVGPoint();
        pt.x = x; pt.y = y;
        if (path.isPointInFill(pt)) {
          const screenPt = pt.matrixTransform(matrix);
          const el = document.elementFromPoint(screenPt.x, screenPt.y);
          if (el === path) return { x: screenPt.x, y: screenPt.y };
        }
      }
    }
    // Fallback to centre
    const pt = svg.createSVGPoint();
    pt.x = bbox.x + bbox.width / 2;
    pt.y = bbox.y + bbox.height / 2;
    const screenPt = pt.matrixTransform(matrix);
    return { x: screenPt.x, y: screenPt.y };
  }, selector);

  if (!coords) throw new Error(`Could not resolve coordinates for SVG path: ${selector}`);
  await page.mouse.click(coords.x, coords.y, options);
}

test.describe('Sunburst View', () => {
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

    const sunburstToggleBtn = page.locator('button[title*="Sunburst"], button[aria-pressed]:has([class*="PieChart"]), button:has-text("Sunburst")');
    await sunburstToggleBtn.click();
    await page.waitForTimeout(500);
    await page.locator('svg[class*="sunburstSvg"]').waitFor({ state: 'visible', timeout: 5000 });
    return sunburstToggleBtn;
  }

  // -----------------------------------------------------------------------
  // Scenario 1: Navigation and sector rendering
  // -----------------------------------------------------------------------
  test('Sunburst view renders sector paths after switching from column view', async ({ page }) => {
    await setupAndScan(page);
    const sectorsCount = await page.locator('path[class*="sector"]').count();
    expect(sectorsCount).toBeGreaterThan(0);
  });

  // -----------------------------------------------------------------------
  // Scenario 2: Drill-down and center readout back-navigation
  // -----------------------------------------------------------------------
  test('Clicking directory sector drills down; center readout click navigates back', async ({ page }) => {
    await setupAndScan(page);

    await page.locator('path[data-path$="Downloads"]').waitFor({ state: 'attached', timeout: 5000 });
    await clickSvgPath(page, 'path[data-path$="Downloads"]');
    await page.waitForTimeout(500);

    const breadcrumbBar = page.locator('div[class*="breadcrumbBar"]');
    expect(await breadcrumbBar.textContent()).toContain('Downloads');

    // Click file sector
    await page.locator('path[data-path$="Docker-Desktop-4.28.0.dmg"]').waitFor({ state: 'attached', timeout: 5000 });
    await clickSvgPath(page, 'path[data-path$="Docker-Desktop-4.28.0.dmg"]');
    await page.waitForTimeout(500);

    const itemDetailNameText = await page.locator('div[class*="itemDetailName"]').textContent();
    expect(itemDetailNameText.trim()).toBe('Docker-Desktop-4.28.0.dmg');

    // Navigate back via center readout
    await page.locator('div[class*="centerReadout"]').click();
    await page.waitForTimeout(500);
    expect(await breadcrumbBar.textContent()).not.toContain('Downloads');
  });

  // -----------------------------------------------------------------------
  // Scenario 3: Context menu actions on directory sector
  // -----------------------------------------------------------------------
  test('Context menu on directory sector: all options enabled and functional', async ({ page }) => {
    await setupAndScan(page);

    await page.locator('path[data-path$="Downloads"]').waitFor({ state: 'attached', timeout: 5000 });
    const breadcrumbBar = page.locator('div[class*="breadcrumbBar"]');
    const contextMenu = page.locator('div[class*="customContextMenu"]');

    const openOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Open")');
    const revealOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Reveal in Finder")');
    const quickViewOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Quick View")');
    const copyPathOption = contextMenu.locator('div[class*="contextMenuItem"]:has-text("Copy Full Path")');
    const deleteOption = contextMenu.locator('div[class*="contextMenuItem"][class*="deleteOption"]');
    const centerReadout = page.locator('div[class*="centerReadout"]');

    // Verify all enabled for directory
    await clickSvgPath(page, 'path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);
    await expect(contextMenu).toBeVisible({ timeout: 3000 });

    expect((await openOption.getAttribute('class')).includes('disabled')).toBe(false);
    expect((await revealOption.getAttribute('class')).includes('disabled')).toBe(false);
    expect((await quickViewOption.getAttribute('class')).includes('disabled')).toBe(false);
    expect((await copyPathOption.getAttribute('class')).includes('disabled')).toBe(false);
    expect((await deleteOption.getAttribute('class')).includes('disabled')).toBe(false);

    // Open — drills down
    await openOption.click();
    await page.waitForTimeout(500);
    expect(await breadcrumbBar.textContent()).toContain('Downloads');

    // Navigate back
    await centerReadout.click();
    await page.waitForTimeout(500);

    // Reveal in Finder
    await clickSvgPath(page, 'path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);
    await revealOption.click();
    await page.waitForTimeout(200);
    const lastRevealed = await page.evaluate(() => window.__lastRevealedItem);
    expect(lastRevealed && lastRevealed.endsWith('Downloads')).toBe(true);

    // Quick View
    await clickSvgPath(page, 'path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);
    await quickViewOption.click();
    await page.waitForTimeout(200);
    const lastQuickView = await page.evaluate(() => window.__lastQuickLookItem);
    expect(lastQuickView && lastQuickView.endsWith('Downloads')).toBe(true);

    // Copy Full Path
    await clickSvgPath(page, 'path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);
    await copyPathOption.click();
    await page.waitForTimeout(200);
    const lastCopied = await page.evaluate(() => window.__lastCopiedPath);
    expect(lastCopied && lastCopied.endsWith('Downloads')).toBe(true);

    // Move to Trash
    await clickSvgPath(page, 'path[data-path$="Downloads"]', { button: 'right' });
    await page.waitForTimeout(200);
    await deleteOption.click();
    await page.waitForTimeout(500);
    const trashModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(trashModalTitle).toBeVisible({ timeout: 5000 });
    await page.locator('button[class*="cancelBtn"]').click();
    await expect(trashModalTitle).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 4: Context menu disabled for file sectors
  // -----------------------------------------------------------------------
  test('Context menu on file sector: nav actions disabled, delete enabled', async ({ page }) => {
    await setupAndScan(page);

    // The file sector is already visible from the root (Downloads is a large dir at root level)
    // Right-click the Docker DMG file sector directly
    await page.locator('path[data-path$="Docker-Desktop-4.28.0.dmg"]').waitFor({ state: 'attached', timeout: 5000 });
    await clickSvgPath(page, 'path[data-path$="Docker-Desktop-4.28.0.dmg"]', { button: 'right' });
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
  test('Sunburst toggle shows UpgradeModal in Free mode', async ({ page }) => {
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

    const sunburstToggleBtn = page.locator('button[title*="Sunburst"], button[aria-pressed]:has([class*="PieChart"]), button:has-text("Sunburst")');
    await sunburstToggleBtn.click();
    await page.waitForTimeout(500);

    const upgradeModalTitle = page.locator('h2[class*="title"]:has-text("Upgrade to Pro")');
    await expect(upgradeModalTitle).toBeVisible({ timeout: 5000 });

    await page.locator('div[role="dialog"] button:has-text("Cancel")').click();
    await expect(upgradeModalTitle).toBeHidden({ timeout: 5000 });
  });
});
