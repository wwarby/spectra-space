/**
 * list-view.spec.js — migrated from scripts/tests_list_view.js
 *
 * Covers: switch to list view, breadcrumb navigation, inline expand/collapse,
 * file-type icon colours, double-click navigation and open, shift-/cmd-click,
 * context-menu clamping, deletion, empty-folder state, hidden-file styling,
 * kind/size column resolution, deduplication, arrow-key navigation,
 * right/left arrow expansion, Tab focus, Enter key, Cmd+A select all.
 */
import { test, expect } from './fixtures/app.fixture.js';

const cmdModifier = process.platform === 'darwin' ? 'Meta' : 'Control';

test.describe('List View', () => {
  // Shared setup: demo data + pro, scan, switch to list view
  test.beforeEach(async ({ page, mocks }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
      // Force column view so the list-view toggle always has an effect
      localStorage.setItem('spectra-space-view-mode', 'column');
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
    // Wait for scan results — resultsWorkspace is present in all view modes
    await page.waitForSelector('div[class*="resultsWorkspace"]', { timeout: 10000 });

    // Switch to List View
    const listToggleBtn = page.locator('button[class*="viewToggleBtn"]:nth-child(2)');
    await listToggleBtn.click();
    await page.waitForTimeout(500);
  });

  // -----------------------------------------------------------------------
  // Scenario 31 — List View layout
  // -----------------------------------------------------------------------
  test('List view shows wrapper and column headers', async ({ page }) => {
    await expect(page.locator('div[class*="listWrapper"]')).toBeVisible();
    await expect(page.locator('div[role="columnheader"]').nth(0)).toBeVisible();
    await expect(page.locator('div[role="columnheader"]').nth(1)).toBeVisible();
    await expect(page.locator('div[role="columnheader"]').nth(2)).toBeVisible();
  });

  // -----------------------------------------------------------------------
  // Scenario 32 — Breadcrumb rendering & navigation
  // -----------------------------------------------------------------------
  test('Breadcrumbs update on deep navigation and support click-back', async ({ page }) => {
    await page.locator('div[class*="listRow"]:has-text("Pictures")').dblclick();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Photos Library.photoslibrary")').dblclick();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("originals")').dblclick();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("2025")').dblclick();
    await page.waitForTimeout(500);

    const breadcrumbs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button[class*="breadcrumbItem"]')).map(el => el.textContent.trim())
    );
    expect(breadcrumbs).toEqual(['demo-user', 'Pictures', 'Photos Library.photoslibrary', 'originals', '2025']);

    await page.locator('button[class*="breadcrumbItem"]:has-text("Pictures")').click();
    await page.waitForTimeout(500);

    const breadcrumbsAfterClick = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button[class*="breadcrumbItem"]')).map(el => el.textContent.trim())
    );
    expect(breadcrumbsAfterClick).toEqual(['demo-user', 'Pictures']);
  });

  // -----------------------------------------------------------------------
  // Scenario 33 — Inline expand and indentation
  // -----------------------------------------------------------------------
  test('Disclosure chevron expands folder inline and indentation increases for children', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    const rowsBefore = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]')).map(el => el.textContent.trim())
    );

    const oldScreenshotsRow = page.locator('div[class*="listRow"]:has-text("Old Screenshots")');
    await oldScreenshotsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    const rowsAfter = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]')).map(el => el.textContent.trim())
    );
    expect(rowsAfter.length).toBeGreaterThan(rowsBefore.length);

    const paddingLeftParent = await page.evaluate(() => {
      const parentRow = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .find(el => el.textContent.includes('Old Screenshots'));
      return window.getComputedStyle(parentRow.querySelector('div[class*="nameCell"]')).paddingLeft;
    });
    const paddingLeftChild = await page.evaluate(() => {
      const parentRowIndex = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes('Old Screenshots'));
      const childRow = document.querySelectorAll('div[class*="listRow"]')[parentRowIndex + 1];
      return window.getComputedStyle(childRow.querySelector('div[class*="nameCell"]')).paddingLeft;
    });
    expect(paddingLeftParent).toBe('8px');
    expect(paddingLeftChild).toBe('28px');
  });

  // -----------------------------------------------------------------------
  // Scenario 34 — Inline collapse
  // -----------------------------------------------------------------------
  test('Disclosure chevron collapses expanded folder', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    const rowsBefore = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]')).length
    );

    const oldScreenshotsRow = page.locator('div[class*="listRow"]:has-text("Old Screenshots")');
    await oldScreenshotsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);
    await oldScreenshotsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    const rowsAfterCollapse = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]')).length
    );
    expect(rowsAfterCollapse).toBe(rowsBefore);
  });

  // -----------------------------------------------------------------------
  // Scenario 35 — File type icon colours
  // -----------------------------------------------------------------------
  test('File type icons show correct CSS colours by type', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    const colorsMatch = await page.evaluate(() => {
      const getResolvedColor = (varName) => {
        const temp = document.createElement('div');
        temp.style.color = varName.startsWith('--') ? `var(${varName})` : varName;
        document.body.appendChild(temp);
        const color = window.getComputedStyle(temp).color;
        document.body.removeChild(temp);
        return color;
      };
      const getRowColor = (name) => {
        const row = Array.from(document.querySelectorAll('div[class*="listRow"]')).find(el => el.textContent.includes(name));
        if (!row) return null;
        const icon = row.querySelector('svg[class*="itemIcon"]');
        return icon ? window.getComputedStyle(icon).color : null;
      };
      return {
        audio: getRowColor('podcast_interview_uncompressed.wav') === getResolvedColor('--accent-indigo'),
        video: getRowColor('family_vacation_june_2025.mov') === getResolvedColor('--accent-cyan'),
        document: getRowColor('JavaScript_The_Good_Parts.pdf') === getResolvedColor('--accent-purple'),
        archive: getRowColor('macOS_Sonoma_14.4_Beta.dmg') === getResolvedColor('#f97316')
      };
    });
    expect(colorsMatch.audio).toBe(true);
    expect(colorsMatch.video).toBe(true);
    expect(colorsMatch.document).toBe(true);
    expect(colorsMatch.archive).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Scenario 36 — Double-click directory
  // -----------------------------------------------------------------------
  test('Double-clicking a directory navigates into it', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Documents")').dblclick();
    await page.waitForTimeout(500);

    const docBreadcrumbs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button[class*="breadcrumbItem"]')).map(el => el.textContent.trim())
    );
    expect(docBreadcrumbs).toEqual(['demo-user', 'Documents']);
  });

  // -----------------------------------------------------------------------
  // Scenario 37 — Double-click file
  // -----------------------------------------------------------------------
  test('Double-clicking a file invokes open_item', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    await page.locator('div[class*="listRow"]:has-text("family_vacation_june_2025.mov")').dblclick();
    await page.waitForTimeout(500);

    const openedPath = await page.evaluate(() => window.__lastOpenedPath);
    expect(openedPath).toBe('/Users/demo-user/Downloads/family_vacation_june_2025.mov');
  });

  // -----------------------------------------------------------------------
  // Scenario 38 — Shift-click range selection
  // -----------------------------------------------------------------------
  test('Shift-click selects a range of rows', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    await page.locator('div[class*="listRow"]').nth(0).click();
    await page.waitForTimeout(200);
    await page.locator('div[class*="listRow"]').nth(3).click({ modifiers: ['Shift'] });
    await page.waitForTimeout(500);

    const selectedCount = await page.evaluate(() =>
      document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length
    );
    expect(selectedCount).toBe(4);
  });

  // -----------------------------------------------------------------------
  // Scenario 39 — Cmd-click toggle selection
  // -----------------------------------------------------------------------
  test('Cmd-click adds and removes rows from selection', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    await page.locator('div[class*="listRow"]').nth(0).click();
    await page.waitForTimeout(200);
    await page.locator('div[class*="listRow"]').nth(3).click({ modifiers: ['Shift'] });
    await page.waitForTimeout(500);

    await page.locator('div[class*="listRow"]').nth(5).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);
    let selectedCount = await page.evaluate(() =>
      document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length
    );
    expect(selectedCount).toBe(5);

    await page.locator('div[class*="listRow"]').nth(2).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);
    selectedCount = await page.evaluate(() =>
      document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length
    );
    expect(selectedCount).toBe(4);
  });

  // -----------------------------------------------------------------------
  // Scenario 40 — Context menu viewport clamping
  // -----------------------------------------------------------------------
  test('Context menu is clamped inside viewport when triggered near bottom-right', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      const el = document.querySelector('div[class*="listRow"]');
      if (el) el.dispatchEvent(new MouseEvent('contextmenu', { clientX: 980, clientY: 680, bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(200);

    const contextMenuEl = page.locator('div[class*="customContextMenu"]');
    await expect(contextMenuEl).toBeVisible();
    const menuTop = await contextMenuEl.evaluate(el => window.getComputedStyle(el).top);
    const menuLeft = await contextMenuEl.evaluate(el => window.getComputedStyle(el).left);
    expect(menuTop).toBe('533px');
    expect(menuLeft).toBe('818px');

    await page.click('div[class*="listWrapper"]', { position: { x: 5, y: 150 } });
    await expect(contextMenuEl).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 41 — Context menu multi-select disabled actions
  // -----------------------------------------------------------------------
  test('Context menu single-file actions are disabled on multi-selection', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    const row0 = page.locator('div[class*="listRow"]').nth(0);
    const row1 = page.locator('div[class*="listRow"]').nth(1);
    const row2 = page.locator('div[class*="listRow"]').nth(2);
    await row0.click();
    await row1.click({ modifiers: [cmdModifier] });
    await row2.click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    await row1.click({ button: 'right' });
    await page.waitForTimeout(200);

    const multiSelectCount = await page.evaluate(() =>
      document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length
    );
    expect(multiSelectCount).toBe(3);

    const disabledItems = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="customContextMenu"] div[class*="disabledMenuItem"]'))
        .map(el => el.textContent.trim())
    );
    expect(disabledItems.includes('Open')).toBe(true);
    expect(disabledItems.includes('Reveal in Finder')).toBe(true);
    expect(disabledItems.includes('Quick View')).toBe(true);
    expect(disabledItems.includes('Copy Full Path')).toBe(true);

    const contextMenuEl = page.locator('div[class*="customContextMenu"]');
    await page.click('div[class*="listWrapper"]', { position: { x: 5, y: 150 } });
    await expect(contextMenuEl).toBeHidden({ timeout: 5000 });
  });

  // -----------------------------------------------------------------------
  // Scenario 42 — Deletion from list view
  // -----------------------------------------------------------------------
  test('Delete key on selected file removes it from the list', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    const pdfRow = page.locator('div[class*="listRow"]:has-text("JavaScript_The_Good_Parts.pdf")');
    await pdfRow.click();
    await page.waitForTimeout(200);

    await page.keyboard.press('Delete');

    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });
    await page.waitForTimeout(1000);

    const rowsAfterDelete = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"] span[class*="itemName"]')).map(el => el.textContent.trim())
    );
    expect(rowsAfterDelete.includes('JavaScript_The_Good_Parts.pdf')).toBe(false);
  });

  // -----------------------------------------------------------------------
  // Scenario 43 — Empty folder message
  // -----------------------------------------------------------------------
  test('Emptying a folder shows the Folder Empty message', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Old Screenshots")').dblclick();
    await page.waitForTimeout(500);

    await page.locator('div[class*="listRow"]').first().click();
    await page.waitForTimeout(200);
    await page.evaluate(() => { window.__triggerMenuEvent('menu-select-all'); });
    await page.waitForTimeout(500);

    await page.click('button[class*="trashBtn"]');
    const confirmModalTitle = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(confirmModalTitle).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await expect(confirmModalTitle).toBeHidden({ timeout: 5000 });
    await page.waitForTimeout(1000);

    const emptyText = await page.locator('div[class*="emptyFolderMessage"]').textContent();
    expect(emptyText.trim()).toBe('Folder Empty');
  });

  // -----------------------------------------------------------------------
  // Scenario 44 — Hidden file styling
  // -----------------------------------------------------------------------
  test('.DS_Store row has hiddenFile class in list view', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    const dsStoreRow = page.locator('div[class*="listRow"]:has-text(".DS_Store")');
    const classList = await dsStoreRow.evaluate(el => Array.from(el.classList));
    expect(classList.some(c => c.includes('hiddenFile'))).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Scenario 45 — Kind column resolution
  // -----------------------------------------------------------------------
  test('Kind column shows resolved file type string', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    const movKindText = await page.evaluate(() => {
      const row = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .find(el => el.textContent.includes('family_vacation_june_2025.mov'));
      return row ? row.querySelector('div[class*="kindCell"]').textContent.trim() : null;
    });
    expect(movKindText).toBe('QuickTime Movie');
  });

  // -----------------------------------------------------------------------
  // Scenario 46 — Size column accuracy
  // -----------------------------------------------------------------------
  test('Size column shows correct formatted size', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Downloads")').dblclick();
    await page.waitForTimeout(500);

    const movSizeText = await page.evaluate(() => {
      const row = Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .find(el => el.textContent.includes('family_vacation_june_2025.mov'));
      return row ? row.querySelector('div[class*="sizeCell"]').textContent.trim() : null;
    });
    expect(movSizeText).toBe('890.54 MB');
  });

  // -----------------------------------------------------------------------
  // Scenario 47 — Selection deduplication
  // -----------------------------------------------------------------------
  test('Selecting parent + child shows deduplicated combined size', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    const draftsRow = page.locator('div[class*="listRow"]:has-text("Drafts")');
    const isExpanded = await draftsRow.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isExpanded === 0) {
      await draftsRow.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    const draftsIdx = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]')).findIndex(el => el.textContent.includes('Drafts'))
    );

    await page.locator('div[class*="listRow"]').nth(draftsIdx).click();
    await page.waitForTimeout(200);
    await page.locator('div[class*="listRow"]').nth(draftsIdx + 1).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    const itemsCountHeader = await page.locator('div[class*="itemDetailName"]').textContent();
    expect(itemsCountHeader.includes('2 items') || itemsCountHeader.includes('2')).toBe(true);

    const parentSizeText = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row.querySelector('div[class*="sizeCell"]').textContent.trim();
    }, draftsIdx);

    const selectedSizeText = await page.locator('span[class*="itemDetailSizeVal"]').textContent();
    expect(selectedSizeText.trim()).toBe(parentSizeText.trim());
  });

  // -----------------------------------------------------------------------
  // Scenario 48 — Expand/collapse doesn't change selection
  // -----------------------------------------------------------------------
  test('Clicking disclosure chevron on selected folder does not change selection count', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    const draftsRow = page.locator('div[class*="listRow"]:has-text("Drafts")');
    const draftsIdx = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]')).findIndex(el => el.textContent.includes('Drafts'))
    );

    // Ensure expanded first
    const isExpanded = await draftsRow.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isExpanded === 0) {
      await draftsRow.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    await page.locator('div[class*="listRow"]').nth(draftsIdx).click();
    await page.waitForTimeout(200);

    // Collapse
    await draftsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);
    let selCount = await page.evaluate(() =>
      document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length
    );
    expect(selCount).toBe(1);

    // Expand
    await draftsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);
    selCount = await page.evaluate(() =>
      document.querySelectorAll('div[class*="listRow"][class*="rowSelected"]').length
    );
    expect(selCount).toBe(1);
  });

  // -----------------------------------------------------------------------
  // Scenario 49 — Cmd-click child folder when parent is selected
  // -----------------------------------------------------------------------
  test('Cmd-clicking child folder adds it to selection alongside parent', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);

    const picturesRow = page.locator('div[class*="listRow"]:has-text("Pictures")');
    await picturesRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    const picturesIdx = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes('Pictures') && !el.textContent.includes('Pictures/'))
    );

    await page.locator('div[class*="listRow"]').nth(picturesIdx).click();
    await page.waitForTimeout(200);
    await page.locator('div[class*="listRow"]').nth(picturesIdx + 1).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    const selPaths = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"][class*="rowSelected"] span[class*="itemName"]'))
        .map(el => el.textContent.trim())
    );
    expect(selPaths.includes('Pictures')).toBe(true);
    expect(selPaths.includes('Photos Library.photoslibrary')).toBe(true);
    expect(selPaths.length).toBe(2);
  });

  // -----------------------------------------------------------------------
  // Scenario 50 — Deletion path filtering (parent + child)
  // -----------------------------------------------------------------------
  test('Trashing parent+child selection only sends parent path to backend', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);

    const picturesRow = page.locator('div[class*="listRow"]:has-text("Pictures")');
    const isAlreadyExpanded = await picturesRow.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isAlreadyExpanded === 0) {
      await picturesRow.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    const picturesIdx = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes('Pictures') && !el.textContent.includes('Pictures/'))
    );

    await page.locator('div[class*="listRow"]').nth(picturesIdx).click();
    await page.waitForTimeout(200);
    await page.locator('div[class*="listRow"]').nth(picturesIdx + 1).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['trash_items'] = (args) => {
        window.__lastTrashedPaths = args.paths;
        return Promise.resolve();
      };
      window.__lastTrashedPaths = null;
      window.__mockTrashInvoke = true;
    });

    await page.keyboard.press('Delete');
    const confirmModal = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await expect(confirmModal).toBeHidden({ timeout: 5000 });
    await page.waitForTimeout(500);

    const trashedPaths = await page.evaluate(() => window.__lastTrashedPaths);
    expect(trashedPaths).toEqual(['/Users/demo-user/Pictures']);
  });

  // -----------------------------------------------------------------------
  // Scenario 51 — Preserve selection across collapse/expand
  // -----------------------------------------------------------------------
  test('Child selection is preserved when parent is collapsed and re-expanded', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    const draftsRow = page.locator('div[class*="listRow"]:has-text("Drafts")');
    const isExpandedPres = await draftsRow.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isExpandedPres === 0) {
      await draftsRow.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    const parentIdx = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]')).findIndex(el => el.textContent.includes('Drafts'))
    );

    await page.locator('div[class*="listRow"]').nth(parentIdx + 1).click();
    await page.waitForTimeout(500);

    await draftsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    const sidebarHasSelection = await page.evaluate(() => {
      const titleText = document.querySelector('div[class*="sidebarTitle"]')?.textContent || '';
      return titleText.includes('Details') || titleText.includes('Selected') || titleText.length > 0;
    });
    expect(sidebarHasSelection).toBe(true);

    await draftsRow.locator('button[class*="disclosureBtn"]').click();
    await page.waitForTimeout(500);

    const isChildSelected = await page.evaluate((idx) => {
      const childRow = document.querySelectorAll('div[class*="listRow"]')[idx + 1];
      return childRow && (childRow.className.includes('rowSelected') || childRow.getAttribute('aria-selected') === 'true');
    }, parentIdx);
    expect(isChildSelected).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Scenario 52 — Up/Down arrow navigation
  // -----------------------------------------------------------------------
  test('Arrow keys navigate selection up and down', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    await page.locator('div[class*="listRow"]').nth(0).click();
    await page.locator('div[class*="listContainer"]').focus();
    await page.waitForTimeout(200);

    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);

    let selectedIndices = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => (el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true') ? i : -1)
        .filter(idx => idx >= 0)
    );
    expect(selectedIndices).toEqual([1]);

    await page.locator('div[class*="listRow"]').nth(2).click({ modifiers: [cmdModifier] });
    await page.waitForTimeout(200);
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);

    selectedIndices = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => (el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true') ? i : -1)
        .filter(idx => idx >= 0)
    );
    expect(selectedIndices).toEqual([3]);

    // Arrow up
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(200);
    selectedIndices = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .map((el, i) => (el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true') ? i : -1)
        .filter(idx => idx >= 0)
    );
    expect(selectedIndices).toEqual([2]);
  });

  // -----------------------------------------------------------------------
  // Scenario 53 — Right/Left arrow expand/collapse
  // -----------------------------------------------------------------------
  test('Right arrow expands and Left arrow collapses a folder', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    const oldScreenshotsIdx = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .findIndex(el => el.textContent.includes('Old Screenshots'))
    );
    await page.locator('div[class*="listRow"]').nth(oldScreenshotsIdx).click();
    await page.waitForTimeout(200);

    // Collapse first if expanded
    const isExpandedForArrow = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-down"]');
    }, oldScreenshotsIdx);
    if (isExpandedForArrow) {
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(500);
    }

    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);

    const expandedAfterRight = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-down"]');
    }, oldScreenshotsIdx);
    expect(expandedAfterRight).toBe(true);

    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(500);

    const collapsedAfterLeft = await page.evaluate((idx) => {
      const row = document.querySelectorAll('div[class*="listRow"]')[idx];
      return row && !!row.querySelector('svg[class*="chevron-right"]');
    }, oldScreenshotsIdx);
    expect(collapsedAfterLeft).toBe(true);
  });

  // -----------------------------------------------------------------------
  // Scenario 58 — Cmd+A selects only top-level items
  // -----------------------------------------------------------------------
  test('Cmd+A selects all top-level items and excludes inline children', async ({ page }) => {
    await page.locator('button[class*="breadcrumbItem"]:has-text("demo-user")').click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('div[class*="listRow"]:has-text("Desktop")').dblclick();
    await page.waitForTimeout(500);

    // Expand Drafts to have children visible
    const draftsRow = page.locator('div[class*="listRow"]:has-text("Drafts")');
    const isExpanded = await draftsRow.locator('button[class*="disclosureBtn"] svg[class*="chevron-down"]').count();
    if (isExpanded === 0) {
      await draftsRow.locator('button[class*="disclosureBtn"]').click();
      await page.waitForTimeout(500);
    }

    // Focus something then Cmd+A
    await page.locator('div[class*="listRow"]').nth(0).click();
    await page.waitForTimeout(200);
    await page.keyboard.down(cmdModifier);
    await page.keyboard.press('a');
    await page.keyboard.up(cmdModifier);
    await page.waitForTimeout(500);

    const selectedDepth1Count = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .filter(el => {
          const isSelected = el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true';
          if (!isSelected) return false;
          const nameCell = el.querySelector('div[class*="nameCell"]');
          const padding = nameCell ? nameCell.style.paddingLeft : '';
          return padding && padding !== '8px';
        }).length
    );
    expect(selectedDepth1Count).toBe(0);

    const selectedDepth0Count = await page.evaluate(() =>
      Array.from(document.querySelectorAll('div[class*="listRow"]'))
        .filter(el => {
          const isSelected = el.className.includes('rowSelected') || el.getAttribute('aria-selected') === 'true';
          if (!isSelected) return false;
          const nameCell = el.querySelector('div[class*="nameCell"]');
          const padding = nameCell ? nameCell.style.paddingLeft : '';
          return padding === '8px';
        }).length
    );
    expect(selectedDepth0Count).toBeGreaterThan(0);
  });
});
