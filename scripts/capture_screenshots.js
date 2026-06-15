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

  // Helper to find a point inside the visual element boundaries (safe from overlapping/transparency)
  const getPointInsideSelector = async (page, selector) => {
    return await page.evaluate((sel) => {
      const element = document.querySelector(sel);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      
      // Sample points in a grid to find one that resolves to the element or its children
      for (let x = rect.left + 2; x < rect.right - 2; x += 4) {
        for (let y = rect.top + 2; y < rect.bottom - 2; y += 4) {
          const el = document.elementFromPoint(x, y);
          if (el === element || element.contains(el)) {
            return { x, y };
          }
        }
      }
      // Fallback to center
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      };
    }, selector);
  };

  // Minimum app size is 1020x720
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 },
    deviceScaleFactor: 2 // 2x Retina resolution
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
  
  // 1. Homepage (Welcome screen)
  const homepagePath = path.join(screenshotsDir, 'homepage.png');
  console.log(`Capturing homepage to ${homepagePath}...`);
  await page.screenshot({ path: homepagePath });

  // 2. Duplicate Finder screen
  console.log('Navigating to Duplicate Finder...');
  await page.click('button:has-text("Duplicate Finder")');
  await page.waitForTimeout(1500); // Wait for mock duplicates to load
  const duplicateFinderPath = path.join(screenshotsDir, 'duplicate_finder.png');
  console.log(`Capturing Duplicate Finder to ${duplicateFinderPath}...`);
  await page.screenshot({ path: duplicateFinderPath });

  // Click "New Scan" to return to homepage (New Scan acts as Back on this screen)
  console.log('Returning to homepage...');
  await page.click('button:has-text("New Scan")');
  await page.waitForTimeout(1000);

  // 3. Scan results in Column view with Downloads selected
  console.log('Clicking "Scan Home Directory"...');
  await page.click('button:has-text("Scan Home Directory")');
  console.log('Waiting for column view to load...');
  await page.waitForSelector('li[class*="columnItem"]', { timeout: 15000 });
  await page.waitForTimeout(1000);

  console.log('Selecting "Downloads" folder in column view...');
  const downloadsColItem = page.locator('li[class*="columnItem"]:has-text("Downloads")');
  await downloadsColItem.scrollIntoViewIfNeeded();
  await downloadsColItem.click();
  await page.waitForTimeout(1000);
  const columnViewPath = path.join(screenshotsDir, 'scan_results_column.png');
  console.log(`Capturing column view to ${columnViewPath}...`);
  await page.screenshot({ path: columnViewPath });

  // 4. List view with downloads expanded but nothing selected
  console.log('Switching to List view...');
  await page.click('button:has-text("List")');
  await page.waitForTimeout(1500);
  
  console.log('Expanding "Downloads" folder in list view...');
  const downloadsRow = page.locator('[class*="listRow"]:has-text("Downloads")');
  await downloadsRow.locator('button[class*="disclosureBtn"]').click();
  await page.waitForTimeout(1000);
  const listViewPath = path.join(screenshotsDir, 'scan_results_list.png');
  console.log(`Capturing list view to ${listViewPath}...`);
  await page.screenshot({ path: listViewPath });

  // 5. Treemap view with hover on Downloads box, then drill down
  console.log('Switching to Treemap view...');
  await page.click('button:has-text("Treemap")');
  await page.waitForTimeout(1500);

  console.log('Locating "Downloads" treemap box for hover...');
  const downloadsBox = page.locator('div[class*="treemapRect"]:has-text("Downloads")');
  const treemapViewPath = path.join(screenshotsDir, 'scan_results_treemap.png');
  
  const box = await downloadsBox.boundingBox();
  if (box) {
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    console.log(`Moving mouse to center of Downloads box at (${cx}, ${cy}) for tooltip...`);
    await page.mouse.move(cx, cy);
    await page.waitForTimeout(1000); // Wait for tooltip to render
  } else {
    console.log('Could not find bounding box for Downloads, using fallback...');
  }
  
  console.log(`Capturing treemap view to ${treemapViewPath}...`);
  await page.screenshot({ path: treemapViewPath });

  // Now click/drill down into the Downloads folder
  console.log('Drilling down to "Downloads" in treemap view...');
  await downloadsBox.click();
  await page.waitForTimeout(1000);

  // 6. Sunburst view with downloads hovered
  console.log('Switching to Sunburst view...');
  await page.click('button:has-text("Sunburst")');
  await page.waitForTimeout(1500);

  console.log('Hovering over "Downloads" segment in sunburst...');
  const sunburstSelector = 'path[data-path="/Users/demo-user/Downloads"]';
  const ptSunburst = await getPointInsideSelector(page, sunburstSelector);
  if (ptSunburst) {
    console.log(`Moving mouse to sunburst segment at (${ptSunburst.x}, ${ptSunburst.y}) for tooltip...`);
    await page.mouse.move(ptSunburst.x, ptSunburst.y);
    await page.waitForTimeout(1000); // Wait for tooltip to render
  }
  const sunburstViewPath = path.join(screenshotsDir, 'scan_results_sunburst.png');
  console.log(`Capturing sunburst view to ${sunburstViewPath}...`);
  await page.screenshot({ path: sunburstViewPath });

  await browser.close();

  // Optimization & Metadata
  const files = [
    homepagePath,
    duplicateFinderPath,
    columnViewPath,
    listViewPath,
    treemapViewPath,
    sunburstViewPath
  ];

  for (const file of files) {
    try {
      console.log(`Setting 144 DPI (Retina 2x) for ${path.basename(file)}...`);
      execSync(`sips -s dpiHeight 144 -s dpiWidth 144 "${file}"`);
    } catch (err) {
      console.error(`Failed to set DPI for ${path.basename(file)}:`, err.message);
    }

    try {
      console.log(`Losslessly compressing ${path.basename(file)} using Pillow...`);
      execSync(`python3 -c "from PIL import Image; img = Image.open('${file}'); img.save('${file}', 'PNG', optimize=True)"`);
    } catch (err) {
      console.error(`Failed to compress ${path.basename(file)}:`, err.message);
    }
  }

  console.log(`All screenshots captured and optimized successfully in /screenshots/${locale}/!`);
})();
