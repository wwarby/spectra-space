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
const SUBSCRIPTION_INTERNAL_ID = "6779937606"; // Retrieve this from the URL when viewing your subscription page in App Store Connect

// Subscription Name & Localized Descriptions Map
// Shortened descriptions to comply with Apple's 55-character limit for subscriptions!
const localizations = {
  "en-US": {
    name: "SpectraSpace Pro",
    description: "Unlock custom folder selection & drive scans."
  },
  "zh-Hans": {
    name: "SpectraSpace 专业版",
    description: "解锁自定义文件夹选择和全盘扫描。"
  },
  "ja": {
    name: "SpectraSpace プロ版",
    description: "カスタムフォルダの選択と全体スキャンを解除。"
  },
  "de-DE": {
    name: "SpectraSpace Pro",
    description: "Eigene Ordnerauswahl & Festplatten-Scan."
  },
  "fr-FR": {
    name: "SpectraSpace Pro",
    description: "Dossier personnalisé & analyse de disque."
  },
  "ko": {
    name: "SpectraSpace Pro",
    description: "사용자 지정 폴더 선택 및 드라이브 스캔."
  },
  "es-ES": {
    name: "SpectraSpace Pro",
    description: "Selección de carpetas y escaneo de disco."
  },
  "it": {
    name: "SpectraSpace Pro",
    description: "Selezione cartelle e scansione del disco."
  },
  "pt-BR": {
    name: "SpectraSpace Pro",
    description: "Seleção de pastas e varredura do disco."
  },
  "ru": {
    name: "SpectraSpace Pro",
    description: "Выбор папок и сканирование всего диска."
  },
  "nl-NL": {
    name: "SpectraSpace Pro",
    description: "Aangepaste mapselectie & schijfscans."
  },
  "sv": {
    name: "SpectraSpace Pro",
    description: "Anpassat mappval och skanning av disk."
  },
  "ar-SA": {
    name: "SpectraSpace Pro",
    description: "افتح تحديد المجلدات المخصصة ومسح القرص."
  },
  "da": {
    name: "SpectraSpace Pro",
    description: "Brugerdefineret mappevalg & diskscanning."
  },
  "fi": {
    name: "SpectraSpace Pro",
    description: "Mukautettu kansion valinta ja levyn skannaus."
  },
  "no": {
    name: "SpectraSpace Pro",
    description: "Tilpasset mappevalg og skanning av disk."
  },
  "tr": {
    name: "SpectraSpace Pro",
    description: "Özel klasör seçimi ve disk tarama."
  },
  "pl": {
    name: "SpectraSpace Pro",
    description: "Wybór folderów i skanowanie dysku."
  },
  "th": {
    name: "SpectraSpace Pro",
    description: "เลือกโฟลเดอร์และการสแกนฮาร์ดไดรฟ์"
  },
  "vi": {
    name: "SpectraSpace Pro",
    description: "Chọn thư mục tùy chỉnh & quét ổ đĩa."
  },
  "id": {
    name: "SpectraSpace Pro",
    description: "Pilihan folder khusus & pemindaian drive."
  },
  "ms": {
    name: "SpectraSpace Pro",
    description: "Pilihan folder tersuai & imbasan pemacu."
  },
  "el": {
    name: "SpectraSpace Pro",
    description: "Επιλογή φακέλων & σάρωση ολόκληρου δίσκου."
  },
  "hu": {
    name: "SpectraSpace Pro",
    description: "Egyedi mappaválasztás és lemezszkennelés."
  },
  "cs": {
    name: "SpectraSpace Pro",
    description: "Výběr složek a skenování celého disku."
  },
  "ro": {
    name: "SpectraSpace Pro",
    description: "Selecție dosare & scanare completă disc."
  },
  "uk": {
    name: "SpectraSpace Pro",
    description: "Вибір власних папок та сканування диска."
  },
  "hr": {
    name: "SpectraSpace Pro",
    description: "Prilagođeni odabir mapa i skeniranje diska."
  },
  "sk": {
    name: "SpectraSpace Pro",
    description: "Výber priečinkov a skenovanie celého disku."
  },
  "ca": {
    name: "SpectraSpace Pro",
    description: "Selecció de carpetes i escaneig de disc."
  },
  "he": {
    name: "SpectraSpace Pro",
    description: "בחירת תיקיות מותаמות וסריקת דיסק."
  },
  "hi": {
    name: "SpectraSpace Pro",
    description: "कस्टम फ़ोल्डर चयन और ड्राइव स्कैनिंग।"
  },
  "bg": {
    name: "SpectraSpace Pro",
    description: "Избор на папки и сканиране на целия диск."
  },
  "et": {
    name: "SpectraSpace Pro",
    description: "Kohandatud kaustade valik ja skannimine."
  },
  "lv": {
    name: "SpectraSpace Pro",
    description: "Pielāgotu mapju izvēle og diska skenēšana."
  },
  "lt": {
    name: "SpectraSpace Pro",
    description: "Pasirinktinių aplankų ir disko skenavimas."
  },
  "sl": {
    name: "SpectraSpace Pro",
    description: "Izbira map in skeniranje celotnega pogona."
  },
  "sr": {
    name: "SpectraSpace Pro",
    description: "Одабир фасцикли и скенирање целог диска."
  },
  "is": {
    name: "SpectraSpace Pro",
    description: "Sérsniðið möppuval og skönnun á diski."
  },
  "ga": {
    name: "SpectraSpace Pro",
    description: "Roghnhú fillteán & scanadh diosca iomlán."
  },
  "sq": {
    name: "SpectraSpace Pro",
    description: "Zgjedhja e dosjeve dhe skanimi i diskut."
  },
  "mk": {
    name: "SpectraSpace Pro",
    description: "Избор на папки и скенирање на целиот диск."
  },
  "sw": {
    name: "SpectraSpace Pro",
    description: "Uteuzi wa folda na ukaguzi wa diski nzima."
  },
  "cy": {
    name: "SpectraSpace Pro",
    description: "Dewis ffolderi personol a sganio disg."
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

// Fetch all existing localizations for the subscription
async function getExistingLocalizations(token) {
  const options = {
    hostname: 'api.appstoreconnect.apple.com',
    path: `/v1/subscriptions/${SUBSCRIPTION_INTERNAL_ID}/subscriptionLocalizations?limit=200`,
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
    path: '/v1/subscriptionLocalizations',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };

  const body = {
    data: {
      type: "subscriptionLocalizations",
      attributes: {
        name: name,
        description: description,
        locale: locale
      },
      relationships: {
        subscription: {
          data: {
            type: "subscriptions",
            id: SUBSCRIPTION_INTERNAL_ID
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
    path: `/v1/subscriptionLocalizations/${id}`,
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };

  const body = {
    data: {
      type: "subscriptionLocalizations",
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

  for (const [locale, data] of Object.entries(localizations)) {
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
