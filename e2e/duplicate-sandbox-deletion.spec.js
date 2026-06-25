import { test, expect } from './fixtures/app.fixture.js';

test.describe('Duplicate Finder Sandbox Deletion', () => {
  test.beforeEach(async ({ context, page }) => {
    // Mock tauri invokes before load
    await context.addInitScript(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['select_directory'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(true); // Force sandboxed mode!
      window.__mockInvokes['get_duplicate_files'] = () => Promise.resolve([
        {
          size: 15000000,
          files: [
            { path: '/Users/mock-user/Downloads/deletable_1.txt', name: 'deletable_1.txt', modified: Date.now() / 1000 },
            { path: '/System/Library/Fonts/undeletable_1.ttf', name: 'undeletable_1.ttf', modified: Date.now() / 1000 },
            { path: '/Users/mock-user/Downloads/deletable_2.txt', name: 'deletable_2.txt', modified: Date.now() / 1000 }
          ]
        },
        {
          size: 20000000,
          files: [
            { path: '/System/Library/Fonts/undeletable_2.ttf', name: 'undeletable_2.ttf', modified: Date.now() / 1000 },
            { path: '/Users/mock-user/Library/CloudStorage/GoogleDrive-mock-user@gmail.com/My Drive/cloud_file.txt', name: 'cloud_file.txt', modified: Date.now() / 1000 }
          ]
        }
      ]);
    });

    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
      // Set slider min size index to 1 (1MB) to ensure our groups are visible
      localStorage.setItem('spectra-space-dup-min-size-idx', '1');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    await page.click('button:has-text("Duplicate Finder")');
    await page.waitForSelector('div[class*="workspace"]', { timeout: 10000 });
  });

  test('Undeletable duplicates are not ticked by default and cannot be checked manually', async ({ page }) => {
    // Mixed Group (Group 1: 15MB)
    const mixedGroup = page.locator('div[class*="groupCard"]:has-text("deletable_1.txt")');
    await expect(mixedGroup).toBeVisible();

    const rowDeletable1 = mixedGroup.locator('div[class*="fileRow"]:has-text("deletable_1.txt")');
    const rowUndeletable1 = mixedGroup.locator('div[class*="fileRow"]:has-text("undeletable_1.ttf")');
    const rowDeletable2 = mixedGroup.locator('div[class*="fileRow"]:has-text("deletable_2.txt")');

    // 1. By default, only deletable duplicates (index >= 1) should be ticked.
    // deletable_1.txt (index 0) should be original/unchecked.
    // undeletable_1.ttf (index 1) should NOT be ticked (since it is undeletable).
    // deletable_2.txt (index 2) should be ticked (since it is deletable and index >= 1).
    const checkboxDeletable1 = rowDeletable1.locator('div[class*="fileCheckbox"]');
    const checkboxUndeletable1 = rowUndeletable1.locator('div[class*="fileCheckbox"]');
    const checkboxDeletable2 = rowDeletable2.locator('div[class*="fileCheckbox"]');

    await expect(checkboxDeletable1.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();
    await expect(checkboxUndeletable1.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();
    await expect(checkboxDeletable2.locator('svg[class*="checkboxIconChecked"]')).toBeVisible();

    // 2. Clicking the undeletable row must not check it
    await rowUndeletable1.click();
    await page.waitForTimeout(200);
    await expect(checkboxUndeletable1.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();
  });

  test('Group checkbox controls only enabled/deletable rows', async ({ page }) => {
    const mixedGroup = page.locator('div[class*="groupCard"]:has-text("deletable_1.txt")');
    const rowDeletable1 = mixedGroup.locator('div[class*="fileRow"]:has-text("deletable_1.txt")');
    const rowUndeletable1 = mixedGroup.locator('div[class*="fileRow"]:has-text("undeletable_1.ttf")');
    const rowDeletable2 = mixedGroup.locator('div[class*="fileRow"]:has-text("deletable_2.txt")');

    const checkboxDeletable1 = rowDeletable1.locator('div[class*="fileCheckbox"]');
    const checkboxUndeletable1 = rowUndeletable1.locator('div[class*="fileCheckbox"]');
    const checkboxDeletable2 = rowDeletable2.locator('div[class*="fileCheckbox"]');

    const groupHeader = mixedGroup.locator('div[class*="groupHeader"]').first();

    // Initial state: deletable_1 unchecked, undeletable_1 unchecked, deletable_2 checked
    // Clicking the group header should select all enabled (deletable) files because they are not all checked.
    await groupHeader.click();
    await page.waitForTimeout(200);

    // Both deletable rows should be checked, undeletable remains unchecked
    await expect(checkboxDeletable1.locator('svg[class*="checkboxIconChecked"]')).toBeVisible();
    await expect(checkboxDeletable2.locator('svg[class*="checkboxIconChecked"]')).toBeVisible();
    await expect(checkboxUndeletable1.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();

    // Clicking group header again should uncheck all deletable files
    await groupHeader.click();
    await page.waitForTimeout(200);

    await expect(checkboxDeletable1.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();
    await expect(checkboxDeletable2.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();
    await expect(checkboxUndeletable1.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();
  });

  test('Fully undeletable group checkbox is unchecked and disabled', async ({ page }) => {
    // Group 2 (20MB) has all files undeletable
    const undeletableGroup = page.locator('div[class*="groupCard"]:has-text("undeletable_2.ttf")');
    await expect(undeletableGroup).toBeVisible();

    const groupHeaderCheckbox = undeletableGroup.locator('div[class*="groupHeaderCheckbox"]');

    // Should have disabled class and be unchecked
    await expect(groupHeaderCheckbox).toHaveClass(/disabledCheckbox/);
    await expect(groupHeaderCheckbox.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();

    // Clicking it does nothing
    await undeletableGroup.locator('div[class*="groupHeader"]').first().click();
    await page.waitForTimeout(200);

    await expect(groupHeaderCheckbox.locator('svg[class*="checkboxIconChecked"]')).toBeHidden();
  });
});
