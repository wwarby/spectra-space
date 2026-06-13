import { chromium } from 'playwright';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

(async () => {
  const locale = 'en-US';
  const screenshotsDir = path.join(process.cwd(), 'screenshots', locale);
  
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2
  });
  const page = await context.newPage();
  
  console.log('Navigating to http://localhost:1420 ...');
  await page.goto('http://localhost:1420');
  
  // Enable both demo data and PRO mode in localStorage
  console.log('Enabling demo data and PRO mode...');
  await page.evaluate(() => {
    localStorage.setItem('spectra-space-demo-data', 'true');
    localStorage.setItem('spectra-space-pro', 'true');
  });
  await page.reload();
  await page.waitForTimeout(1000);
  
  // 1. Capture results screen first as screenshot_01.png
  console.log('Clicking "Scan Home Directory"...');
  await page.click('button:has-text("Scan Home Directory")');
  
  console.log('Waiting for results...');
  await page.waitForSelector('.column-view-container', { timeout: 10000 });
  await page.waitForTimeout(1000);
  
  console.log('Clicking "Desktop"...');
  await page.click('.column-item:has-text("Desktop")');
  await page.waitForTimeout(500);
  
  console.log('Clicking "Japan_2025"...');
  await page.click('.column-item:has-text("Japan_2025")');
  await page.waitForTimeout(1000);
  
  const resultsPath = path.join(screenshotsDir, 'screenshot_01.png');
  console.log(`Capturing results screen to ${resultsPath}...`);
  await page.screenshot({ path: resultsPath });
  
  // 2. Capture welcome screen (in Pro Mode) second as screenshot_02.png
  console.log('Reloading to return to welcome screen in PRO mode...');
  await page.reload();
  await page.waitForTimeout(1000);
  
  const welcomePath = path.join(screenshotsDir, 'screenshot_02.png');
  console.log(`Capturing welcome screen (PRO mode) to ${welcomePath}...`);
  await page.screenshot({ path: welcomePath });
  
  await browser.close();
  
  // Tag screenshots with 144 DPI density metadata using sips
  try {
    console.log('Setting DPI metadata to 144 (Retina 2x)...');
    execSync(`sips -s dpiHeight 144 -s dpiWidth 144 "${resultsPath}"`);
    execSync(`sips -s dpiHeight 144 -s dpiWidth 144 "${welcomePath}"`);
  } catch (err) {
    console.error('Failed to set DPI metadata:', err.message);
  }
  
  console.log(`All screenshots captured successfully in /screenshots/${locale}/ in opposite order!`);
})();
