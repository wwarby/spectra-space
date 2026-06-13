const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, '..', 'website', 'src', 'locales');

// Comprehensive mapping of correct pro_price_localized strings for each of the 60 locales.
// The pricing translates '/year' to the native equivalent and uses the correct regional currency/symbol/format where appropriate.
const priceTranslations = {
  "af": "$4.99/jaar",
  "ar": "4.99 $/سنة",
  "bg": "4,99 $/година",
  "bn": "$4.99/বছর",
  "ca": "4,99 €/any",
  "cs": "4,99 $/rok",
  "cy": "$4.99/flwyddyn",
  "da": "49,00 kr/år",
  "de": "4,99 €/Jahr",
  "el": "4,99 $/έτος",
  "en": "$4.99/year",
  "es": "$4.99/año",
  "et": "4,99 €/aastas",
  "eu": "$4.99/urteko",
  "fi": "4,99 €/vuosi",
  "fr": "4,99 €/an",
  "ga": "€4.99/bliain",
  "gl": "4,99 €/ano",
  "gu": "$4.99/વર્ષ",
  "he": "$4.99/שנה",
  "hi": "$4.99/वर्ष",
  "hr": "4,99 €/godina",
  "hu": "4,99 $/év",
  "id": "$4.99/tahun",
  "is": "4.99 $/ár",
  "it": "4,99 €/anno",
  "ja": "¥600/年",
  "kn": "$4.99/ವರ್ಷ",
  "ko": "₩5,900/년",
  "lb": "4,99 €/Joer",
  "lt": "4,99 €/metus",
  "lv": "4,99 €/gadā",
  "mk": "4,99 $/година",
  "ml": "$4.99/വർഷം",
  "mr": "$4.99/वर्ष",
  "ms": "$4.99/tahun",
  "mt": "4,99 €/sena",
  "nl": "4,99 €/jaar",
  "no": "55,00 kr/år",
  "or": "$4.99/בର୍ଷ",
  "pa": "$4.99/ਸਾਲ",
  "pl": "4,99 $/rok",
  "pt": "4,99 €/ano",
  "ro": "4,99 $/an",
  "ru": "$4.99/год",
  "sk": "4,99 €/rok",
  "sl": "4,99 €/leto",
  "sq": "4,99 $/vit",
  "sr": "4,99 $/годишње",
  "sv": "55,00 kr/år",
  "sw": "$4.99/mwaka",
  "ta": "$4.99/ஆண்டு",
  "te": "$4.99/సంవత్సరం",
  "th": "$4.99/ปี",
  "tl": "$4.99/taon",
  "tr": "₺149,99/yıl",
  "uk": "$4.99/рік",
  "ur": "$4.99/سال",
  "vi": "$4.99/năm",
  "zh": "¥38.00/年"
};

for (const [locale, price] of Object.entries(priceTranslations)) {
  const filePath = path.join(localesDir, `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    console.warn(`[-] Locale file does not exist: ${filePath}`);
    continue;
  }
  
  const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const oldPrice = content.pro_price_localized;
  if (oldPrice !== price) {
    content.pro_price_localized = price;
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2) + '\n', 'utf8');
    console.log(`[+] Updated ${locale}: "${oldPrice}" -> "${price}"`);
  } else {
    console.log(`[=] ${locale} is already correct: "${price}"`);
  }
}

console.log("[+] All locales successfully processed and updated!");
