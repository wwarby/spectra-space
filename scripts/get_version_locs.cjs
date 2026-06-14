const fs = require('fs');
const https = require('https');
const jwt = require('jsonwebtoken');

const ISSUER_ID = "69a6de6e-53e0-47e3-e053-5b8c7c11a4d1";
const KEY_ID = "H4THVVDRTA";
const PRIVATE_KEY_PATH = require('path').join(__dirname, '../private_keys/AuthKey_H4THVVDRTA.p8');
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

async function run() {
  const token = generateJWT();
  
  // Find inflight version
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

  // Fetch localizations
  const locRes = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/appStoreVersions/${versionId}/appStoreVersionLocalizations?limit=200`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
  });

  if (locRes.statusCode === 200 && locRes.body.data) {
    console.log(`Found ${locRes.body.data.length} existing version localizations:`);
    for (const loc of locRes.body.data) {
      console.log(`- ${loc.attributes.locale} (ID: ${loc.id})`);
    }
  } else {
    console.error("Failed to fetch localizations", locRes.statusCode, locRes.body);
  }
}

run();
