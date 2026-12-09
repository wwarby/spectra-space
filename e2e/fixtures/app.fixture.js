/**
 * app.fixture.js
 *
 * Composes the full test object used by most specs.
 * Extends the `mocks` fixture with a `page` that has standard
 * browser console forwarding and common navigation helpers.
 *
 * All specs should import `test` and `expect` from here.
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

    // On mount the app writes its preferences back to localStorage. Specs seed
    // localStorage right after goto() and then reload, so they must wait for
    // that write first; WebKit runs React's effects after the load event, and
    // without this wait the app's write wins and the seeded value is lost.
    for (const method of ['goto', 'reload']) {
      const original = page[method].bind(page);
      page[method] = async (...args) => {
        const response = await original(...args);
        await waitForAppToSettle(page);
        return response;
      };
    }

    await use(page);
  },
});

/** Waits until React has mounted the app and run the effects of its first render. */
async function waitForAppToSettle(page) {
  await page.waitForFunction(() => document.getElementById('root')?.childElementCount > 0);
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0)));
  }));
}

export { expect };
