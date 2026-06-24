/**
 * Shared factory for window.__TAURI_INTERNALS__ mock construction.
 *
 * This object was previously duplicated verbatim in tests_autoupdate.js and
 * tests_settings.js / tests_treemap_view.js / tests_sunburst_view.js.
 * Extracted into a single shared module so all specs that need full Tauri IPC
 * mock can call createTauriInternals() from an addInitScript().
 *
 * Usage inside page.addInitScript() or context.addInitScript():
 *
 *   import { createTauriInternalsFn } from '../fixtures/tauri-internals.js';
 *   await page.addInitScript(createTauriInternalsFn);
 */

/**
 * Returns the serialisable function string that, when evaluated in the browser,
 * installs the full window.__TAURI_INTERNALS__ stub including callbacks map,
 * transformCallback, unregisterCallback, runCallback, and an invoke() dispatcher
 * that records every call in window.__invokes and delegates to window.__mockInvokes.
 *
 * Also installs window.__TAURI_EVENT_PLUGIN_INTERNALS__ and initialises
 * window.__mockInvokes = {} and window.__mockEventListeners = {}.
 */
export function createTauriInternalsFn() {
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

  window.__mockEventListeners = {};
  window.__mockInvokes = {};
  window.__invokes = [];
}
