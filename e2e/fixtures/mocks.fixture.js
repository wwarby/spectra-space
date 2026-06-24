/**
 * mocks.fixture.js
 *
 * Shared standard mock collection used by most specs (everything except
 * real-fs and the autoupdate/settings specs which bring their own elaborate
 * IPC stubs).
 *
 * Provides a Playwright `test` extended with a `mocks` fixture that:
 *   1. Registers window.__TAURI_INTERNALS__ so Tauri SDK calls don't throw.
 *   2. Provides the standard set of lightweight mock IPC handlers.
 *   3. Fires window.__mockEventListeners for scan-progress and other events.
 */
import { test as base } from '@playwright/test';

export const test = base.extend({
  /**
   * `mocks` fixture — installed as addInitScript on the BrowserContext before
   * any page navigation so that mocks survive page.reload() calls.
   *
   * Usage:
   *   const { page } = await test.extend({ ... });
   *   // just destructure `mocks` in your test params to activate the fixture:
   *   test('my test', async ({ page, mocks }) => { ... });
   */
  mocks: [async ({ context }, use) => {
    await context.addInitScript(() => {
      // ----------------------------------------------------------------
      // 1. Tauri IPC internals stub
      // ----------------------------------------------------------------
      window.__TAURI_INTERNALS__ = {
        callbacks: new Map(),
        transformCallback(callback, once = false) {
          const identifier = Math.floor(Math.random() * 100000000);
          window.__TAURI_INTERNALS__.callbacks.set(identifier, (data) => {
            if (once) {
              window.__TAURI_INTERNALS__.unregisterCallback(identifier);
            }
            return callback && callback(data);
          });
          return identifier;
        },
        unregisterCallback(id) {
          window.__TAURI_INTERNALS__.callbacks.delete(id);
        },
        runCallback(id, data) {
          const callback = window.__TAURI_INTERNALS__.callbacks.get(id);
          if (callback) {
            callback(data);
          }
        },
        invoke: (cmd, args) => {
          if (!window.__invokes) window.__invokes = [];
          window.__invokes.push({ cmd, args });

          if (window.__mockInvokes && window.__mockInvokes[cmd]) {
            return window.__mockInvokes[cmd](args);
          }
          return Promise.resolve();
        }
      };

      window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
        unregisterListener: () => {}
      };

      // ----------------------------------------------------------------
      // 2. Standard mock handlers
      // ----------------------------------------------------------------
      window.__mockInvokes = {};
      window.__invokes = [];
      window.__mockEventListeners = {};

      window.__mockInvokes['check_app_sandboxed'] = () => Promise.resolve(false);
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['update_pro_status'] = () => Promise.resolve();
      window.__mockInvokes['update_menu_state'] = () => Promise.resolve();
      window.__mockInvokes['fetch_pro_price'] = () => Promise.resolve();
      window.__mockInvokes['get_license_status'] = () => {
        const isProVal = localStorage.getItem('spectra-space-pro') === 'true';
        if (isProVal) {
          return Promise.resolve({
            key: 'SPECT-RAVAL-IDKEY-12345-67890',
            status: 'active',
            validated_at: Math.floor(Date.now() / 1000)
          });
        }
        return Promise.resolve(null);
      };
      window.__mockInvokes['get_system_telemetry'] = () => Promise.resolve({
        os_version: 'macOS 12.0',
        device_model: 'MacBook Pro',
        device_arch: 'arm64'
      });
      window.__mockInvokes['plugin:app|version'] = () => Promise.resolve('0.1.45');
      window.__mockInvokes['plugin:event|listen'] = () => Promise.resolve(Math.floor(Math.random() * 1000000));
      window.__mockInvokes['plugin:event|unlisten'] = () => Promise.resolve();
    });

    await use(null);
  }, { auto: true }],
});

export { expect } from '@playwright/test';
