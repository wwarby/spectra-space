import { chromium } from 'playwright';
import assert from 'assert';
import fs from 'fs';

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
    // Read package.json to get expected version
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const expectedVersion = `Version ${pkg.version}`;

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
    // Scenario: About Dialog Content & Interactions
    // ----------------------------------------------------
    console.log("Opening About dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent('menu-about');
    });
    
    // Wait for the About Modal title to appear
    const aboutTitle = page.locator('h2[class*="title"]:has-text("About SpectraSpace")');
    await aboutTitle.waitFor({ state: 'visible', timeout: 5000 });
    logStep("About dialog opened successfully.");

    // Verify Version string
    const versionSpan = page.locator('span[class*="version"]');
    const versionText = await versionSpan.textContent();
    console.log("Found Version text:", versionText);
    assert.strictEqual(versionText.trim(), expectedVersion, `Version text should match package.json version: ${expectedVersion}`);
    logStep("Version string in modal body matches package.json version.");

    // Verify Telemetry description text is visible
    // We can locate the telemetry text container by checking its content
    const telemetryText = page.locator('p:has-text("Telemetry: We capture anonymous system information")');
    await telemetryText.waitFor({ state: 'visible', timeout: 2000 });
    logStep("Telemetry description text is visible.");

    // Verify backdrop click does NOT close the modal
    console.log("Attempting backdrop click on About Modal...");
    const overlay = page.locator('div[class*="overlay"]');
    await overlay.click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(500);
    assert.ok(await aboutTitle.isVisible(), "About Modal should remain open after backdrop click");
    logStep("Backdrop click did not close the About Modal.");

    // Verify Escape key does NOT close the modal
    console.log("Pressing Escape key...");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    assert.ok(await aboutTitle.isVisible(), "About Modal should remain open after Escape key");
    logStep("Escape key did not close the About Modal.");

    // Click Website Link
    console.log("Clicking Website link...");
    await page.click('a:has-text("Website")');
    await page.waitForTimeout(200);

    const openedWebsiteUrl = await page.evaluate(() => window.__lastOpenedUrl);
    console.log("Opened Website URL:", openedWebsiteUrl);
    assert.strictEqual(openedWebsiteUrl, "http://localhost:3000", "Website link should open the correct URL");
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
    console.log("Closing About dialog via Close button...");
    await page.click('button:has-text("Close")');
    await aboutTitle.waitFor({ state: 'hidden', timeout: 5000 });
    logStep("About dialog closed successfully via Close button.");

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