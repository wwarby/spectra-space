/**
 * app.fixture.js
 *
 * Composes the full test object used by most specs.
 * Extends the `mocks` fixture with a `page` that has standard
 * browser console forwarding and common navigation helpers.
 *
 * All specs (except real-fs) should import `test` and `expect` from here.
 */
import { test as mocksTest, expect } from './mocks.fixture.js';

export const test = mocksTest.extend({
  /**
   * Override page to attach console forwarding and pageerror listeners.
   */
  page: async ({ page }, use) => {
    page.on('pageerror', (exception) => {
      console.error('Uncaught exception:', exception);
    });
    page.on('console', (msg) => {
      console.log(`BROWSER CONSOLE: [${msg.type()}] ${msg.text()}`);
    });
    await use(page);
  },
});

export { expect };
