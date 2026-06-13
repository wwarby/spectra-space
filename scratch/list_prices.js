const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, '..', 'website', 'src', 'locales');
const files = fs.readdirSync(localesDir).filter(f => f.endsWith('.json'));

const results = {};
for (const file of files) {
  const content = JSON.parse(fs.readFileSync(path.join(localesDir, file), 'utf8'));
  results[file.replace('.json', '')] = content.pro_price_localized;
}

console.log(JSON.stringify(results, null, 2));
