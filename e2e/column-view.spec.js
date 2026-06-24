/**
 * column-view.spec.js — migrated from scripts/tests_column_view.js
 *
 * Covers: column navigation, shift-click/cmd-click selection, Select All,
 * file detail sidebar, Quick View triggers, trash workflow, context menus,
 * keyboard delete, right-click selection preservation, language switching,
 * hidden-file styling, context-menu viewport clamping.
 */
import { test, expect } from './fixtures/app.fixture.js';

const cmdModifier = process.platform === 'darwin' ? 'Meta' : 'Control';

test.describe('Column View', () => {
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
      window.__mockInvokes['quicklook_preview'] = (args) => {
        window.__lastQuickLookPath = args.path;
        return Promise.resolve();
      };
      window.__mockInvokes['open_item'] = (args) => {
        window.__lastOpenedPath = args.path;
        return Promise.resolve();
      };
      window.__mockInvokes['get_extension_kind'] = (args) => {
        if (args.ext === 'png') return Promise.resolve('PNG Image');
        if (args.ext === 'pdf') return Promise.resolve('PDF Document');
        if (args.ext === 'mov') return Promise.resolve('QuickTime Movie');
        if (args.ext === 'wav') return Promise.resolve('Waveform Audio');
        return Promise.resolve(`${args.ext.toUpperCase()} File`);
      };
      window.__lastOpenedPath = null;
      window.__lastQuickLookPath = null;
    });

    await page.click('button:has-text("Scan Home Directory")');
    await page.waitForSelector('div[class*="finderColumn"]', { timeout: 10000 });
  });

  test('Pictures folder shows exactly four expected subdirectories', async ({ page }) => {
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);

    const col1Items = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'));
      return items.map(el => {
        const iconText = el.querySelector('div[class*="itemLeft"]')?.textContent.trim();
        return iconText || el.textContent.trim();
      });
    });

    expect(col1Items.length).toBe(4);
    expect(col1Items.includes('Photos Library.photoslibrary')).toBe(true);
    expect(col1Items.includes('Portfolio')).toBe(true);
    expect(col1Items.includes('Screenshots')).toBe(true);
    expect(col1Items.includes('Wallpapers')).toBe(true);
  });

  test('Recursive column click auto-scrolls to the right', async ({ page }) => {
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);

    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"]:has-text("2024")').click();
    await page.waitForTimeout(500);

    const fileItem = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"]').first();
    await fileItem.click();
    await page.waitForTimeout(1000);

    const scrollLeft = await page.evaluate(() => {
      const container = document.querySelector('div[class*="columnViewContainer"]');
      return container ? container.scrollLeft : 0;
    });
    expect(scrollLeft).toBeGreaterThan(0);
  });

  test('Clicking leftmost column whitespace scrolls back to the left', async ({ page }) => {
    // First drill deep to get a positive scrollLeft
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"]:has-text("2024")').click();
    await page.waitForTimeout(500);
    const fileItem = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"]').first();
    await fileItem.click();
    await page.waitForTimeout(1000);

    const scrollLeftBefore = await page.evaluate(() => {
      const container = document.querySelector('div[class*="columnViewContainer"]');
      return container ? container.scrollLeft : 0;
    });

    await page.locator('div[class*="finderColumn"] >> nth=0').click({ position: { x: 5, y: 150 } });
    await page.waitForTimeout(1000);

    const scrollLeftAfter = await page.evaluate(() => {
      const container = document.querySelector('div[class*="columnViewContainer"]');
      return container ? container.scrollLeft : 9999;
    });
    expect(scrollLeftAfter).toBeLessThan(scrollLeftBefore);
  });

  test('Shift-click selects a range of items', async ({ page }) => {
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"]:has-text("2024")').click();
    await page.waitForTimeout(500);

    const firstFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=0');
    await firstFile.click();
    await page.waitForTimeout(200);

    const fourthFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=3');
    await fourthFile.click({ modifiers: ['Shift'] });
    await page.waitForTimeout(500);

    const checkedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(5) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    expect(checkedCount).toBe(4);
  });

  test('Cmd-click adds and removes items from selection', async ({ page }) => {
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"]:has-text("2024")').click();
    await page.waitForTimeout(500);

    const firstFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=0');
    const fourthFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=3');
    const sixthFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=5');
    const thirdFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"] >> nth=2');

    await firstFile.click();
    await page.waitForTimeout(200);
    await fourthFile.click({ modifiers: ['Shift'] });
    await page.waitForTimeout(500);

    // Cmd-click 6th to add
    await sixthFile.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);
    let checkedCount = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(5) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length
    );
    expect(checkedCount).toBe(5);

    // Cmd-click 3rd to remove
    await thirdFile.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);
    checkedCount = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(5) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length
    );
    expect(checkedCount).toBe(4);
  });

  test('Select All via menu selects all items in active column and collapses child column', async ({ page }) => {
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);

    const topYearFolder = page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"] >> nth=0');
    await topYearFolder.click();
    await page.waitForTimeout(500);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-select-all'); });
    await page.waitForTimeout(500);

    const selectedYearsCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(4) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    expect(selectedYearsCount).toBe(3);

    const column4Count = await page.locator('div[class*="finderColumn"]').count();
    expect(column4Count).toBe(4);
  });

  test('File detail sidebar shows name, size, and disk status', async ({ page }) => {
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);

    const topYearFolder = page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"] >> nth=0');
    await topYearFolder.click();
    await page.waitForTimeout(500);

    const firstFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"]').first();
    await firstFile.click();
    await page.waitForTimeout(500);

    const detailName = await page.locator('div[class*="itemDetailName"]').textContent();
    expect(detailName).toContain('IMG_2025_0225.HEIC');

    const detailSize = await page.locator('span[class*="itemDetailSizeVal"]').textContent();
    expect(detailSize.trim().length).toBeGreaterThan(0);

    const diskText = await page.locator('span[class*="diskFreeBytes"]').textContent();
    expect(diskText).toContain('free');
    expect(diskText).toContain('of');
  });

  test('Quick View triggers via Spacebar, context menu, and main menu', async ({ page }) => {
    const picturesItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Pictures")');
    await picturesItem.scrollIntoViewIfNeeded();
    await picturesItem.click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Photos Library.photoslibrary")').click();
    await page.waitForTimeout(500);
    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]:has-text("originals")').click();
    await page.waitForTimeout(500);

    const topYearFolder = page.locator('div[class*="finderColumn"] >> nth=3 >> li[class*="columnItem"] >> nth=0');
    await topYearFolder.click();
    await page.waitForTimeout(500);

    const firstFile = page.locator('div[class*="finderColumn"] >> nth=4 >> li[class*="columnItem"]').first();
    await firstFile.click();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['quicklook_preview'] = (args) => {
        window.__lastQuickLookPath = args.path;
        return Promise.resolve();
      };
      window.__lastQuickLookPath = null;
    });

    // Spacebar
    await page.keyboard.press('Space');
    await page.waitForTimeout(200);
    let lastQLPath = await page.evaluate(() => window.__lastQuickLookPath);
    expect(lastQLPath).toBe('/Users/demo-user/Pictures/Photos Library.photoslibrary/originals/2025/IMG_2025_0225.HEIC');

    // Context menu
    await page.evaluate(() => { window.__lastQuickLookPath = null; });
    await firstFile.click({ button: 'right' });
    await page.waitForTimeout(200);
    await page.locator('div[class*="customContextMenu"]').locator('text="Quick View"').click();
    await page.waitForTimeout(200);
    lastQLPath = await page.evaluate(() => window.__lastQuickLookPath);
    expect(lastQLPath).toBe('/Users/demo-user/Pictures/Photos Library.photoslibrary/originals/2025/IMG_2025_0225.HEIC');

    // Main menu
    await page.evaluate(() => { window.__lastQuickLookPath = null; });
    await page.evaluate(() => { window.__triggerMenuEvent('menu-quick-view'); });
    await page.waitForTimeout(200);
    lastQLPath = await page.evaluate(() => window.__lastQuickLookPath);
    expect(lastQLPath).toBe('/Users/demo-user/Pictures/Photos Library.photoslibrary/originals/2025/IMG_2025_0225.HEIC');
  });

  test('Desktop folder shows Item Details and Storage Breakdown sidebar', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const sidebarTitleText = await page.locator('div[class*="sidebarTitle"]').textContent();
    expect(sidebarTitleText).toBe('Item Details');

    const desktopDetailName = await page.locator('div[class*="itemDetailName"]').textContent();
    expect(desktopDetailName).toBe('Desktop');

    const storageBreakdownTitle = await page.locator('div[class*="chartTitle"]').textContent();
    expect(storageBreakdownTitle).toBe('Storage Breakdown');
  });

  test('Trash workflow: cancel, backdrop dismiss, and confirm deletion work correctly', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const firstZipFile = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text(".zip")').first();
    const firstZipFileName = await firstZipFile.locator('span[class*="itemName"]').textContent();
    await firstZipFile.click();
    await page.waitForTimeout(500);

    await page.click('button[class*="trashBtn"]');
    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });

    // Cancel
    await page.click('button[class*="cancelBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });

    // Backdrop dismiss
    await page.click('button[class*="trashBtn"]');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.locator('div[class*="overlay"]').click({ position: { x: 5, y: 5 } });
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });

    // Confirm deletion
    await page.click('button[class*="trashBtn"]');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });
    await page.waitForTimeout(1000);

    const desktopChildrenText = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    expect(desktopChildrenText.includes(firstZipFileName)).toBe(false);
  });

  test('Multi-select 3 files shows correct sidebar title and trash button count', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const file1 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=2');
    const file2 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=3');
    const file3 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=4');

    await file1.click();
    await page.waitForTimeout(200);
    await file2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await file3.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    const sidebarTitleMulti = await page.locator('div[class*="sidebarTitle"]').textContent();
    expect(sidebarTitleMulti).toBe('Selected Items');

    const trashBtnText = await page.locator('button[class*="trashBtn"]').textContent();
    expect(trashBtnText.toLowerCase()).toContain('move 3 items to trash');
  });

  test('Delete, Backspace, and menu event trigger trash warning when items selected', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const file1 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=2');
    const file2 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=3');
    const file3 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=4');

    await file1.click();
    await page.waitForTimeout(200);
    await file2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await file3.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');

    await page.keyboard.press('Delete');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="cancelBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });

    await page.keyboard.press('Backspace');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="cancelBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });

    await page.evaluate(() => { window.__triggerMenuEvent('menu-move-to-trash'); });
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="cancelBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });
  });

  test('Right-click selected file preserves multi-selection and disables single-file menu items', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const file1 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=2');
    const file2 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=3');
    const file3 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=4');

    await file1.click();
    await page.waitForTimeout(200);
    await file2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await file3.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    await file1.click({ button: 'right' });
    await page.waitForTimeout(500);

    const preserveCheckedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    expect(preserveCheckedCount).toBe(3);

    const isOptionDisabled = async (text) => {
      return page.evaluate((t) => {
        const items = Array.from(document.querySelectorAll('div[class*="customContextMenu"] div[class*="contextMenuItem"]'));
        const target = items.find(el => el.textContent.includes(t));
        if (!target) return false;
        return target.className.includes('disabledMenuItem');
      }, text);
    };

    expect(await isOptionDisabled('Open')).toBe(true);
    expect(await isOptionDisabled('Quick View')).toBe(true);
    expect(await isOptionDisabled('Copy Full Path')).toBe(true);
  });

  test('Top menu actions are no-ops for disabled multi-selection items', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const file1 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=2');
    const file2 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=3');
    const file3 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=4');

    await file1.click();
    await page.waitForTimeout(200);
    await file2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await file3.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    // right-click to open context menu, then close it
    await file1.click({ button: 'right' });
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['quicklook_item'] = (args) => {
        window.__lastRevealPaths = args.paths;
        return Promise.resolve();
      };
      window.__lastRevealPaths = null;
      window.__invokes = [];
    });

    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-open');
      window.__triggerMenuEvent('menu-quick-view');
      window.__triggerMenuEvent('menu-copy-path');
    });
    await page.waitForTimeout(200);

    const menuInvokesCount = await page.evaluate(() => window.__invokes.length);
    expect(menuInvokesCount).toBe(0);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-reveal'); });
    await page.waitForTimeout(200);
    const lastRevealPaths = await page.evaluate(() => window.__lastRevealPaths);
    expect(lastRevealPaths).toBeNull();
  });

  test('Right-clicking non-selected item swaps selection to only that item', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const file1 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=2');
    const file2 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=3');
    const file3 = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"] >> nth=4');

    await file1.click();
    await page.waitForTimeout(200);
    await file2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await file3.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    const oldScreenshotsItem = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Old Screenshots")');
    await oldScreenshotsItem.click({ button: 'right' });
    await page.waitForTimeout(500);

    const isOldScreenshotsSelected = await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'))
        .find(e => e.textContent.includes('Old Screenshots'));
      return el && (el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true');
    });
    expect(isOldScreenshotsSelected).toBe(true);

    const newCheckedCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]'))
        .filter(el => el.classList.contains('selected') || el.getAttribute('aria-selected') === 'true').length;
    });
    expect(newCheckedCount).toBe(1);
  });

  test('Context menu Move to Trash shows correct item name in modal', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const oldScreenshotsItem = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Old Screenshots")');
    await oldScreenshotsItem.click({ button: 'right' });
    await page.waitForTimeout(500);

    const contextTrashOption = page.locator('div[class*="customContextMenu"] >> text="Move to Trash"');
    await contextTrashOption.click();

    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });

    const modalBodyText = await page.locator('div[class*="ConfirmTrashModal"] p, div[class*="body"] p').textContent();
    expect(modalBodyText).toContain('Old Screenshots');

    await page.click('button[class*="cancelBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });
  });

  test('Deleting all items in a subfolder shows Folder Empty and resorts parent', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const oldScreenshotsItem = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text("Old Screenshots")');
    await oldScreenshotsItem.click();
    await page.waitForTimeout(500);

    const col2ItemCount = await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]').count();
    expect(col2ItemCount).toBeGreaterThan(0);

    await page.locator('div[class*="finderColumn"] >> nth=2 >> li[class*="columnItem"]').first().click();
    await page.waitForTimeout(200);
    await page.evaluate(() => { window.__triggerMenuEvent('menu-select-all'); });
    await page.waitForTimeout(500);

    await page.click('button[class*="trashBtn"]');
    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });
    await page.waitForTimeout(1000);

    const desktopChildrenTextSorted = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"] span[class*="itemName"]'))
        .map(el => el.textContent.trim());
    });
    expect(desktopChildrenTextSorted[desktopChildrenTextSorted.length - 1]).toBe('Old Screenshots');

    const emptyText = await page.locator('div[class*="finderColumn"] >> nth=2 >> text="Folder Empty"').textContent();
    expect(emptyText).toBeTruthy();
  });

  test('Language switching updates UI text correctly', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    await page.evaluate(() => { window.__triggerMenuEvent('menu-change-lang', 'zh'); });
    await page.waitForTimeout(500);

    const chineseTitle = await page.locator('div[class*="chartTitle"]').textContent();
    expect(chineseTitle).toBe('存储空间分布');

    await page.evaluate(() => { window.__triggerMenuEvent('menu-change-lang', 'en'); });
    await page.waitForTimeout(500);

    const englishTitle = await page.locator('div[class*="chartTitle"]').textContent();
    expect(englishTitle).toBe('Storage Breakdown');
  });

  test('.DS_Store files have hiddenFile styling class', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    const dsStoreItem = page.locator('div[class*="finderColumn"] >> nth=1 >> li[class*="columnItem"]:has-text(".DS_Store")');
    await dsStoreItem.scrollIntoViewIfNeeded();

    const classList = await dsStoreItem.evaluate(el => Array.from(el.classList));
    expect(classList.some(c => c.includes('hiddenFile'))).toBe(true);
  });

  test('Context menu is clamped inside viewport when opened near bottom-right edge', async ({ page }) => {
    const desktopItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Desktop")');
    await desktopItem.scrollIntoViewIfNeeded();
    await desktopItem.click();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      const el = document.querySelector('div[class*="finderColumn"]:nth-child(2) li[class*="columnItem"]');
      if (el) {
        const event = new MouseEvent('contextmenu', {
          clientX: 980,
          clientY: 680,
          bubbles: true,
          cancelable: true
        });
        el.dispatchEvent(event);
      }
    });
    await page.waitForTimeout(200);

    const contextMenuEl = page.locator('div[class*="customContextMenu"]');
    await expect(contextMenuEl).toBeVisible();

    const menuTop = await contextMenuEl.evaluate(el => window.getComputedStyle(el).top);
    const menuLeft = await contextMenuEl.evaluate(el => window.getComputedStyle(el).left);
    expect(menuTop).toBe('533px');
    expect(menuLeft).toBe('818px');

    await page.click('div[class*="finderColumn"] >> nth=0', { position: { x: 5, y: 150 } });
    await expect(contextMenuEl).toBeHidden({ timeout: 5000 });
  });
});
