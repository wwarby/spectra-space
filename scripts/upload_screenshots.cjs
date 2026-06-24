const fs = require('fs');
const https = require('https');
const jwt = require('jsonwebtoken');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

// ==========================================
// CONFIGURATION
// ==========================================
const ISSUER_ID = "69a6de6e-53e0-47e3-e053-5b8c7c11a4d1";
const KEY_ID = "H4THVVDRTA";
const PRIVATE_KEY_PATH = path.join(__dirname, '../private_keys/AuthKey_H4THVVDRTA.p8');
const APP_STORE_APP_ID = "6779937344";

function generateJWT() {
  const privateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
  const payload = {
    iss: ISSUER_ID,
    exp: Math.floor(Date.now() / 1000) + 1200,
    aud: 'appstoreconnect-v1'
  };
  return jwt.sign(payload, privateKey, {
    algorithm: 'ES256',
    header: { alg: 'ES256', kid: KEY_ID, typ: 'JWT' }
  });
}

function apiCall(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        let parsed = null;
        try {
          if (body) parsed = JSON.parse(body);
        } catch (e) {
          // Response is not JSON
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsed
        });
      });
    });
    req.on('error', (e) => reject(e));
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

function uploadChunk(urlStr, method, headers, chunkBuffer) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(urlStr);
    const mergedHeaders = { ...(headers || {}) };
    mergedHeaders['Content-Length'] = chunkBuffer.length;
    const options = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      method: method || 'PUT',
      headers: mergedHeaders
    };

    const req = https.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(true);
        } else {
          reject(new Error(`Chunk upload failed with status ${res.statusCode}: ${responseBody}`));
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.write(chunkBuffer);
    req.end();
  });
}

async function run() {
  const token = generateJWT();
  console.log("Token generated.");

  // 1. Find the version current in flight
  console.log("Fetching inflight app versions...");
  const versionRes = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/apps/${APP_STORE_APP_ID}/appStoreVersions?filter[appStoreState]=PREPARE_FOR_SUBMISSION`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
  });

  if (versionRes.statusCode !== 200 || !versionRes.body.data || versionRes.body.data.length === 0) {
    console.error("No version in PREPARE_FOR_SUBMISSION state found.", versionRes.body);
    return;
  }

  const versionId = versionRes.body.data[0].id;
  console.log(`Found appStoreVersion with ID: ${versionId}`);

  // 2. Find or create localization for en-US
  console.log("Fetching existing version localizations...");
  const locRes = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/appStoreVersions/${versionId}/appStoreVersionLocalizations`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
  });

  if (locRes.statusCode !== 200 || !locRes.body.data) {
    console.error("Failed to fetch version localizations.", locRes.body);
    return;
  }

  let enUsLocalization = locRes.body.data.find(item => item.attributes.locale === 'en-US');
  let localizationId;

  if (!enUsLocalization) {
    console.log("en-US localization not found. Creating it...");
    const createLocRes = await apiCall({
      hostname: 'api.appstoreconnect.apple.com',
      path: '/v1/appStoreVersionLocalizations',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }, {
      data: {
        type: "appStoreVersionLocalizations",
        attributes: {
          locale: "en-US",
          description: "SpectraSpace is a beautiful, lightning-fast disk space visualizer for macOS."
        },
        relationships: {
          appStoreVersion: {
            data: {
              type: "appStoreVersions",
              id: versionId
            }
          }
        }
      }
    });

    if (createLocRes.statusCode < 200 || createLocRes.statusCode >= 300) {
      console.error("Failed to create en-US localization", createLocRes.body);
      return;
    }
    localizationId = createLocRes.body.data.id;
  } else {
    localizationId = enUsLocalization.id;
  }
  console.log(`Using appStoreVersionLocalization ID: ${localizationId}`);

  // 3. Fetch appScreenshotSets for this localization
  console.log("Fetching appScreenshotSets...");
  const screenshotSetsRes = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/appStoreVersionLocalizations/${localizationId}/appScreenshotSets`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
  });

  if (screenshotSetsRes.statusCode !== 200 || !screenshotSetsRes.body.data) {
    console.error("Failed to fetch screenshot sets.", screenshotSetsRes.body);
    return;
  }

  let desktopSet = screenshotSetsRes.body.data.find(set => set.attributes.screenshotDisplayType === 'APP_DESKTOP');
  let screenshotSetId;

  if (!desktopSet) {
    console.log("APP_DESKTOP screenshot set not found. Creating...");
    const createSetRes = await apiCall({
      hostname: 'api.appstoreconnect.apple.com',
      path: '/v1/appScreenshotSets',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }, {
      data: {
        type: "appScreenshotSets",
        attributes: {
          screenshotDisplayType: "APP_DESKTOP"
        },
        relationships: {
          appStoreVersionLocalization: {
            data: {
              type: "appStoreVersionLocalizations",
              id: localizationId
            }
          }
        }
      }
    });

    if (createSetRes.statusCode < 200 || createSetRes.statusCode >= 300) {
      console.error("Failed to create APP_DESKTOP screenshot set", createSetRes.body);
      return;
    }
    screenshotSetId = createSetRes.body.data.id;
  } else {
    screenshotSetId = desktopSet.id;
  }
  console.log(`Using appScreenshotSet ID: ${screenshotSetId}`);

  // 4. Delete existing screenshots in this set to replace them
  console.log("Checking for existing screenshots in set...");
  const existingScreenshotsRes = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/appScreenshotSets/${screenshotSetId}/appScreenshots`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
  });

  if (existingScreenshotsRes.statusCode === 200 && existingScreenshotsRes.body.data) {
    for (const screenshot of existingScreenshotsRes.body.data) {
      console.log(`Deleting existing screenshot ID: ${screenshot.id}...`);
      await apiCall({
        hostname: 'api.appstoreconnect.apple.com',
        path: `/v1/appScreenshots/${screenshot.id}`,
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    }
  }

  // 5. Upload new screenshots from screenshots/en-US/
  const screenshotsToUpload = [
    'homepage.png',
    'duplicate_finder.png',
    'scan_results_column.png',
    'scan_results_list.png',
    'scan_results_treemap.png',
    'scan_results_sunburst.png'
  ];

  const screenshotsDir = path.join(__dirname, '../screenshots/en-US');

  for (const filename of screenshotsToUpload) {
    const filePath = path.join(screenshotsDir, filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`File ${filename} not found at ${filePath}, skipping.`);
      continue;
    }

    const fileBuffer = fs.readFileSync(filePath);
    const fileSize = fileBuffer.length;
    const md5Hash = crypto.createHash('md5').update(fileBuffer).digest('hex');

    console.log(`Reserving slot for ${filename} (size: ${fileSize} bytes)...`);

    // Reserve screenshot
    const reserveRes = await apiCall({
      hostname: 'api.appstoreconnect.apple.com',
      path: '/v1/appScreenshots',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }, {
      data: {
        type: "appScreenshots",
        attributes: {
          fileName: filename,
          fileSize: fileSize
        },
        relationships: {
          appScreenshotSet: {
            data: {
              type: "appScreenshotSets",
              id: screenshotSetId
            }
          }
        }
      }
    });

    if (reserveRes.statusCode < 200 || reserveRes.statusCode >= 300 || !reserveRes.body.data) {
      console.error(`✗ Failed to reserve slot for ${filename}. Status: ${reserveRes.statusCode}`, reserveRes.body);
      continue;
    }

    const screenshotId = reserveRes.body.data.id;
    const uploadOps = reserveRes.body.data.attributes.uploadOperations;

    console.log(`Uploading chunks for ${filename}...`);

    let uploadSuccess = true;
    for (const op of uploadOps) {
      const chunkBuffer = fileBuffer.slice(op.offset, op.offset + op.length);
      const headers = {};
      if (op.requestHeaders) {
        for (const header of op.requestHeaders) {
          headers[header.name] = header.value;
        }
      }

      try {
        await uploadChunk(op.url, op.method, headers, chunkBuffer);
      } catch (err) {
        console.error(`✗ Failed to upload chunk:`, err);
        uploadSuccess = false;
        break;
      }
    }

    if (!uploadSuccess) {
      console.error(`✗ Failed to upload all chunks for ${filename}. Skipping commit.`);
      continue;
    }

    console.log(`Committing upload for ${filename}...`);

    // Commit screenshot
    const commitRes = await apiCall({
      hostname: 'api.appstoreconnect.apple.com',
      path: `/v1/appScreenshots/${screenshotId}`,
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }, {
      data: {
        type: "appScreenshots",
        id: screenshotId,
        attributes: {
          uploaded: true,
          sourceFileChecksum: md5Hash
        }
      }
    });

    if (commitRes.statusCode >= 200 && commitRes.statusCode < 300) {
      console.log(`✓ Successfully uploaded and committed ${filename}!`);
    } else {
      console.error(`✗ Failed to commit ${filename}. Status: ${commitRes.statusCode}`, commitRes.body);
    }
  }

  console.log("✓ All screenshots processed successfully!");
}

run();
