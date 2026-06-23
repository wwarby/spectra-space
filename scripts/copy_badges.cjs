const fs = require('fs');
const path = require('path');

const BADGES_SRC_DIR = '/Users/wwarby/Desktop/Download-on-the-Mac-App-Store';
const BADGES_DEST_DIR = path.join(__dirname, '../website/public/badges/app-store');

// Create destination directory if it doesn't exist
if (!fs.existsSync(BADGES_DEST_DIR)) {
  fs.mkdirSync(BADGES_DEST_DIR, { recursive: true });
}

// 60 supported locales mapped to folders under Download-on-the-Mac-App-Store
const mapping = {
  'af': 'US',
  'ar': 'AR',
  'bg': 'BG',
  'bn': 'IN-BN',
  'ca': 'CAES',
  'cs': 'CZ',
  'cy': 'US',
  'da': 'DK',
  'de': 'DE',
  'el': 'GR',
  'en': 'US',
  'es': 'ES',
  'et': 'EE',
  'eu': 'US',
  'fi': 'FI',
  'fr': 'FR',
  'ga': 'US',
  'gl': 'US',
  'gu': 'IN-GU',
  'he': 'HB',
  'hi': 'IN',
  'hr': 'HR',
  'hu': 'HU',
  'id': 'ID',
  'is': 'US',
  'it': 'IT',
  'ja': 'JP',
  'kn': 'IN-KN',
  'ko': 'KR',
  'lb': 'US',
  'lt': 'LT',
  'lv': 'LV',
  'mk': 'US',
  'ml': 'IN-ML',
  'mr': 'IN-MR',
  'ms': 'MY',
  'mt': 'MT',
  'nl': 'NL',
  'no': 'NO',
  'or': 'IN-OR',
  'pa': 'IN-PA',
  'pl': 'PL',
  'pt': 'PTBR',
  'ro': 'RO',
  'ru': 'RU',
  'sk': 'SK',
  'sl': 'SL-SL',
  'sq': 'US',
  'sr': 'US',
  'sv': 'SE',
  'sw': 'US',
  'ta': 'IN-TA',
  'te': 'IN-TE',
  'th': 'TH',
  'tl': 'PH',
  'tr': 'TR',
  'uk': 'UA',
  'ur': 'IN-UR',
  'vi': 'VN',
  'zh': 'CN(SC)'
};

// Helper function to recursively find the first .svg file inside a directory
function findSvgFile(dir) {
  if (!fs.existsSync(dir)) return null;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Prioritize Black_lockup if it exists
      if (entry.name.toLowerCase().includes('white_lockup')) {
        continue; // Skip white lockup to get the standard black badge
      }
      const found = findSvgFile(fullPath);
      if (found) return found;
    } else if (entry.isFile() && entry.name.endsWith('.svg')) {
      return fullPath;
    }
  }
  return null;
}

// Copy badges
Object.entries(mapping).forEach(([locale, folderName]) => {
  const folderPath = path.join(BADGES_SRC_DIR, folderName);
  const svgPath = findSvgFile(folderPath);

  if (svgPath) {
    const destPath = path.join(BADGES_DEST_DIR, `${locale}.svg`);
    fs.copyFileSync(svgPath, destPath);
    console.log(`[+] Copied badge for '${locale}' from folder '${folderName}'`);
  } else {
    console.error(`[-] No SVG found for locale '${locale}' in folder '${folderName}'`);
  }
});

console.log('[*] All localized App Store badges processed.');
