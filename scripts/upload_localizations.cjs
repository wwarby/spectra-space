const fs = require('fs');
const crypto = require('crypto');
const https = require('https');
const jwt = require('jsonwebtoken');

// ==========================================
// CONFIGURATION
// ==========================================
const ISSUER_ID = "69a6de6e-53e0-47e3-e053-5b8c7c11a4d1"; // Found in App Store Connect -> Users & Access -> Integrations
const KEY_ID = "H4THVVDRTA";       // Found on the same page next to the downloaded .p8 key
const PRIVATE_KEY_PATH = require('path').join(__dirname, '../private_keys/AuthKey_H4THVVDRTA.p8'); // Path to the downloaded .p8 private key file
const IAP_INTERNAL_ID = "6782613725"; // Retrieve this from the URL when viewing your in-app purchase page in App Store Connect

// Subscription Name & Localized Descriptions Map
// Shortened descriptions to comply with Apple's 55-character limit for subscriptions!
const localizations = {
  "en-US": {
    name: "SpectraSpace Pro",
    description: "Scan custom folders and analyze your entire hard drive."
  },
  "zh-Hans": {
    name: "SpectraSpace 专业版",
    description: "扫描自定义文件夹并分析您的整个硬盘。"
  },
  "ja": {
    name: "SpectraSpace プロ版",
    description: "カスタムフォルダのスキャンとハードドライブ全体の分析。"
  },
  "de-DE": {
    name: "SpectraSpace Pro",
    description: "Eigene Ordner scannen & gesamte Festplatte analysieren"
  },
  "fr-FR": {
    name: "SpectraSpace Pro",
    description: "Analysez des dossiers précis et tout le disque dur."
  },
  "ko": {
    name: "SpectraSpace Pro",
    description: "사용자 지정 폴더 스캔 및 전체 하드 드라이브 분석."
  },
  "es-ES": {
    name: "SpectraSpace Pro",
    description: "Escanea carpetas y analiza todo el disco duro."
  },
  "it": {
    name: "SpectraSpace Pro",
    description: "Scansiona cartelle e analizza l'intero disco fisso."
  },
  "pt-BR": {
    name: "SpectraSpace Pro",
    description: "Escaneie pastas e analise todo o disco rígido."
  },
  "ru": {
    name: "SpectraSpace Pro",
    description: "Сканирование папок и анализ всего жесткого диска."
  },
  "nl-NL": {
    name: "SpectraSpace Pro",
    description: "Scan aangepaste mappen en analyseer je harde schijf."
  },
  "sv": {
    name: "SpectraSpace Pro",
    description: "Skanna valda mappar och analysera hela hårddisken."
  },
  "ar-SA": {
    name: "SpectraSpace Pro",
    description: "امسح المجلدات المخصصة وحلل القرص الصلب بالكامل."
  },
  "da": {
    name: "SpectraSpace Pro",
    description: "Scan valgte mapper, og analyser hele harddisken."
  },
  "fi": {
    name: "SpectraSpace Pro",
    description: "Skannaa valitut kansiot ja analysoi koko kiintolevy."
  },
  "no": {
    name: "SpectraSpace Pro",
    description: "Skann valgte mapper og analyser hele harddisken."
  },
  "tr": {
    name: "SpectraSpace Pro",
    description: "Özel klasörleri tara ve tüm sabit sürücüyü analiz et."
  },
  "pl": {
    name: "SpectraSpace Pro",
    description: "Skanuj wybrane foldery i analizuj cały dysk twardy."
  },
  "th": {
    name: "SpectraSpace Pro",
    description: "สแกนโฟลเดอร์ที่กำหนดและวิเคราะห์ฮาร์ดไดรฟ์ทั้งหมด"
  },
  "vi": {
    name: "SpectraSpace Pro",
    description: "Quét thư mục tùy chỉnh và phân tích toàn bộ ổ đĩa."
  },
  "id": {
    name: "SpectraSpace Pro",
    description: "Pindai folder khusus dan analisis seluruh hard drive."
  },
  "ms": {
    name: "SpectraSpace Pro",
    description: "Imbas folder tersuai & analisis keseluruhan pemacu."
  },
  "el": {
    name: "SpectraSpace Pro",
    description: "Σάρωση φακέλων & ανάλυση ολόκληρου του σκληρού δίσκου."
  },
  "hu": {
    name: "SpectraSpace Pro",
    description: "Egyedi mappák és a teljes merevlemez vizsgálata."
  },
  "cs": {
    name: "SpectraSpace Pro",
    description: "Skenujte složky a analyzujte celý pevný disk."
  },
  "ro": {
    name: "SpectraSpace Pro",
    description: "Scanează dosare și analizează întregul hard disk."
  },
  "uk": {
    name: "SpectraSpace Pro",
    description: "Скануйте власні папки та аналізуйте весь жорсткий диск."
  },
  "hr": {
    name: "SpectraSpace Pro",
    description: "Skenirajte mape i analizirajte cijeli tvrdi disk."
  },
  "sk": {
    name: "SpectraSpace Pro",
    description: "Skenujte priečinky a analyzujte celý pevný disk."
  },
  "ca": {
    name: "SpectraSpace Pro",
    description: "Escaneja carpetes i analitza tot el disc dur."
  },
  "he": {
    name: "SpectraSpace Pro",
    description: "סרוק תיקיות מותאמות ונתח את כל הכונн הקשיح."
  },
  "hi": {
    name: "SpectraSpace Pro",
    description: "कस्टम फ़ोल्डर स्कैन करें और पूरी हार्ड ड्राइव जांचें।"
  },
  "bg": {
    name: "SpectraSpace Pro",
    description: "Сканиране на папки и анализ на целия твърд диск."
  },
  "et": {
    name: "SpectraSpace Pro",
    description: "Skanni valitud kauste ja analüüsi kogu kõvaketast."
  },
  "lv": {
    name: "SpectraSpace Pro",
    description: "Skenējiet mapes un analizējiet visu cieto disku."
  },
  "lt": {
    name: "SpectraSpace Pro",
    description: "Nuskaitykite aplankus ir analizuokite visą diską."
  },
  "sl": {
    name: "SpectraSpace Pro",
    description: "Skenirajte mape in analizirajte celoten trdi disk."
  },
  "sr": {
    name: "SpectraSpace Pro",
    description: "Скенирајте фасцикле и анализирајте цео чврсти диск."
  },
  "is": {
    name: "SpectraSpace Pro",
    description: "Skannaðu valdar möppur og greindu allan harða diskinn."
  },
  "ga": {
    name: "SpectraSpace Pro",
    description: "Scanáil fillteáin & anailísigh an tiomántán ar fad."
  },
  "sq": {
    name: "SpectraSpace Pro",
    description: "Skanoni dosjet dhe analizoni të gjithë diskun."
  },
  "mk": {
    name: "SpectraSpace Pro",
    description: "Скенирајте папки и анализирајте го целиот тврд диск."
  },
  "sw": {
    name: "SpectraSpace Pro",
    description: "Chunguza folda maalum na uchanganue diski nzima."
  },
  "cy": {
    name: "SpectraSpace Pro",
    description: "Sganio ffolderi ac anadlu'r ddisg galed gyfan."
  }
};

// Generate App Store Connect API JWT token using jsonwebtoken library
function generateJWT() {
  const privateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
  
  const payload = {
    iss: ISSUER_ID,
    exp: Math.floor(Date.now() / 1000) + 1200, // 20 mins expiry
    aud: 'appstoreconnect-v1'
  };
  
  const token = jwt.sign(payload, privateKey, {
    algorithm: 'ES256',
    header: {
      alg: 'ES256',
      kid: KEY_ID,
      typ: 'JWT'
    }
  });
  
  return token;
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

// Fetch all existing localizations for the IAP
async function getExistingLocalizations(token) {
  const options = {
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v2/inAppPurchases/${IAP_INTERNAL_ID}/inAppPurchaseLocalizations?limit=200`,
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    }
  };

  try {
    const res = await apiCall(options);
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return res.body.data || [];
    } else {
      console.error(`Failed to fetch existing localizations. Status: ${res.statusCode}`, res.body);
      return [];
    }
  } catch (err) {
    console.error('Error fetching existing localizations:', err);
    return [];
  }
}

// Create a localization
async function createLocalization(token, locale, name, description) {
  const options = {
    hostname: 'api.appstoreconnect.apple.com',
    path: '/v1/inAppPurchaseLocalizations',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };

  const body = {
    data: {
      type: "inAppPurchaseLocalizations",
      attributes: {
        name: name,
        description: description,
        locale: locale
      },
      relationships: {
        inAppPurchaseV2: {
          data: {
            type: "inAppPurchases",
            id: IAP_INTERNAL_ID
          }
        }
      }
    }
  };

  const res = await apiCall(options, body);
  if (res.statusCode >= 200 && res.statusCode < 300) {
    console.log(`✓ Successfully CREATED localization for: ${locale}`);
    return true;
  } else {
    console.error(`✗ Failed to CREATE localization for: ${locale}. Status: ${res.statusCode}`);
    console.error(JSON.stringify(res.body));
    return false;
  }
}

// Update a localization
async function updateLocalization(token, id, locale, name, description) {
  const options = {
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/inAppPurchaseLocalizations/${id}`,
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };

  const body = {
    data: {
      type: "inAppPurchaseLocalizations",
      id: id,
      attributes: {
        name: name,
        description: description
      }
    }
  };

  const res = await apiCall(options, body);
  if (res.statusCode >= 200 && res.statusCode < 300) {
    console.log(`✓ Successfully UPDATED localization for: ${locale}`);
    return true;
  } else {
    console.error(`✗ Failed to UPDATE localization for: ${locale}. Status: ${res.statusCode}`);
    console.error(JSON.stringify(res.body));
    return false;
  }
}

// Main Runner
async function run() {
  console.log("Generating App Store Connect API Token...");
  const token = generateJWT();
  console.log("Token generated.");

  console.log("Fetching existing localizations to check for duplicates...");
  const existing = await getExistingLocalizations(token);
  console.log(`Found ${existing.length} existing localizations.`);

  // Map locale -> ID
  const localeMap = {};
  for (const item of existing) {
    if (item.attributes && item.attributes.locale) {
      localeMap[item.attributes.locale] = item.id;
    }
  }

  const supportedLocales = new Set([
    "ar-SA", "ca", "cs", "da", "de-DE", "el", "en-AU", "en-CA", "en-GB", "en-US",
    "es-ES", "es-MX", "fi", "fr-CA", "fr-FR", "he", "hi", "hr", "hu", "id", "it",
    "ja", "ko", "ms", "nl-NL", "no", "pl", "pt-BR", "pt-PT", "ro", "ru", "sk",
    "sv", "th", "tr", "uk", "vi", "zh-Hans", "zh-Hant"
  ]);

  for (const [locale, data] of Object.entries(localizations)) {
    if (!supportedLocales.has(locale)) {
      console.log(`Skipping unsupported IAP localization locale: ${locale}`);
      continue;
    }

    // Validate length of description
    if (data.description.length > 55) {
      console.warn(`⚠️ Warning: Description for locale ${locale} is ${data.description.length} chars (exceeds 55): "${data.description}"`);
    }

    const existingId = localeMap[locale];
    if (existingId) {
      console.log(`Updating ${locale} (Existing ID: ${existingId})...`);
      await updateLocalization(token, existingId, locale, data.name, data.description);
    } else {
      console.log(`Creating ${locale}...`);
      await createLocalization(token, locale, data.name, data.description);
    }

    // Pause briefly to respect Apple's API rate limits
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log("Localization upload sequence finished.");
}

run();
