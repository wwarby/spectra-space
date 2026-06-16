import { chromium } from 'playwright';
import assert from 'assert';

(async () => {
  console.log("Starting functional UI tests (About)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });
  const page = await context.newPage();

  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  try {
    // ----------------------------------------------------
    // Setup and Open Welcome Screen
    // ----------------------------------------------------
    console.log("Navigating to welcome screen...");
    await page.goto('http://localhost:1420');

    await page.evaluate(() => {
      localStorage.setItem('spectra-space-demo-data', 'true');
      localStorage.setItem('spectra-space-pro', 'true');
    });
    await page.reload();
    await page.waitForTimeout(1000);

    // Setup mocks for tauri menu and open_url
    await page.evaluate(() => {
      if (!window.__mockInvokes) window.__mockInvokes = {};
      window.__mockInvokes['get_home_dir'] = () => Promise.resolve('/Users/mock-user');
      window.__mockInvokes['check_directory_read_permission'] = () => Promise.resolve(true);
      window.__mockInvokes['get_disk_space'] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
      window.__mockInvokes['open_url'] = (args) => {
        window.__lastOpenedUrl = args.url;
        return Promise.resolve();
      };
      window.__lastOpenedUrl = null;
    });

    // ----------------------------------------------------
    // Scenario: About Dialog Links and Close
    // ----------------------------------------------------
    console.log("Opening About dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-about');
    });
    
    // Wait for the About Modal title to appear
    const aboutTitle = page.locator('h2[class*="title"]:has-text("About SpectraSpace")');
    await aboutTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("About dialog opened successfully.");

    // Click Website Link
    console.log("Clicking Website link...");
    await page.click('a:has-text("Website")');
    await page.waitForTimeout(200);

    const openedWebsiteUrl = await page.evaluate(() => window.__lastOpenedUrl);
    console.log("Opened Website URL:", openedWebsiteUrl);
    assert.strictEqual(openedWebsiteUrl, "https://spectraspace.app", "Website link should open the correct URL");
    logStep("Website link opens the correct URL.");

    // Reset URL mock tracker
    await page.evaluate(() => { window.__lastOpenedUrl = null; });

    // Click Privacy Policy Link
    console.log("Clicking Privacy Policy link...");
    await page.click('a:has-text("Privacy Policy")');
    await page.waitForTimeout(200);

    const openedPrivacyUrl = await page.evaluate(() => window.__lastOpenedUrl);
    console.log("Opened Privacy Policy URL:", openedPrivacyUrl);
    assert.strictEqual(openedPrivacyUrl, "https://wwarby.github.io/spectra-space/privacy.html", "Privacy Policy link should open the correct URL");
    logStep("Privacy Policy link opens the correct URL.");

    // Click "Close" to close the About Modal
    console.log("Closing About dialog...");
    await page.click('button:has-text("Close")');
    await aboutTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("About dialog closed successfully.");

    await browser.close();
    console.log("\n==================================================");
    console.log("🎉 About functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("About tests encountered a failure", err);
    await browser.close();
    process.exit(1);
  }
})();
