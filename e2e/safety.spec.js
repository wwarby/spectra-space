/**
 * Covers what stands between a person and deleting the wrong thing, plus errors and languages,
 * using a fake backend rather than the demo data.
 */
import { test, expect } from './fixtures/app.fixture.js';
import fs from 'fs';

const home = '/Users/mock-user';

test.describe('Deletion safety', () => {
  test.beforeEach(async ({ context, page }) => {
    await context.addInitScript((home) => {
      const node = (path, is_dir = false) => ({
        name: path.split('/').pop(), path, is_dir, size: 1000, file_type: is_dir ? 'Folder' : 'Other',
        children: is_dir ? [] : null, created: null, modified: null, type_sizes: is_dir ? { Other: 1000 } : null,
        dir_count: 0, file_count: 1
      });
      window.__tree = (path, children) => ({ ...node(path, true), size: 1000 * children.length, children: children.map(([p, d]) => node(p, d)) });
      window.__trashed = [];
      window.__mockInvokes.trash_items = async ({ paths }) => { window.__trashed.push(...paths); };
      window.__mockInvokes.start_scan = async ({ path }) => ({
        blocked_time_ms: 0,
        tree: path === '/'
          ? window.__tree('/', [['/System', true], ['/Users', true]])
          : window.__tree(home, [[`${home}/Library`, true], [`${home}/notes.txt`, false]])
      });
      window.__mockInvokes.get_directory_children = async () => [];
      window.__mockInvokes.clear_scan_state = async () => {};
    }, home);
    await page.goto('/');
  });

  async function scan(page, button) {
    await page.click(`button:has-text("${button}")`);
    await page.locator('div[class*="resultsWorkspace"]').waitFor();
  }

  async function trash(page, name) {
    await page.locator('li[role="option"]').filter({ hasText: name }).first().click();
    await page.keyboard.press('Backspace');
  }

  const trashed = (page) => page.evaluate(() => window.__trashed);

  for (const name of ['System', 'Users']) {
    test(`/${name} cannot be deleted`, async ({ page }) => {
      await scan(page, 'Scan Whole Hard Drive');
      await trash(page, name);
      await expect(page.getByText('Deletion Prevented')).toBeVisible();
      await page.getByRole('dialog').getByRole('button').click();
      expect(await trashed(page)).toEqual([]);
    });
  }

  test('An ordinary file needs one confirmation', async ({ page }) => {
    await scan(page, 'Scan Home Directory');
    await trash(page, 'notes.txt');
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
    await expect.poll(() => trashed(page)).toEqual([`${home}/notes.txt`]);
    await expect(page.locator('li[role="option"]').filter({ hasText: 'notes.txt' })).toHaveCount(0);
  });

  test('The user Library needs a second confirmation, which can be refused', async ({ page }) => {
    await scan(page, 'Scan Home Directory');
    await trash(page, 'Library');
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
    const warning = page.getByRole('dialog');
    await expect(warning.getByRole('checkbox')).toBeVisible();
    await warning.getByRole('button').last().click();
    await expect(warning).toHaveCount(0);
    expect(await trashed(page)).toEqual([]);
  });

  test('The second confirmation can be skipped, and Reset Warnings brings it back', async ({ page }) => {
    await scan(page, 'Scan Home Directory');
    await trash(page, 'Library');
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
    await page.getByRole('checkbox').check();
    await page.getByRole('dialog').getByRole('button').first().click();
    await expect.poll(() => trashed(page)).toEqual([`${home}/Library`]);
    expect(await page.evaluate(() => localStorage.getItem('spectraspace_skip_stern_warning'))).toBe('true');
    await page.evaluate(() => window.__triggerMenuEvent('menu-reset-warnings'));
    expect(await page.evaluate(() => localStorage.getItem('spectraspace_skip_stern_warning'))).not.toBe('true');
  });

  test('A failed deletion leaves the file in place', async ({ page }) => {
    await page.evaluate(() => { window.__mockInvokes.trash_items = () => Promise.reject(new Error('no')); });
    let message = '';
    page.on('dialog', (dialog) => { message = dialog.message(); dialog.accept(); });
    await scan(page, 'Scan Home Directory');
    await trash(page, 'notes.txt');
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
    await expect.poll(() => message).not.toBe('');
    await expect(page.locator('li[role="option"]').filter({ hasText: 'notes.txt' })).toHaveCount(1);
  });
});

test.describe('Languages', () => {
  const locales = fs.readdirSync('src/locales').map((f) => f.replace('.json', ''));

  test('Every language loads and shows its own text', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await page.locator('button:has-text("Scan Home Directory")').waitFor();
    for (const code of locales) {
      const text = JSON.parse(fs.readFileSync(`src/locales/${code}.json`, 'utf8'));
      await page.evaluate((c) => window.__triggerMenuEvent('menu-change-lang', c), code);
      await expect(page.getByText(text.scan_home, { exact: true })).toBeVisible();
    }
  });

  test('Arabic runs right to left, and Automatic goes back to the system language', async ({ page }) => {
    const { scan_home, language } = JSON.parse(fs.readFileSync('src/locales/ar.json', 'utf8'));
    await page.goto('/');
    await page.getByLabel('Language').selectOption('ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.getByText(scan_home, { exact: true })).toBeVisible();
    await page.getByLabel(language).selectOption('');
    await expect(page.getByText('Scan Home Directory', { exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });

  test('The language is remembered', async ({ page }) => {
    const { scan_home } = JSON.parse(fs.readFileSync('src/locales/de.json', 'utf8'));
    await page.goto('/');
    await page.locator('button:has-text("Scan Home Directory")').waitFor();
    await page.evaluate(() => window.__triggerMenuEvent('menu-change-lang', 'de'));
    await page.reload();
    await expect(page.getByText(scan_home, { exact: true })).toBeVisible();
  });
});
