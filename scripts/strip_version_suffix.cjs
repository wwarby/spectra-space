const fs = require('fs');
const path = require('path');

const pkgPath = path.resolve('package.json');
const tauriPath = path.resolve('src-tauri/tauri.conf.json');
const cargoPath = path.resolve('src-tauri/Cargo.toml');

if (!fs.existsSync(pkgPath) || !fs.existsSync(tauriPath) || !fs.existsSync(cargoPath)) {
  console.error("Error: Required configuration files not found.");
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const tauri = JSON.parse(fs.readFileSync(tauriPath, 'utf8'));
let cargo = fs.readFileSync(cargoPath, 'utf8');

const originalVersion = pkg.version;
const strippedVersion = originalVersion.split('-')[0];

if (originalVersion !== strippedVersion) {
  console.log(`[strip_version] Stripping suffix: ${originalVersion} -> ${strippedVersion}`);
  
  pkg.version = strippedVersion;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  
  tauri.version = strippedVersion;
  fs.writeFileSync(tauriPath, JSON.stringify(tauri, null, 2) + '\n', 'utf8');
  
  // Replace in Cargo.toml package section
  let inPackage = false;
  const cargoLines = cargo.split('\n');
  for (let i = 0; i < cargoLines.length; i++) {
    const line = cargoLines[i].trim();
    if (line === '[package]') {
      inPackage = true;
    } else if (line.startsWith('[') && line !== '[package]') {
      inPackage = false;
    }
    if (inPackage && line.startsWith('version =')) {
      cargoLines[i] = `version = "${strippedVersion}"`;
      break;
    }
  }
  fs.writeFileSync(cargoPath, cargoLines.join('\n'), 'utf8');
  
  // Ensure scratch/ exists and write backup
  const scratchDir = path.resolve('scratch');
  if (!fs.existsSync(scratchDir)) {
    fs.mkdirSync(scratchDir);
  }
  fs.writeFileSync(path.join(scratchDir, 'version_backup.json'), JSON.stringify({ originalVersion, strippedVersion }), 'utf8');
} else {
  console.log("[strip_version] No suffix found. Version remains: " + originalVersion);
}
