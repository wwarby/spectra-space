const fs = require('fs');
const https = require('https');
const jwt = require('jsonwebtoken');
const path = require('path');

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
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: body ? JSON.parse(body) : null
        });
      });
    });
    req.on('error', (e) => reject(e));
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function createLocalization(token, versionId, locale, metadata) {
  console.log(`Creating version localization for ${locale}...`);
  const res = await apiCall({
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
        locale: locale,
        description: metadata.description,
        keywords: metadata.keywords,
        promotionalText: metadata.promotionalText,
        supportUrl: metadata.supportUrl,
        marketingUrl: metadata.marketingUrl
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

  if (res.statusCode >= 200 && res.statusCode < 300) {
    console.log(`✓ Created version localization for: ${locale}`);
    return true;
  } else {
    console.error(`✗ Failed to CREATE version localization for ${locale}. Status: ${res.statusCode}`, JSON.stringify(res.body));
    return false;
  }
}

async function updateLocalization(token, localizationId, locale, metadata) {
  console.log(`Updating version localization for ${locale} (ID: ${localizationId})...`);
  const res = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/appStoreVersionLocalizations/${localizationId}`,
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }, {
    data: {
      type: "appStoreVersionLocalizations",
      id: localizationId,
      attributes: {
        description: metadata.description,
        keywords: metadata.keywords,
        promotionalText: metadata.promotionalText,
        supportUrl: metadata.supportUrl,
        marketingUrl: metadata.marketingUrl
      }
    }
  });

  if (res.statusCode >= 200 && res.statusCode < 300) {
    console.log(`✓ Updated version localization for: ${locale}`);
    return true;
  } else {
    console.error(`✗ Failed to UPDATE version localization for ${locale}. Status: ${res.statusCode}`, JSON.stringify(res.body));
    return false;
  }
}

async function updateVersionCopyright(token, versionId, copyright) {
  console.log(`Updating version copyright to "${copyright}"...`);
  const res = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/appStoreVersions/${versionId}`,
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }, {
    data: {
      type: "appStoreVersions",
      id: versionId,
      attributes: {
        copyright: copyright
      }
    }
  });

  if (res.statusCode >= 200 && res.statusCode < 300) {
    console.log(`✓ Updated version copyright.`);
    return true;
  } else {
    console.error(`✗ Failed to update version copyright. Status: ${res.statusCode}`, JSON.stringify(res.body));
    return false;
  }
}

async function run() {
  const localizationsPath = path.join(__dirname, 'version_metadata_localizations.json');
  if (!fs.existsSync(localizationsPath)) {
    console.log(`Localizations file not found at: ${localizationsPath}`);
    return;
  }
  const localizations = JSON.parse(fs.readFileSync(localizationsPath, 'utf-8'));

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

  // Update version copyright
  await updateVersionCopyright(token, versionId, "© 2026 SpectraSpace");

  // 2. Fetch all existing localizations for this version
  console.log("Fetching existing version localizations...");
  const locRes = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/appStoreVersions/${versionId}/appStoreVersionLocalizations?limit=200`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
  });

  if (locRes.statusCode !== 200 || !locRes.body.data) {
    console.error("Failed to fetch version localizations.", locRes.body);
    return;
  }

  // Map existing locale -> localization object
  const existingMap = {};
  for (const item of locRes.body.data) {
    existingMap[item.attributes.locale] = item;
  }
  console.log(`Found ${locRes.body.data.length} existing version localizations.`);

  // 3. Loop through supported locales and create/update them
  const supportedLocales = new Set([
    "ar-SA", "ca", "cs", "da", "de-DE", "el", "en-AU", "en-CA", "en-GB", "en-US",
    "es-ES", "es-MX", "fi", "fr-CA", "fr-FR", "he", "hi", "hr", "hu", "id", "it",
    "ja", "ko", "ms", "nl-NL", "no", "pl", "pt-BR", "pt-PT", "ro", "ru", "sk",
    "sv", "th", "tr", "uk", "vi", "zh-Hans", "zh-Hant"
  ]);

  for (const [locale, metadata] of Object.entries(localizations)) {
    if (!supportedLocales.has(locale)) {
      console.log(`Skipping unsupported App Store Connect localization: ${locale}`);
      continue;
    }
    const existing = existingMap[locale];
    if (existing) {
      await updateLocalization(token, existing.id, locale, metadata);
    } else {
      await createLocalization(token, versionId, locale, metadata);
    }
    // Pause briefly to respect rate-limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log("✓ Upload and synchronization process complete!");
}

run();
