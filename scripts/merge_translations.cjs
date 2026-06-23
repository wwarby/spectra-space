const fs = require('fs');
const path = require('path');

// Target directories
const APP_LOCALES_DIR = path.join(__dirname, '../src/locales');
const WEBSITE_LOCALES_DIR = path.join(__dirname, '../website/src/locales');

/**
 * Merges keys into a translation JSON file.
 * @param {string} filePath Absolute path to the locale file
 * @param {Object} keys Object containing keys and values to merge
 */
function mergeLocale(filePath, keys) {
  if (!fs.existsSync(filePath)) {
    console.error(`[-] File does not exist: ${filePath}`);
    return;
  }
  
  try {
    const rawContent = fs.readFileSync(filePath, 'utf8');
    const dict = JSON.parse(rawContent);
    
    // Remove deleted keys
    if (dict.table_price_pro_mobile_localized !== undefined) {
      delete dict.table_price_pro_mobile_localized;
    }
    
    // Update/Add keys
    Object.assign(dict, keys);
    
    // Write back
    fs.writeFileSync(filePath, JSON.stringify(dict, null, 2) + '\n', 'utf8');
    console.log(`[+] Successfully merged keys into ${path.basename(filePath)}`);
  } catch (err) {
    console.error(`[-] Error processing ${filePath}:`, err);
  }
}

// Export functions for script/subagent use
module.exports = {
  APP_LOCALES_DIR,
  WEBSITE_LOCALES_DIR,
  mergeLocale
};

// If run directly, allow merging via JSON file or arguments
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length < 3) {
    console.log('Usage: node merge_translations.cjs [app|website] [lang] [json_string_of_keys]');
    process.exit(1);
  }
  
  const type = args[0];
  const lang = args[1];
  let keys;
  try {
    keys = JSON.parse(args[2]);
  } catch (err) {
    console.error('Invalid JSON string of keys');
    process.exit(1);
  }
  
  const dir = type === 'app' ? APP_LOCALES_DIR : WEBSITE_LOCALES_DIR;
  const filePath = path.join(dir, `${lang}.json`);
  mergeLocale(filePath, keys);
}
