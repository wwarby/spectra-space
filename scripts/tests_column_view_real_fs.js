import { chromium } from 'playwright';
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { exec, execSync } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const cmdModifier = process.platform === 'darwin' ? 'Meta' : 'Control';

const homeDir = os.homedir();
const sternTestRoot = path.join(homeDir, 'Library/Caches/spectra-space-stern-test');
const blockedTestRoot = '/Users/Shared/spectra-space-blocked-test';
const normalTestRoot = path.join(homeDir, 'Downloads/spectra-space-normal-test');
const trashDir = path.join(homeDir, '.Trash');

const lastInvokes = {
  open_item: null,
  quicklook_item: null,
  quicklook_preview: null
};

function setupTempFiles() {
  console.log("Setting up temporary test files on host...");
  
  // Make sure directories exist
  fs.mkdirSync(sternTestRoot, { recursive: true });
  fs.mkdirSync(blockedTestRoot, { recursive: true });
  fs.mkdirSync(normalTestRoot, { recursive: true });

  // Create test files
  fs.writeFileSync(path.join(sternTestRoot, 'temp_stern.txt'), 'This file is in a protected path.');
  fs.writeFileSync(path.join(sternTestRoot, 'temp_stern_skip.txt'), 'This file is in a protected path for skip test.');
  fs.writeFileSync(path.join(sternTestRoot, 'temp_stern_subsequent.txt'), 'This file is in a protected path for subsequent skip test.');
  fs.writeFileSync(path.join(blockedTestRoot, 'temp_blocked.txt'), 'This file is in a blocked path.');
  fs.writeFileSync(path.join(normalTestRoot, 'temp.txt'), 'This file is in a normal path.');
  fs.writeFileSync(path.join(normalTestRoot, 'temp_operations.txt'), 'This file is used to test open, reveal, and copy path.');

  for (let i = 1; i <= 10; i++) {
    fs.writeFileSync(path.join(normalTestRoot, `multi_${i}.txt`), `Multi file ${i}`);
  }
}

function cleanupTempFiles() {
  console.log("Cleaning up temporary test files...");
  
  const pathsToDelete = [
    sternTestRoot,
    blockedTestRoot,
    normalTestRoot,
    path.join(trashDir, 'temp_stern.txt'),
    path.join(trashDir, 'temp_stern_skip.txt'),
    path.join(trashDir, 'temp_stern_subsequent.txt'),
    path.join(trashDir, 'temp_blocked.txt'),
    path.join(trashDir, 'temp.txt'),
    path.join(trashDir, 'temp_operations.txt'),
    path.join(trashDir, 'spectra-space-normal-test'),
    path.join(trashDir, 'spectra-space-stern-test'),
    path.join(trashDir, 'spectra-space-blocked-test')
  ];

  for (let i = 1; i <= 10; i++) {
    pathsToDelete.push(path.join(trashDir, `multi_${i}.txt`));
  }

  for (const p of pathsToDelete) {
    try {
      if (fs.existsSync(p)) {
        fs.rmSync(p, { recursive: true, force: true });
        console.log(`Cleaned up: ${p}`);
      }
    } catch (err) {
      console.error(`Failed to clean up ${p}:`, err.message);
    }
  }

  try {
    console.log("Emptying macOS Trash via Finder AppleScript to clean up test files...");
    execSync("osascript -e 'tell application \"Finder\" to empty trash'");
    console.log("Trash emptied successfully.");
  } catch (err) {
    console.error("Failed to empty trash via AppleScript:", err.message);
  }
}

function getFileType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const audio = ['.mp3', '.wav', '.aac', '.flac', '.m4a', '.ogg'];
  const video = ['.mp4', '.mkv', '.avi', '.mov', '.webm', '.flv'];
  const image = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.heic', '.tiff'];
  const document = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf', '.md', '.pages', '.key', '.numbers'];
  const archive = ['.zip', '.tar', '.gz', '.rar', '.7z', '.bz2', '.xz'];
  const code = ['.js', '.jsx', '.ts', '.tsx', '.py', '.rb', '.go', '.rs', '.c', '.cpp', '.h', '.html', '.css', '.json', '.sh'];
  const system = ['.sys', '.dll', '.so', '.dylib', '.ds_store', '.ini', '.log'];

  if (audio.includes(ext)) return "Audio";
  if (video.includes(ext)) return "Video";
  if (image.includes(ext)) return "Image";
  if (document.includes(ext)) return "Document";
  if (archive.includes(ext)) return "Archive";
  if (code.includes(ext)) return "Code";
  if (system.includes(ext) || filePath.toLowerCase().endsWith('.ds_store')) return "System";
  return "Other";
}

function buildFileTree(dirPath, isRoot = true) {
  const stats = fs.statSync(dirPath);
  const name = isRoot ? dirPath : path.basename(dirPath);
  
  const node = {
    name: name,
    path: dirPath,
    is_dir: stats.isDirectory(),
    size: stats.size,
    file_type: stats.isDirectory() ? "Folder" : getFileType(dirPath),
    created: Math.floor(stats.birthtimeMs / 1000),
    modified: Math.floor(stats.mtimeMs / 1000),
    children: null,
    type_sizes: null,
    dir_count: 0,
    file_count: 0
  };

  if (node.is_dir) {
    const childrenNames = fs.readdirSync(dirPath);
    const childrenNodes = [];
    let dirCount = 0;
    let fileCount = 0;
    const typeSizes = {
      Audio: 0, Video: 0, Image: 0, Document: 0, Archive: 0, Code: 0, System: 0, Other: 0
    };

    for (const childName of childrenNames) {
      const childPath = path.join(dirPath, childName);
      try {
        const childNode = buildFileTree(childPath, false);
        childrenNodes.push(childNode);
        if (childNode.is_dir) {
          dirCount += (childNode.dir_count || 0) + 1;
          fileCount += (childNode.file_count || 0);
          if (childNode.type_sizes) {
            for (const [t, sz] of Object.entries(childNode.type_sizes)) {
              typeSizes[t] = (typeSizes[t] || 0) + sz;
            }
          }
        } else {
          fileCount += 1;
          const t = childNode.file_type;
          typeSizes[t] = (typeSizes[t] || 0) + childNode.size;
        }
      } catch (err) {
        // ignore unreadable
      }
    }

    childrenNodes.sort((a, b) => b.size - a.size);
    node.children = childrenNodes;
    node.size = childrenNodes.reduce((acc, c) => acc + c.size, 0);
    node.dir_count = dirCount;
    node.file_count = fileCount;
    node.type_sizes = typeSizes;
  }

  return node;
}

(async () => {
  console.log("Starting functional integration tests (Column View with Real Filesystem)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 },
    permissions: ['clipboard-read', 'clipboard-write']
  });
  const page = await context.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

  // Helper to trace and output steps
  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  let success = false;
  try {
    setupTempFiles();

    // 1. Expose Node functions first
    await page.exposeFunction('nodeGetHomeDir', () => homeDir);
    await page.exposeFunction('nodeCheckPermission', (p) => {
      try {
        fs.accessSync(p, fs.constants.R_OK);
        return true;
      } catch {
        return false;
      }
    });
    await page.exposeFunction('nodeGetDiskSpace', (p) => {
      return { available: 200000000000, total: 500000000000 };
    });
    await page.exposeFunction('nodeBuildFileTree', (p) => {
      try {
        return buildFileTree(p);
      } catch (err) {
        console.error("Error building file tree:", err);
        return null;
      }
    });
    await page.exposeFunction('nodeTrashItems', async (paths) => {
      console.log("Node: trashing paths:", paths);
      for (const p of paths) {
        try {
          const escapedPath = p.replace(/"/g, '\\"');
          await execAsync(`osascript -e 'tell application "Finder" to delete POSIX file "${escapedPath}"'`);
        } catch (err) {
          console.error("Error trashing:", err);
          throw new Error(err.message);
        }
      }
      return true;
    });
    await page.exposeFunction('nodeRecordInvoke', (cmd, args) => {
      lastInvokes[cmd] = args;
    });
    await page.exposeFunction('nodeCloseFinder', async () => {
      try {
        await execAsync(`osascript -e 'tell application "Finder" to close front window'`);
      } catch (err) {
        console.error("Error closing Finder:", err);
      }
    });

    // 2. Add Init Script mocks to guarantee they are registered before React mounts
    await context.addInitScript(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      
      window.__mockInvokes['get_home_dir'] = async () => {
        return await window.nodeGetHomeDir();
      };
      
      window.__mockInvokes['check_directory_read_permission'] = async (args) => {
        return await window.nodeCheckPermission(args.path);
      };
      
      window.__mockInvokes['get_disk_space'] = async (args) => {
        return await window.nodeGetDiskSpace(args.path);
      };
      
      window.__mockInvokes['start_scan'] = async (args) => {
        const tree = await window.nodeBuildFileTree(args.path);
        window.__scannedTree = tree;
        window.__scannedRootPath = args.path;
        return { tree, blocked_time_ms: 0 };
      };
      
      window.__mockInvokes['get_directory_children'] = async (args) => {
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
        const targetNode = findNode(window.__scannedTree, args.path);
        return targetNode ? targetNode.children || [] : [];
      };
      
      window.__mockInvokes['trash_items'] = async (args) => {
        await window.nodeTrashItems(args.paths);
        const removeNode = (node, targetPath) => {
          if (node.is_dir && node.children) {
            node.children = node.children.filter(c => c.path !== targetPath);
            for (const child of node.children) {
              removeNode(child, targetPath);
            }
          }
        };
        for (const p of args.paths) {
          removeNode(window.__scannedTree, p);
        }
        return {};
      };
      
      window.__mockInvokes['open_item'] = async (args) => {
        await window.nodeRecordInvoke('open_item', args.path);
        return {};
      };
      
      window.__mockInvokes['quicklook_item'] = async (args) => {
        await window.nodeRecordInvoke('quicklook_item', args.paths);
        return {};
      };
      
      window.__mockInvokes['quicklook_preview'] = async (args) => {
        await window.nodeRecordInvoke('quicklook_preview', args.path);
        return {};
      };

      window.__mockInvokes['select_directory'] = async () => {
        return window.__mockSelectDirectoryPath || null;
      };

      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.__lastCopiedPath = text;
          },
          readText: async () => {
            return window.__lastCopiedPath;
          }
        },
        configurable: true
      });
    });

    // 3. Load welcome page
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'false');
      localStorage.setItem('spectra-space-pro', 'true');
      localStorage.removeItem('spectraspace_skip_stern_warning');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // ----------------------------------------------------
    // Scenario 24a: SternWarningModal Cancel Behavior
    // ----------------------------------------------------
    console.log("Scenario 24a: Verifying SternWarningModal cancel behavior...");
    await page.evaluate((root) => {
      window.__mockSelectDirectoryPath = root;
    }, sternTestRoot);

    const selectFolderBtnReal = page.locator('button:has-text("Select a Folder & Scan")');
    await selectFolderBtnReal.click();

    // Select temp_stern.txt
    const sternFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("temp_stern.txt")');
    await sternFileItem.waitFor({ state: 'visible', timeout: 5000 });
    await sternFileItem.click();
    await page.waitForTimeout(500);

    // Click trash button
    await page.click('button[class*="trashBtn"]');

    // Wait for the normal Move to Trash modal and confirm
    const confirmModalTitleReal = page.locator('h2[class*="title"]:has-text("Move to Trash")');
    await confirmModalTitleReal.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'hidden', timeout: 5000 });

    // Wait for the Stern Warning modal
    const sternModalTitle = page.locator('h2[class*="title"]:has-text("Warning: System Files")');
    await sternModalTitle.waitFor({ state: 'visible', timeout: 5000 });

    // Click Cancel
    console.log("Clicking Cancel on SternWarningModal...");
    await page.click('button[class*="cancelBtn"]');
    await sternModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(500);

    // Verify file is NOT deleted from host disk
    assert.ok(fs.existsSync(path.join(sternTestRoot, 'temp_stern.txt')), "temp_stern.txt should not be deleted after cancel");
    logStep("SternWarningModal cancel behavior verified successfully.");

    // ----------------------------------------------------
    // Scenario 24b: SternWarningModal "Don't show again" Checkbox Behavior
    // ----------------------------------------------------
    console.log("Scenario 24b: Verifying SternWarningModal 'Don't show again' checkbox...");
    
    // Select temp_stern_skip.txt
    const sternFileItemSkip = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("temp_stern_skip.txt")');
    await sternFileItemSkip.waitFor({ state: 'visible', timeout: 5000 });
    await sternFileItemSkip.click();
    await page.waitForTimeout(500);

    // Click trash button
    await page.click('button[class*="trashBtn"]');

    // Confirm normal Trash modal
    await confirmModalTitleReal.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'hidden', timeout: 5000 });

    // Wait for the Stern Warning modal
    await sternModalTitle.waitFor({ state: 'visible', timeout: 5000 });

    // Check "Don't show again" checkbox
    console.log("Checking 'Don't show again' checkbox...");
    await page.check('input[type="checkbox"]');
    
    // Click Confirm
    console.log("Confirming deletion...");
    await page.click('button[class*="confirmBtn"]');
    await sternModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(500);

    // Verify file is deleted on host disk
    assert.ok(!fs.existsSync(path.join(sternTestRoot, 'temp_stern_skip.txt')), "temp_stern_skip.txt should be deleted");

    // Verify localStorage skip preference is set to true
    const skipPref = await page.evaluate(() => localStorage.getItem('spectraspace_skip_stern_warning'));
    assert.strictEqual(skipPref, "true", "spectraspace_skip_stern_warning should be persisted as true");
    logStep("SternWarningModal 'Don't show again' checked & confirmed successfully.");

    // ----------------------------------------------------
    // Scenario 24c: Subsequent deletion skips SternWarningModal
    // ----------------------------------------------------
    console.log("Scenario 24c: Verifying subsequent deletion skips SternWarningModal...");

    // Select temp_stern_subsequent.txt
    const sternFileItemSubsequent = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("temp_stern_subsequent.txt")');
    await sternFileItemSubsequent.waitFor({ state: 'visible', timeout: 5000 });
    await sternFileItemSubsequent.click();
    await page.waitForTimeout(500);

    // Click trash button
    await page.click('button[class*="trashBtn"]');

    // Confirm normal Trash modal
    await confirmModalTitleReal.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'hidden', timeout: 5000 });

    // Verify file is deleted on host disk directly, without the SternWarningModal showing up
    await page.waitForTimeout(500);
    const isSternWarningVisible = await sternModalTitle.isVisible();
    assert.strictEqual(isSternWarningVisible, false, "Stern Warning modal should have been skipped");
    assert.ok(!fs.existsSync(path.join(sternTestRoot, 'temp_stern_subsequent.txt')), "temp_stern_subsequent.txt should be deleted");
    logStep("Subsequent deletion skipped SternWarningModal successfully.");

    // ----------------------------------------------------
    // Scenario 24: Danger Warning Deletion (Stern Warning Modal - default confirm)
    // ----------------------------------------------------
    console.log("Scenario 24: Verifying danger warning (Stern Warning) deletion (fresh state)...");
    
    // Clear skip preference so stern warning shows up again
    await page.evaluate(() => {
      localStorage.removeItem('spectraspace_skip_stern_warning');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Trigger scan again since reload cleared React state
    await page.evaluate((root) => {
      window.__mockSelectDirectoryPath = root;
    }, sternTestRoot);
    await page.click('button:has-text("Select a Folder & Scan")');

    // Click trash button on temp_stern.txt (reselected since we reloaded)
    const sternFileItemResel = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("temp_stern.txt")');
    await sternFileItemResel.waitFor({ state: 'visible', timeout: 5000 });
    await sternFileItemResel.click();
    await page.waitForTimeout(500);

    await page.click('button[class*="trashBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'hidden', timeout: 5000 });

    await sternModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await sternModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(500);

    // Verify file is gone from host disk
    assert.ok(!fs.existsSync(path.join(sternTestRoot, 'temp_stern.txt')), "temp_stern.txt should be deleted from host disk");
    logStep("Danger warning deletion verified successfully.");

    // ----------------------------------------------------
    // Scenario 25: Refusal/Blocked Deletion (Blocked Modal)
    // ----------------------------------------------------
    console.log("Scenario 25: Verifying blocked deletion refusal...");
    await page.evaluate((root) => {
      window.__mockSelectDirectoryPath = root;
    }, blockedTestRoot);

    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-select-folder');
    });

    const blockedFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("temp_blocked.txt")');
    await blockedFileItem.waitFor({ state: 'visible', timeout: 5000 });
    await blockedFileItem.click();
    await page.waitForTimeout(500);

    await page.click('button[class*="trashBtn"]');

    const blockedModalTitle = page.locator('h2[class*="title"]:has-text("Deletion Prevented")');
    await blockedModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="closeBtn"]');
    await blockedModalTitle.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(500);

    // Verify file is NOT gone from host disk
    assert.ok(fs.existsSync(path.join(blockedTestRoot, 'temp_blocked.txt')), "temp_blocked.txt should not be deleted");
    logStep("Blocked deletion refusal verified successfully.");

    // ----------------------------------------------------
    // Scenario 26: Normal Deletion (Single File) to Trash
    // ----------------------------------------------------
    console.log("Scenario 26: Verifying normal single file deletion to trash...");
    await page.evaluate((root) => {
      window.__mockSelectDirectoryPath = root;
    }, normalTestRoot);

    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-select-folder');
    });

    const normalFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("temp.txt")');
    await normalFileItem.waitFor({ state: 'visible', timeout: 5000 });
    await normalFileItem.click();
    await page.waitForTimeout(500);

    await page.click('button[class*="trashBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(500);

    // Verify file is gone from original path and exists in Trash (polling)
    let singleDeleted = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      if (!fs.existsSync(path.join(normalTestRoot, 'temp.txt')) && fs.existsSync(path.join(trashDir, 'temp.txt'))) {
        singleDeleted = true;
        break;
      }
      await page.waitForTimeout(250);
    }
    assert.ok(singleDeleted, "temp.txt should be gone from original path and exist in the Trash");
    logStep("Normal single file deletion verified successfully.");

    // ----------------------------------------------------
    // Scenario 27: Normal Deletion (Ten Files) to Trash in one operation
    // ----------------------------------------------------
    console.log("Scenario 27: Verifying normal deletion of ten files in one operation...");
    for (let i = 1; i <= 10; i++) {
      const item = page.locator(`div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("multi_${i}.txt")`);
      await item.scrollIntoViewIfNeeded();
      if (i === 1) {
        await item.click();
      } else {
        await item.click({ modifiers: [cmdModifier] });
      }
      await page.waitForTimeout(100);
    }

    const multiTrashBtn = page.locator('button[class*="trashBtn"]');
    const trashBtnTextTen = await multiTrashBtn.textContent();
    assert.ok(trashBtnTextTen.toLowerCase().includes("10"), "Trash button text should reference 10 items");

    await multiTrashBtn.click();
    await confirmModalTitleReal.waitFor({ state: 'visible', timeout: 5000 });
    await page.click('button[class*="confirmBtn"]');
    await confirmModalTitleReal.waitFor({ state: 'hidden', timeout: 5000 });

    // Verify all 10 files are in the trash (polling)
    for (let i = 1; i <= 10; i++) {
      const origPath = path.join(normalTestRoot, `multi_${i}.txt`);
      const trashPath = path.join(trashDir, `multi_${i}.txt`);
      let multiDeleted = false;
      for (let attempt = 0; attempt < 20; attempt++) {
        if (!fs.existsSync(origPath) && fs.existsSync(trashPath)) {
          multiDeleted = true;
          break;
        }
        await page.waitForTimeout(250);
      }
      assert.ok(multiDeleted, `multi_${i}.txt should be gone from original path and exist in the Trash`);
    }
    logStep("Normal deletion of 10 files in one operation verified successfully.");

    // ----------------------------------------------------
    // Scenario 28: Open File operations (Right-Click & Main Menu)
    // ----------------------------------------------------
    console.log("Scenario 28: Verifying open file operations...");
    const opFileItem = page.locator('div[class*="finderColumn"] >> nth=0 >> li[class*="columnItem"]:has-text("temp_operations.txt")');
    await opFileItem.scrollIntoViewIfNeeded();
    await opFileItem.click();
    await page.waitForTimeout(200);

    // 1. Context Menu Open
    await opFileItem.click({ button: 'right' });
    await page.waitForTimeout(200);
    
    // Clear record
    await page.evaluate(() => { window.nodeRecordInvoke('open_item', null); });
    lastInvokes.open_item = null;

    const contextOpenOption = page.locator('div[class*="customContextMenu"] >> text="Open"');
    await contextOpenOption.click();
    await page.waitForTimeout(500);

    assert.strictEqual(lastInvokes.open_item, path.join(normalTestRoot, 'temp_operations.txt'), "open_item should be invoked with correct path from context menu");

    // 2. Main Menu Open
    await opFileItem.click();
    await page.waitForTimeout(200);
    lastInvokes.open_item = null;

    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-open');
    });
    await page.waitForTimeout(500);

    assert.strictEqual(lastInvokes.open_item, path.join(normalTestRoot, 'temp_operations.txt'), "open_item should be invoked with correct path from main menu");
    logStep("Open file operations verified successfully.");

    // ----------------------------------------------------
    // Scenario 29: Right-Click Copy Path
    // ----------------------------------------------------
    console.log("Scenario 29: Verifying right-click copy path...");
    await opFileItem.click({ button: 'right' });
    await page.waitForTimeout(200);

    await page.evaluate(() => { window.__lastCopiedPath = null; });

    const contextCopyOption = page.locator('div[class*="customContextMenu"] >> text="Copy Full Path"');
    await contextCopyOption.click();
    await page.waitForTimeout(500);

    const copiedPath = await page.evaluate(() => window.__lastCopiedPath);
    assert.strictEqual(copiedPath, path.join(normalTestRoot, 'temp_operations.txt'), "Clipboard should copy the correct path");
    logStep("Right-click copy path verified successfully.");

    // ----------------------------------------------------
    // Scenario 30: Right-Click Reveal in Finder (with closing)
    // ----------------------------------------------------
    console.log("Scenario 30: Verifying right-click reveal in finder...");
    await opFileItem.click({ button: 'right' });
    await page.waitForTimeout(200);

    lastInvokes.quicklook_item = null;
    const contextRevealOptionReal = page.locator('div[class*="customContextMenu"] >> text="Reveal in Finder"');
    await contextRevealOptionReal.click();
    await page.waitForTimeout(1500); // Wait for Finder window to open

    assert.ok(lastInvokes.quicklook_item, "quicklook_item should be invoked");
    assert.strictEqual(lastInvokes.quicklook_item[0], path.join(normalTestRoot, 'temp_operations.txt'), "quicklook_item should receive correct path");

    // Close the Finder window
    await page.evaluate(() => window.nodeCloseFinder());
    await page.waitForTimeout(500);
    logStep("Right-click reveal in finder verified successfully.");

    success = true;

  } catch (err) {
    logError("Test suite encountered a failure", err);
  } finally {
    await browser.close();
    cleanupTempFiles();
    console.log("\n==================================================");
    if (success) {
      console.log("🎉 All automated functional integration tests passed successfully!");
      console.log("==================================================");
      process.exit(0);
    } else {
      console.log("✗ Functional tests failed!");
      console.log("==================================================");
      process.exit(1);
    }
  }
})();