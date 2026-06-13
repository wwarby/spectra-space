const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1020, height: 720 });
  
  console.log('Navigating to http://localhost:1420...');
  try {
    await page.goto('http://localhost:1420');
    console.log('Waiting for load...');
    await page.waitForTimeout(2000);
    
    const outputPath = '/Users/wwarby/.gemini/antigravity/brain/52942419-95f8-48a4-9e7c-a25fefb7a4ac/app_preview.png';
    await page.screenshot({ path: outputPath });
    console.log(`[+] Screenshot captured to: ${outputPath}`);
  } catch (err) {
    console.error('Failed to capture:', err.message);
  } finally {
    await browser.close();
  }
})();
