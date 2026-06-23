const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');
const jwt = require('jsonwebtoken');

// ==========================================
// CONFIGURATION
// ==========================================
const ISSUER_ID = "69a6de6e-53e0-47e3-e053-5b8c7c11a4d1";
const KEY_ID = "H4THVVDRTA";
const PRIVATE_KEY_PATH = path.join(__dirname, '../private_keys/AuthKey_H4THVVDRTA.p8');
const APP_ID = "6779937344";
const PRODUCT_ID = "com.wwarby.spectraspace.pro_lifetime";

// Map our 60 website/app locale codes to Apple Store Connect territory codes
const localeToTerritory = {
  "en": "USA", "zh": "CHN", "ja": "JPN", "de": "DEU", "fr": "FRA",
  "ko": "KOR", "es": "ESP", "it": "ITA", "pt": "BRA", "ru": "RUS",
  "nl": "NLD", "sv": "SWE", "da": "DNK", "fi": "FIN", "no": "NOR",
  "tr": "TUR", "pl": "POL", "th": "THA", "vi": "VNM", "id": "IDN",
  "ms": "MYS", "el": "GRC", "hu": "HUN", "cs": "CZE", "ro": "ROU",
  "uk": "UKR", "hr": "HRV", "sk": "SVK", "ca": "ESP", "he": "ISR",
  "af": "ZAF", "ar": "SAU", "bg": "BGR", "bn": "IND", "cy": "GBR",
  "et": "EST", "eu": "ESP", "ga": "IRL", "gl": "ESP", "gu": "IND",
  "hi": "IND", "is": "ISL", "kn": "IND", "lb": "LUX", "lt": "LTU",
  "lv": "LVA", "mk": "MKD", "ml": "IND", "mr": "IND", "mt": "MLT",
  "or": "IND", "pa": "IND", "sl": "SVN", "sq": "ALB", "sr": "SRB",
  "sw": "KEN", "ta": "IND", "te": "IND", "tl": "PHL", "ur": "PAK"
};

// Generate JWT token for App Store Connect API
function generateJWT() {
  const privateKey = fs.readFileSync(PRIVATE_KEY_PATH);
  const payload = {
    iss: ISSUER_ID,
    exp: Math.floor(Date.now() / 1000) + 1200, // 20 mins expiry
    aud: 'appstoreconnect-v1'
  };
  
  return jwt.sign(payload, privateKey, {
    algorithm: 'ES256',
    header: {
      alg: 'ES256',
      kid: KEY_ID,
      typ: 'JWT'
    }
  });
}

// HTTPS helper for API request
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

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

// Format price using Intl
function formatPrice(value, currency, locale) {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(value);
  } catch (err) {
    return `${currency} ${value}`;
  }
}

// Main Runner
async function run() {
  try {
    console.log("Generating App Store Connect API Token...");
    const token = generateJWT();
    console.log("Token generated.");

    // 1. Fetch in-app purchases for the app
    console.log(`Fetching in-app purchases for app ${APP_ID}...`);
    const iapOptions = {
      hostname: 'api.appstoreconnect.apple.com',
      path: `/v1/apps/${APP_ID}/inAppPurchasesV2?limit=100`,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    };
    
    const iapRes = await apiCall(iapOptions);
    if (iapRes.statusCode < 200 || iapRes.statusCode >= 300) {
      throw new Error(`Failed to fetch IAPs. Status: ${iapRes.statusCode}, body: ${JSON.stringify(iapRes.body)}`);
    }

    const iaps = iapRes.body.data || [];
    const targetIap = iaps.find(item => item.attributes && item.attributes.productId === PRODUCT_ID);
    if (!targetIap) {
      throw new Error(`In-app purchase ${PRODUCT_ID} not found in App Store Connect.`);
    }

    const internalIapId = targetIap.id;
    console.log(`Found product ${PRODUCT_ID} with internal IAP ID: ${internalIapId}`);

    // 2. Fetch price points including territories
    console.log(`Fetching price points for IAP ${internalIapId}...`);
    const priceOptions = {
      hostname: 'api.appstoreconnect.apple.com',
      path: `/v2/inAppPurchases/${internalIapId}/pricePoints?include=territory&limit=800`,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    };

    const priceRes = await apiCall(priceOptions);
    if (priceRes.statusCode < 200 || priceRes.statusCode >= 300) {
      throw new Error(`Failed to fetch price points. Status: ${priceRes.statusCode}, body: ${JSON.stringify(priceRes.body)}`);
    }

    // 3. Map territory ID -> currency
    const territoryCurrencyMap = {};
    if (priceRes.body.included) {
      for (const item of priceRes.body.included) {
        if (item.type === 'territories' && item.attributes && item.attributes.currency) {
          territoryCurrencyMap[item.id] = item.attributes.currency;
        }
      }
    }

    // 4. Map territory ID -> customerPrice
    const territoryPriceMap = {};
    if (priceRes.body.data) {
      for (const item of priceRes.body.data) {
        const territoryId = item.relationships && item.relationships.territory && item.relationships.territory.data && item.relationships.territory.data.id;
        const currency = territoryCurrencyMap[territoryId];
        const price = item.attributes && item.attributes.customerPrice;
        if (territoryId && currency && price) {
          territoryPriceMap[territoryId] = {
            price: parseFloat(price),
            currency: currency
          };
        }
      }
    }

    console.log(`Mapped price data for ${Object.keys(territoryPriceMap).length} territories.`);

    // 5. Update localizations in website/src/locales and src/locales
    const projectLocalesDir = path.join(__dirname, '../src/locales');
    const websiteLocalesDir = path.join(__dirname, '../website/src/locales');

    const locales = Object.keys(localeToTerritory);

    for (const locale of locales) {
      const territoryCode = localeToTerritory[locale];
      const priceData = territoryPriceMap[territoryCode];
      
      let formattedPrice = "$9.99"; // Fallback to USD 9.99
      if (priceData) {
        formattedPrice = formatPrice(priceData.price, priceData.currency, locale);
      } else {
        console.warn(`⚠️ No pricing found for locale ${locale} (Territory: ${territoryCode}), using USD fallback.`);
      }

      // Update project locales (App)
      const projectLocFile = path.join(projectLocalesDir, `${locale}.json`);
      if (fs.existsSync(projectLocFile)) {
        const data = JSON.parse(fs.readFileSync(projectLocFile, 'utf8'));
        data.pro_price_localized = formattedPrice;
        fs.writeFileSync(projectLocFile, JSON.stringify(data, null, 2) + '\n', 'utf8');
      }

      // Update website locales
      const websiteLocFile = path.join(websiteLocalesDir, `${locale}.json`);
      if (fs.existsSync(websiteLocFile)) {
        const data = JSON.parse(fs.readFileSync(websiteLocFile, 'utf8'));
        data.pro_price_localized = formattedPrice;
        fs.writeFileSync(websiteLocFile, JSON.stringify(data, null, 2) + '\n', 'utf8');
      }
    }

    console.log("Successfully compiled and updated localized prices for all 60 locales.");
  } catch (err) {
    console.error("❌ Error generating localized prices:", err.message);
    process.exit(1);
  }
}

run();
