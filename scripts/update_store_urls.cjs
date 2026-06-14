const fs = require('fs');
const https = require('https');
const jwt = require('jsonwebtoken');

const ISSUER_ID = "69a6de6e-53e0-47e3-e053-5b8c7c11a4d1";
const KEY_ID = "H4THVVDRTA";
const PRIVATE_KEY_PATH = require('path').join(__dirname, '../private_keys/AuthKey_H4THVVDRTA.p8');
const APP_STORE_APP_ID = "6779937344";

const targetSupportUrl = "https://spectraspace.app/support";
const targetMarketingUrl = "https://spectraspace.app";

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

async function updateLocalizationUrls(token, localizationId, locale) {
  // Map App Store Connect locale identifiers to Next.js route subpaths
  // English routes are fallback baseline roots without prefix
  let localePrefix = '';
  if (locale !== 'en-US' && locale !== 'en-GB' && locale !== 'en-AU' && locale !== 'en-CA') {
    // Standardize App Store Connect locale format to our website locale format
    if (locale === 'zh-Hans') localePrefix = '/zh';
    else if (locale === 'zh-Hant') localePrefix = '/zh';
    else if (locale === 'de-DE') localePrefix = '/de';
    else if (locale === 'fr-FR' || locale === 'fr-CA') localePrefix = '/fr';
    else if (locale === 'pt-BR' || locale === 'pt-PT') localePrefix = '/pt';
    else if (locale === 'nl-NL') localePrefix = '/nl';
    else if (locale === 'es-ES' || locale === 'es-MX') localePrefix = '/es';
    else if (locale === 'ar-SA') localePrefix = '/ar';
    else {
      // Split on dash to get primary ISO code (e.g. 'da' from 'da')
      localePrefix = `/${locale.split('-')[0]}`;
    }
  }

  const localizedSupportUrl = `https://spectraspace.app${localePrefix}/support`;
  const localizedMarketingUrl = localePrefix ? `https://spectraspace.app${localePrefix}` : `https://spectraspace.app`;

  console.log(`Updating URLs for ${locale} (ID: ${localizationId}) to support: ${localizedSupportUrl}, marketing: ${localizedMarketingUrl}...`);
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
        supportUrl: localizedSupportUrl,
        marketingUrl: localizedMarketingUrl
      }
    }
  });

  if (res.statusCode >= 200 && res.statusCode < 300) {
    console.log(`✓ Updated URLs for: ${locale}`);
    return true;
  } else {
    console.error(`✗ Failed to update URLs for ${locale}. Status: ${res.statusCode}`, JSON.stringify(res.body));
    return false;
  }
}

async function run() {
  try {
    const token = generateJWT();
    console.log("[+] JWT Token generated successfully.");

    // 1. Fetch Version ID in PREPARE_FOR_SUBMISSION state
    console.log("[+] Fetching in-flight app version ID...");
    const versionRes = await apiCall({
      hostname: 'api.appstoreconnect.apple.com',
      path: `/v1/apps/${APP_STORE_APP_ID}/appStoreVersions?filter[appStoreState]=PREPARE_FOR_SUBMISSION`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
    });

    if (versionRes.statusCode !== 200 || !versionRes.body.data || versionRes.body.data.length === 0) {
      console.error("[-] No version in PREPARE_FOR_SUBMISSION state found.", versionRes.body);
      return;
    }

    const versionId = versionRes.body.data[0].id;
    console.log(`[+] Found active appStoreVersion ID: ${versionId}`);

    // 2. Fetch all localizations for this version
    console.log("[+] Fetching app store version localizations...");
    const locRes = await apiCall({
      hostname: 'api.appstoreconnect.apple.com',
      path: `/v1/appStoreVersions/${versionId}/appStoreVersionLocalizations?limit=200`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
    });

    if (locRes.statusCode !== 200 || !locRes.body.data) {
      console.error("[-] Failed to fetch localizations.", locRes.body);
      return;
    }

    console.log(`[+] Found ${locRes.body.data.length} localizations to update.`);

    // 3. Update each localization
    for (const loc of locRes.body.data) {
      const locale = loc.attributes.locale;
      const localizationId = loc.id;
      await updateLocalizationUrls(token, localizationId, locale);
      // Small delay to respect rate limit
      await new Promise(r => setTimeout(r, 300));
    }

    console.log("[+] App Store URL updates completed successfully!");
  } catch (err) {
    console.error("[-] Fatal error:", err.message);
  }
}

run();
