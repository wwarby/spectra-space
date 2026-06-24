/**
 * sandbox-deletion.spec.js — migrated from scripts/tests_sandbox_deletion.js
 *
 * Covers sandbox-mode trash-button behaviours: undeletable system files/folders,
 * cloud-synced files, multi-selection gating, keyboard delete fallback,
 * menu move-to-trash fallback.
 */
import { test, expect } from './fixtures/app.fixture.js';

const cmdModifier = process.platform === 'darwin' ? 'Meta' : 'Control';

const mockTree = {
  path: '/Users/mock-user',
  name: 'mock-user',
  is_dir: true,
  size: 5000,
  children: [
    { path: '/Users/mock-user/deletable_file.txt', name: 'deletable_file.txt', is_dir: false, size: 500 },
    { path: '/Users/mock-user/deletable_folder', name: 'deletable_folder', is_dir: true, size: 1000, children: [] },
    { path: '/System/Library/Fonts/SFNS.ttf', name: 'SFNS.ttf', is_dir: false, size: 2000 },
    { path: '/Library/Logs', name: 'Logs', is_dir: true, size: 1500 },
    {
      path: '/Users/mock-user/Library/CloudStorage/GoogleDrive-mock-user@gmail.com/My Drive/cloud_file.txt',
      name: 'cloud_file.txt',
      is_dir: false,
      size: 3000
    }
  ]
};

test.describe('Sandbox Deletion Tooltips', () => {
  test.beforeEach(async ({ context, page, mocks }) => {
    await context.addInitScript((tree) => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(true); // Force sandboxed mode!
      window.__mockInvokes['start_scan'] = () => Promise.resolve({ tree, blocked_time_ms: 0 });
      window.__mockInvokes['select_directory'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['quicklook_item'] = () => Promise.resolve();
      window.__mockInvokes['get_directory_children'] = (args) => {
        const findNode = (node, targetPath) => {
          if (node.path === targetPath) return node;
          if (node.is_dir && node.children) {
            for (const child of node.children) {
              const res = findNode(child, targetPath);
              if (res) return res;
            }
          }
          return null;
        };
        const targetNode = findNode(tree, args.path);
        return Promise.resolve(targetNode ? targetNode.children || [] : []);
      };
      window.__scannedTree = tree;
    }, mockTree);

    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.click('button:has-text("Select a Folder & Scan")');
    await page.waitForSelector('div[class*="finderColumn"]', { timeout: 10000 });
  });

  // Case 1: Normal deletable file
  test('Normal deletable file shows active Move to Trash button without tooltip', async ({ page }) => {
    const deletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("deletable_file.txt")');
    await deletableFileItem.click();
    await page.waitForTimeout(500);

    const trashBtn = page.locator('button[class*="trashBtn"]');
    const trashBtnText = await trashBtn.textContent();
    expect(trashBtnText.includes('Move to Trash') || trashBtnText.includes('Move 1 Item to Trash')).toBe(true);
    expect(await trashBtn.isDisabled()).toBe(false);

    const tooltip = page.locator('div[class*="tooltipBubble"]');
    expect(await tooltip.count()).toBe(0);
  });

  // Case 2: Single undeletable/sandboxed file
  test('Single undeletable file shows "Reveal in Finder to Delete" button and tooltip', async ({ page }) => {
    const undeletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("SFNS.ttf")');
    await undeletableFileItem.click();
    await page.waitForTimeout(500);

    const trashBtn = page.locator('button[class*="trashBtn"]');
    const revealFileBtnText = await trashBtn.textContent();
    expect(revealFileBtnText).toContain('Reveal in Finder to Delete');
    expect(await trashBtn.isDisabled()).toBe(false);

    const tooltip = page.locator('div[class*="tooltipBubble"]');
    const tooltipText = await tooltip.textContent();
    expect(tooltipText).toContain('This file cannot be moved to Trash directly due to macOS sandbox restrictions.');
  });

  // Case 3: Single undeletable/sandboxed folder
  test('Single undeletable folder shows "Reveal in Finder to Delete" button and folder-specific tooltip', async ({ page }) => {
    const undeletableFolderItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Logs")');
    await undeletableFolderItem.click();
    await page.waitForTimeout(500);

    const trashBtn = page.locator('button[class*="trashBtn"]');
    const revealFolderBtnText = await trashBtn.textContent();
    expect(revealFolderBtnText).toContain('Reveal in Finder to Delete');
    expect(await trashBtn.isDisabled()).toBe(false);

    const tooltip = page.locator('div[class*="tooltipBubble"]');
    const tooltipText = await tooltip.textContent();
    expect(tooltipText).toContain('This folder cannot be moved to Trash directly due to macOS sandbox restrictions.');
  });

  // Case 4: Multi-selection containing an undeletable item
  test('Multi-selection with undeletable item disables the trash button', async ({ page }) => {
    const undeletableFolderItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("Logs")');
    await undeletableFolderItem.click();
    await page.waitForTimeout(200);

    const undeletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("SFNS.ttf")');
    await undeletableFileItem.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    const trashBtn = page.locator('button[class*="trashBtn"]');
    expect(await trashBtn.isDisabled()).toBe(true);

    const tooltip = page.locator('div[class*="tooltipBubble"]');
    const multiTooltipText = await tooltip.textContent();
    expect(multiTooltipText).toContain('Some of the selected files cannot be moved to Trash directly due to macOS sandbox restrictions.');
  });

  // Case 5: Multi-selection of only deletable items
  test('Multi-selection of only deletable items shows active button without tooltip', async ({ page }) => {
    const deletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("deletable_file.txt")');
    await deletableFileItem.click();
    await page.waitForTimeout(200);

    const deletableFolderItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("deletable_folder")');
    await deletableFolderItem.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    const trashBtn = page.locator('button[class*="trashBtn"]');
    expect(await trashBtn.isDisabled()).toBe(false);
    const multiDeletableBtnText = await trashBtn.textContent();
    expect(multiDeletableBtnText.includes('Move 2 Items to Trash') || multiDeletableBtnText.includes('Move items to Trash')).toBe(true);

    const tooltip = page.locator('div[class*="tooltipBubble"]');
    expect(await tooltip.count()).toBe(0);
  });

  // Case 6: Single cloud-synced file
  test('Single cloud-synced file shows "Reveal in Finder to Delete" and sandbox tooltip', async ({ page }) => {
    const cloudFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("cloud_file.txt")');
    await cloudFileItem.click();
    await page.waitForTimeout(500);

    const trashBtn = page.locator('button[class*="trashBtn"]');
    const revealCloudBtnText = await trashBtn.textContent();
    expect(revealCloudBtnText).toContain('Reveal in Finder to Delete');
    expect(await trashBtn.isDisabled()).toBe(false);

    const tooltip = page.locator('div[class*="tooltipBubble"]');
    const cloudTooltipText = await tooltip.textContent();
    expect(cloudTooltipText).toContain('This file cannot be moved to Trash directly due to macOS sandbox restrictions.');
  });

  // Case 7: Keyboard Delete/Backspace on sandboxed cloud file triggers Reveal in Finder
  test('Delete and Backspace keys on sandboxed cloud file trigger quicklook_item', async ({ page }) => {
    const cloudFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("cloud_file.txt")');
    await cloudFileItem.click();
    await page.waitForTimeout(500);

    await page.evaluate(() => { window.__invokes = []; });
    await page.keyboard.press('Delete');
    await page.waitForTimeout(200);

    let invokes = await page.evaluate(() => window.__invokes || []);
    expect(invokes.some(inv =>
      inv.cmd === 'quicklook_item' &&
      inv.args.paths &&
      inv.args.paths.includes('/Users/mock-user/Library/CloudStorage/GoogleDrive-mock-user@gmail.com/My Drive/cloud_file.txt')
    )).toBe(true);

    await page.evaluate(() => { window.__invokes = []; });
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(200);

    invokes = await page.evaluate(() => window.__invokes || []);
    expect(invokes.some(inv => inv.cmd === 'quicklook_item')).toBe(true);
  });

  // Case 8: Keyboard Delete on undeletable multi-selection does nothing
  test('Delete key on undeletable multi-selection does nothing', async ({ page }) => {
    const cloudFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("cloud_file.txt")');
    const deletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("deletable_file.txt")');

    await cloudFileItem.click();
    await page.waitForTimeout(200);
    await deletableFileItem.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);

    await page.evaluate(() => { window.__invokes = []; });
    await page.keyboard.press('Delete');
    await page.waitForTimeout(200);

    const invokes = await page.evaluate(() => window.__invokes || []);
    expect(invokes.filter(inv => inv.cmd === 'quicklook_item' || inv.cmd === 'trash_items').length).toBe(0);
  });

  // Case 9: Menu 'menu-move-to-trash' on sandboxed cloud file triggers Reveal in Finder
  test('menu-move-to-trash on sandboxed cloud file triggers quicklook_item fallback', async ({ page }) => {
    const cloudFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("cloud_file.txt")');
    await cloudFileItem.click();
    await page.waitForTimeout(200);

    await page.evaluate(() => { window.__invokes = []; });
    await page.evaluate(() => { window.__triggerMenuEvent('menu-move-to-trash'); });
    await page.waitForTimeout(200);

    const invokes = await page.evaluate(() => window.__invokes || []);
    expect(invokes.some(inv => inv.cmd === 'quicklook_item')).toBe(true);
  });

  // Case 10: Menu 'menu-move-to-trash' on undeletable multi-selection does nothing
  test('menu-move-to-trash on undeletable multi-selection does nothing', async ({ page }) => {
    const cloudFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("cloud_file.txt")');
    const deletableFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("deletable_file.txt")');

    await cloudFileItem.click();
    await page.waitForTimeout(200);
    await deletableFileItem.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);

    await page.evaluate(() => { window.__invokes = []; });
    await page.evaluate(() => { window.__triggerMenuEvent('menu-move-to-trash'); });
    await page.waitForTimeout(200);

    const invokes = await page.evaluate(() => window.__invokes || []);
    expect(invokes.filter(inv => inv.cmd === 'quicklook_item' || inv.cmd === 'trash_items').length).toBe(0);
  });
});
