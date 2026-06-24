import { chromium } from "playwright";
import assert from "assert";
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { execSync } from "child_process";

const updatesDir = path.resolve("public/updates");
const tarPath = path.join(updatesDir, "SpectraSpace.app.tar.gz");
const manifestPath = path.join(updatesDir, "latest.json");
const betaManifestPath = path.join(updatesDir, "latest-beta.json");

// Prepare mock update files in the public directory before running tests
function setupMockUpdateFiles() {
  console.log("Setting up mock update files in public/updates/...");
  if (!fs.existsSync(updatesDir)) {
    fs.mkdirSync(updatesDir, { recursive: true });
  }

  // 1. Write a dummy tarball with valid gzip content to simulate real downloading
  const dummyContent = "mock update archive content - testing the real network layer download progress";
  const compressedContent = zlib.gzipSync(dummyContent);
  fs.writeFileSync(tarPath, compressedContent);

  // 2. Sign the dummy tarball using Tauri CLI signer if private key is available
  let signature = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVUQzI1a1B3eHBrbUZiVFNYSGZUdTE2bTZrbGpxN1FOQVdHZEhSeElhYmZLOEVyRFl5bEh6bUpQTmFsclNuZkhaTGxabVhleXYya1VmT0FHOHJ5RHVEMm4xYytZdnJBY3cwPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzgyMTYyNzI2CWZpbGU6dGVzdC50eHQKeU8zcTQ3Vlp2bUR1ZWVKc3o3M1BIRzB2akJ4L0owRFduMFhoWlpkV1lBdXluRk5GQmQvZ1lTdHZYZ0FKcG9KQU1NclBDY2I5YXVrTzF6Tjl0Ull5RFE9PQo=";
  const privateKeyPath = "private_keys/tauri_updater.key";

  if (fs.existsSync(privateKeyPath)) {
    try {
      const privateKey = fs.readFileSync(privateKeyPath, "utf8").trim();
      const output = execSync(`npx tauri signer sign -p "" "${tarPath}"`, {
        env: {
          ...process.env,
          TAURI_SIGNING_PRIVATE_KEY: privateKey
        },
        encoding: "utf8"
      });

      const sigPath = `${tarPath}.sig`;
      if (fs.existsSync(sigPath)) {
        signature = fs.readFileSync(sigPath, "utf8").trim();
        fs.unlinkSync(sigPath);
      } else {
        const lines = output.split("\n");
        const pubSigLineIndex = lines.findIndex((l) => l.includes("Public signature:"));
        if (pubSigLineIndex !== -1 && lines[pubSigLineIndex + 1]) {
          signature = lines[pubSigLineIndex + 1].trim();
        }
      }
    } catch (err) {
      console.error("Warning: Failed to sign dummy updater package in test setup:", err.message);
    }
  }

  // 3. Create the mock manifests
  const manifest = {
    version: "0.1.46",
    notes: "Functional Test Version 0.1.46 Changelog:\n- Friction-free auto-update test passing\n- Real network layer download progress",
    pub_date: new Date().toISOString(),
    platforms: {
      "darwin-aarch64": {
        signature: signature,
        url: "http://localhost:1420/updates/SpectraSpace.app.tar.gz"
      },
      "darwin-x86_64": {
        signature: signature,
        url: "http://localhost:1420/updates/SpectraSpace.app.tar.gz"
      }
    }
  };

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  const betaManifest = {
    ...manifest,
    version: "0.1.46-beta",
    notes: "Functional Test Version 0.1.46-beta Changelog"
  };
  fs.writeFileSync(betaManifestPath, JSON.stringify(betaManifest, null, 2));
  console.log("✓ Mock update files written successfully.");
}

// Clean up files at the end of the test run
function cleanupMockFiles() {
  console.log("Cleaning up mock update files...");
  try {
    if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);
    if (fs.existsSync(manifestPath)) fs.unlinkSync(manifestPath);
    if (fs.existsSync(betaManifestPath)) fs.unlinkSync(betaManifestPath);
    if (fs.existsSync(updatesDir) && fs.readdirSync(updatesDir).length === 0) {
      fs.rmdirSync(updatesDir);
    }
    console.log("✓ Cleanup finished.");
  } catch (err) {
    console.error("✗ Failed to clean up mock update files:", err);
  }
}

(async () => {
  setupMockUpdateFiles();

  console.log("Starting functional UI tests (Auto-Update)...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1020, height: 720 }
  });

  // Inject full Tauri IPC internals mock before page loads
  await context.addInitScript(() => {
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

    window.__mockInvokes = {};
    window.__mockInvokes["check_app_sandboxed"] = () => Promise.resolve(false);
    window.__mockInvokes["get_home_dir"] = () => Promise.resolve("/Users/mock-user");
    window.__mockInvokes["check_directory_read_permission"] = () => Promise.resolve(true);
    window.__mockInvokes["get_disk_space"] = () => Promise.resolve({ available: 200000000000, total: 500000000000 });
    window.__mockInvokes["update_pro_status"] = () => Promise.resolve();
    window.__mockInvokes["fetch_pro_price"] = () => Promise.resolve();
    window.__mockInvokes["update_menu_state"] = () => Promise.resolve();
    window.__mockInvokes["get_license_status"] = () => Promise.resolve(null);
    window.__mockInvokes["get_system_telemetry"] = () => Promise.resolve({ os_version: "macOS 12.0", device_model: "MacBook Pro", device_arch: "arm64" });
    window.__mockInvokes["plugin:app|version"] = () => Promise.resolve("0.1.45");
    window.__mockInvokes["plugin:event|listen"] = () => Promise.resolve(Math.floor(Math.random() * 1000000));
    window.__mockInvokes["plugin:event|unlisten"] = () => Promise.resolve();

    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
      unregisterListener: () => {}
    };
    
    // Mock the Tauri updater IPC calls by performing real network requests to our local Vite server
    window.__mockInvokes["plugin:updater|check"] = async (args) => {
      window.__updaterChecked = true;
      const includeBeta = args?.headers?.["x-include-beta"] === "true";
      const url = includeBeta 
        ? "http://localhost:1420/updates/latest-beta.json"
        : "http://localhost:1420/updates/latest.json";
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const manifest = await res.json();
        
        return {
          rid: 8888,
          currentVersion: "0.1.45",
          version: manifest.version,
          date: manifest.pub_date || manifest.date || new Date().toISOString(),
          body: manifest.notes || ""
        };
      } catch (err) {
        console.error("Mock updater check failed:", err);
        return null;
      }
    };

    window.__mockInvokes["plugin:updater|download_and_install"] = async (args) => {
      window.__updaterDownloadStarted = true;
      
      const channelStr = args.onEvent;
      const channelId = typeof channelStr === "string" ? Number(channelStr.split(":")[1]) : channelStr;

      const send = (index, message) => {
        window.__TAURI_INTERNALS__.runCallback(channelId, { index, message });
      };

      const end = (index) => {
        window.__TAURI_INTERNALS__.runCallback(channelId, { index, end: true });
      };

      if (window.__mockDownloadBehavior === "fail") {
        throw new Error("Mock download connection timed out");
      }
      
      try {
        // Fetch the local JSON manifest to resolve download URL
        const resManifest = await fetch("http://localhost:1420/updates/latest.json");
        const manifest = await resManifest.json();
        
        const platform = manifest.platforms?.["darwin-aarch64"] || manifest.platforms?.["darwin-x86_64"];
        const downloadUrl = platform?.url;
        
        if (!downloadUrl) {
          throw new Error("No download URL found in manifest");
        }

        // Fetch the actual tarball to track progress over the network
        const response = await fetch(downloadUrl);
        if (!response.ok) {
          throw new Error(`Failed to download update: HTTP ${response.status}`);
        }
        
        const contentLength = Number(response.headers.get("content-length")) || 1000;
        const reader = response.body.getReader();
        
        let downloaded = 0;
        let index = 0;
        
        send(index++, { event: "Started", data: { contentLength } });

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          downloaded += value.length;
          send(index++, { event: "Progress", data: { chunkLength: value.length } });
        }

        if (window.__mockDownloadBehavior === "hang") {
          // Never resolve or call end
          return new Promise(() => {});
        }

        send(index++, { event: "Finished" });
        end(index++);
      } catch (err) {
        console.error("Mock download_and_install failed:", err);
        end(0);
        throw err;
      }
      
      return Promise.resolve();
    };

    window.__mockInvokes["relaunch_app"] = () => {
      window.__relaunchAppCalled = true;
      return Promise.resolve();
    };
    
    window.__updaterChecked = false;
    window.__updaterDownloadStarted = false;
    window.__relaunchAppCalled = false;
    window.__mockDownloadBehavior = null;
  });

  const page = await context.newPage();
  page.on("pageerror", exception => {
    console.error("Uncaught exception:", exception);
  });
  page.on("console", msg => {
    console.log(`BROWSER CONSOLE: [${msg.type()}] ${msg.text()}`);
  });

  const logStep = (stepName) => console.log(`✓ [Step Passed] ${stepName}`);
  const logError = (name, err) => console.error(`✗ [Step Failed] ${name}:`, err);

  try {
    // Navigate and initialize settings
    console.log("Navigating to welcome screen...");
    await page.goto("http://localhost:1420");

    await page.evaluate(() => {
      localStorage.setItem("spectra-space-demo-data", "true");
      localStorage.setItem("spectra-space-pro", "true");
      localStorage.setItem("settings.autoUpdate", "true");
      localStorage.setItem("settings.includeBeta", "false");
    });
    
    await page.reload();
    await page.waitForTimeout(1000);

    // ----------------------------------------------------
    // Scenario 1: Manual check via Settings Modal
    // ----------------------------------------------------
    console.log("\n--- Scenario 1: Manual check and Relaunch ---");
    console.log("Opening Settings dialog...");
    await page.evaluate(() => {
      window.__triggerMenuEvent("menu-settings");
    });

    const settingsTitle = page.locator('h2[class*="title"]:has-text("Settings")');
    await settingsTitle.waitFor({ state: "visible", timeout: 5000 });
    logStep("Settings dialog opened.");

    console.log("Switching to Updates tab...");
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);
    logStep("Updates tab active.");

    console.log("Triggering update check...");
    await page.click('button:has-text("Check for Updates")');
    
    // Settings modal should close, and Update modal should open
    const updateTitle = page.locator('h2[class*="title"]:has-text("Software Update")');
    await updateTitle.waitFor({ state: "visible", timeout: 5000 });
    logStep("Update modal is visible.");

    // Check version description and changelog
    const versionBadge = page.locator('div[class*="versionBadge"]');
    const versionBadgeText = await versionBadge.innerText();
    console.log("Version badge:", versionBadgeText);
    assert.strictEqual(
      versionBadgeText.trim(),
      "Version 0.1.46 is now available (you have 0.1.45).",
      "Version badge should display format 'Version {version} is now available (you have {current}).'"
    );
    logStep("Correct update version badge format displayed.");

    const changelogBody = await page.locator('div[class*="changelogBody"]').innerText();
    assert.ok(changelogBody.includes("Friction-free auto-update test passing"), "Changelog should render remote notes");
    logStep("Changelog notes loaded.");

    // Trigger installation
    console.log("Clicking Update and Relaunch...");
    await page.click('button:has-text("Update and Relaunch")');

    // Wait for the download progress display
    const progressLabel = page.locator('div[class*="progressLabel"]');
    await progressLabel.waitFor({ state: "visible", timeout: 3000 });
    logStep("Download progress started.");

    // Wait for installation completion relaunch trigger
    console.log("Waiting for relaunch command to be called...");
    await page.waitForFunction(() => window.__relaunchAppCalled === true, null, { timeout: 8000 });
    logStep("Application relaunch was successfully triggered.");

    // Final checks
    const updaterChecked = await page.evaluate(() => window.__updaterChecked);
    const updaterDownloadStarted = await page.evaluate(() => window.__updaterDownloadStarted);
    assert.strictEqual(updaterChecked, true, "Tauri updater check command should have been called");
    assert.strictEqual(updaterDownloadStarted, true, "Tauri updater download and install command should have been called");
    
    logStep("All update stages called correct IPC commands.");

    // ----------------------------------------------------
    // Scenario 2: UpdateModal cancel / dismiss behavior
    // ----------------------------------------------------
    console.log("\n--- Scenario 2: Cancel/dismiss behavior ---");
    // Reload to clear active UpdateModal state
    await page.reload();
    await page.waitForTimeout(500);

    // Open settings and check again
    await page.evaluate(() => {
      window.__triggerMenuEvent("menu-settings");
    });
    await settingsTitle.waitFor({ state: "visible", timeout: 5000 });
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    console.log("Triggering update check for cancel test...");
    await page.click('button:has-text("Check for Updates")');
    await updateTitle.waitFor({ state: "visible", timeout: 5000 });

    const closeBtn = page.locator('button[class*="closeBtn"]');
    const laterBtn = page.locator('button[class*="laterBtn"]');

    // Verify close buttons are visible in idle status
    await closeBtn.waitFor({ state: "visible", timeout: 2000 });
    await laterBtn.waitFor({ state: "visible", timeout: 2000 });
    logStep("Cancel and Close buttons are visible in idle state.");

    console.log("Clicking 'Update Later'...");
    await laterBtn.click();
    await updateTitle.waitFor({ state: "hidden", timeout: 5000 });
    logStep("Update modal successfully dismissed via 'Update Later' button.");

    // ----------------------------------------------------
    // Scenario 3: UpdateModal error state during download
    // ----------------------------------------------------
    console.log("\n--- Scenario 3: Error state during download ---");
    await page.evaluate(() => {
      window.__mockDownloadBehavior = "fail";
    });

    // Open settings and check again
    await page.evaluate(() => {
      window.__triggerMenuEvent("menu-settings");
    });
    await settingsTitle.waitFor({ state: "visible", timeout: 5000 });
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    console.log("Triggering update check for error test...");
    await page.click('button:has-text("Check for Updates")');
    await updateTitle.waitFor({ state: "visible", timeout: 5000 });

    console.log("Clicking 'Update and Relaunch' (failing download)...");
    await page.click('button:has-text("Update and Relaunch")');

    // Wait for the error block to appear
    const errorBox = page.locator('div[class*="errorBox"]');
    await errorBox.waitFor({ state: "visible", timeout: 5000 });
    const errorText = await errorBox.textContent();
    console.log("Error text:", errorText);
    logStep("Error message container is visible with error text.");

    // Verify Close button (X) and Cancel button are visible in error state
    await closeBtn.waitFor({ state: "visible", timeout: 2000 });
    const actionsCancelBtn = page.locator('div[class*="actions"] button:has-text("Cancel")');
    await actionsCancelBtn.waitFor({ state: "visible", timeout: 2000 });
    logStep("Close X button and Cancel action button are visible in error state.");

    console.log("Dismissing error modal via Cancel button...");
    // Remove dev-error-overlay if it appeared due to Sentry captureException
    await page.evaluate(() => {
      const overlay = document.getElementById('dev-error-overlay');
      if (overlay) overlay.remove();
    });
    await actionsCancelBtn.click();
    await updateTitle.waitFor({ state: "hidden", timeout: 5000 });
    logStep("Update modal dismissed from error state.");

    // ----------------------------------------------------
    // Scenario 4: UpdateModal locked during download
    // ----------------------------------------------------
    console.log("\n--- Scenario 4: Locked during download ---");
    await page.evaluate(() => {
      window.__mockDownloadBehavior = "hang";
    });

    // Open settings and check again
    await page.evaluate(() => {
      window.__triggerMenuEvent("menu-settings");
    });
    await settingsTitle.waitFor({ state: "visible", timeout: 5000 });
    await page.click('button:has-text("Updates")');
    await page.waitForTimeout(200);

    console.log("Triggering update check for locked test...");
    await page.click('button:has-text("Check for Updates")');
    await updateTitle.waitFor({ state: "visible", timeout: 5000 });

    console.log("Clicking 'Update and Relaunch' (hanging download)...");
    await page.click('button:has-text("Update and Relaunch")');

    // Wait for the download status
    await progressLabel.waitFor({ state: "visible", timeout: 5000 });
    logStep("Currently downloading...");

    // Verify close buttons are HIDDEN / NOT visible during download
    const closeBtnVisible = await closeBtn.isVisible();
    const laterBtnCount = await page.locator('button[class*="laterBtn"]').count();
    assert.strictEqual(closeBtnVisible, false, "Close X button must be hidden during download");
    assert.strictEqual(laterBtnCount, 0, "Update Later button must not be rendered during download");
    logStep("Dismissal controls are locked (hidden) during active download.");

    // Try to trigger backdrop click and assert it does not close the modal
    console.log("Attempting to click backdrop overlay...");
    const overlay = page.locator('div[class*="modalOverlay"]');
    if (await overlay.count() > 0) {
      await overlay.click({ position: { x: 5, y: 5 } });
      await page.waitForTimeout(500);
      assert.ok(await updateTitle.isVisible(), "Modal must remain open after backdrop click during download");
      logStep("Backdrop click is disabled during download.");
    } else {
      logStep("No backdrop overlay found to click (or backdrop not dismissible).");
    }

    await browser.close();
    cleanupMockFiles();
    console.log("\n==================================================");
    console.log("🎉 Auto-update functional tests passed successfully!");
    console.log("==================================================");
    process.exit(0);

  } catch (err) {
    logError("Auto-update tests encountered a failure", err);
    await browser.close();
    cleanupMockFiles();
    process.exit(1);
  }
})();