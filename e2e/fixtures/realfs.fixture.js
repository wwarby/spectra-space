/**
 * realfs.fixture.js
 *
 * Fixture for the column-view-real-fs spec.  Extends the base Playwright test
 * with setup/teardown of host-side temp files, Node ↔ browser bridging via
 * page.exposeFunction(), and the full init-script mock set required to route
 * all Tauri IPC through real Node.js filesystem calls.
 *
 * All page.exposeFunction() registrations are preserved verbatim from
 * scripts/tests_column_view_real_fs.js.
 */
import { test as base, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { exec, execSync } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// -----------------------------------------------------------------------
// Path constants (mirror tests_column_view_real_fs.js exactly)
// -----------------------------------------------------------------------
const homeDir = os.homedir();
const sternTestRoot = path.join(homeDir, 'Library/Caches/spectra-space-stern-test');
const blockedTestRoot = '/Users/Shared/spectra-space-blocked-test';
const normalTestRoot = path.join(homeDir, 'Downloads/spectra-space-normal-test');
const trashDir = path.join(homeDir, '.Trash');

// -----------------------------------------------------------------------
// Node-side helpers (exported so tests can import constants if needed)
// -----------------------------------------------------------------------
export { sternTestRoot, blockedTestRoot, normalTestRoot, trashDir };

export const lastInvokes = {
  open_item: null,
  quicklook_item: null,
  quicklook_preview: null
};

function getFileType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const audio = ['.mp3', '.wav', '.aac', '.flac', '.m4a', '.ogg'];
  const video = ['.mp4', '.mkv', '.avi', '.mov', '.webm', '.flv'];
  const image = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.heic', '.tiff'];
  const document = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf', '.md', '.pages', '.key', '.numbers'];
  const archive = ['.zip', '.tar', '.gz', '.rar', '.7z', '.bz2', '.xz'];
  const code = ['.js', '.jsx', '.ts', '.tsx', '.py', '.rb', '.go', '.rs', '.c', '.cpp', '.h', '.html', '.css', '.json', '.sh'];
  const system = ['.sys', '.dll', '.so', '.dylib', '.ds_store', '.ini', '.log'];

  if (audio.includes(ext)) return 'Audio';
  if (video.includes(ext)) return 'Video';
  if (image.includes(ext)) return 'Image';
  if (document.includes(ext)) return 'Document';
  if (archive.includes(ext)) return 'Archive';
  if (code.includes(ext)) return 'Code';
  if (system.includes(ext) || filePath.toLowerCase().endsWith('.ds_store')) return 'System';
  return 'Other';
}

function buildFileTree(dirPath, isRoot = true) {
  const stats = fs.statSync(dirPath);
  const name = isRoot ? dirPath : path.basename(dirPath);

  const node = {
    name: name,
    path: dirPath,
    is_dir: stats.isDirectory(),
    size: stats.size,
    file_type: stats.isDirectory() ? 'Folder' : getFileType(dirPath),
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

function setupTempFiles() {
  console.log('Setting up temporary test files on host...');
  fs.mkdirSync(sternTestRoot, { recursive: true });
  fs.mkdirSync(blockedTestRoot, { recursive: true });
  fs.mkdirSync(normalTestRoot, { recursive: true });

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
  console.log('Cleaning up temporary test files...');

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
    console.log('Emptying macOS Trash via Finder AppleScript to clean up test files...');
    execSync("osascript -e 'tell application \"Finder\" to empty trash'");
    console.log('Trash emptied successfully.');
  } catch (err) {
    console.error('Failed to empty trash via AppleScript:', err.message);
  }
}

// -----------------------------------------------------------------------
// Extended test fixture
// -----------------------------------------------------------------------
export const test = base.extend({
  /**
   * Fixture: sets up temp files, registers all page.exposeFunction() bridges,
   * installs context.addInitScript() mocks, navigates to the app, then
   * cleans up temp files in the afterEach.
   *
   * Provides `page` with realfs bridges attached and standard mocks injected.
   */
  page: [async ({ browser }, use) => {
    // Reset lastInvokes between tests
    lastInvokes.open_item = null;
    lastInvokes.quicklook_item = null;
    lastInvokes.quicklook_preview = null;

    setupTempFiles();

    const context = await browser.newContext({
      viewport: { width: 1020, height: 720 },
      permissions: ['clipboard-read', 'clipboard-write']
    });

    const page = await context.newPage();
    page.on('console', (msg) => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', (exception) => console.error('Uncaught exception:', exception));

    // 1. Expose Node functions first (before any navigation)
    await page.exposeFunction('nodeGetHomeDir', () => homeDir);
    await page.exposeFunction('nodeCheckPermission', (p) => {
      try {
        fs.accessSync(p, fs.constants.R_OK);
        return true;
      } catch {
        return false;
      }
    });
    await page.exposeFunction('nodeGetDiskSpace', (_p) => {
      return { available: 200000000000, total: 500000000000 };
    });
    await page.exposeFunction('nodeBuildFileTree', (p) => {
      try {
        return buildFileTree(p);
      } catch (err) {
        console.error('Error building file tree:', err);
        return null;
      }
    });
    await page.exposeFunction('nodeTrashItems', async (paths) => {
      console.log('Node: trashing paths:', paths);
      for (const p of paths) {
        try {
          const escapedPath = p.replace(/"/g, '\\"');
          await execAsync(`osascript -e 'tell application "Finder" to delete POSIX file "${escapedPath}"'`);
        } catch (err) {
          console.error('Error trashing:', err);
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
        console.error('Error closing Finder:', err);
      }
    });

    // 2. Add init-script mocks (survive page.reload)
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

    await use(page);

    await context.close();
    cleanupTempFiles();
  }, { scope: 'test' }],
});

export { expect } from '@playwright/test';
