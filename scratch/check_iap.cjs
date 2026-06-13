const fs = require('fs');
const https = require('https');
const jwt = require('jsonwebtoken');

const ISSUER_ID = "69a6de6e-53e0-47e3-e053-5b8c7c11a4d1";
const KEY_ID = "H4THVVDRTA";
const PRIVATE_KEY_PATH = "/Users/wwarby/GIT/spectra-space/scripts/AuthKey_H4THVVDRTA.p8";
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

function apiCall(options) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: body ? JSON.parse(body) : null
        });
      });
    });
    req.on('error', (e) => reject(e));
    req.end();
  });
}

async function run() {
  const token = generateJWT();
  console.log("Fetching subscriptions in group 22154678...");
  
  const subRes = await apiCall({
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/subscriptionGroups/22154678/subscriptions`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' }
  });
  console.log("Subscriptions in group:", JSON.stringify(subRes.body, null, 2));
}

run().catch(console.error);
