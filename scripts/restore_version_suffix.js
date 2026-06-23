const fs = require('fs');
const path = require('path');

const backupPath = path.resolve('scratch/version_backup.json');
if (!fs.existsSync(backupPath)) {
  console.log("[restore_version] No backup found. Nothing to restore.");
  process.exit(0);
}

const { originalVersion, strippedVersion } = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
fs.unlinkSync(backupPath);

const pkgPath = path.resolve('package.json');
const tauriPath = path.resolve('src-tauri/tauri.conf.json');
const cargoPath = path.resolve('src-tauri/Cargo.toml');

if (!fs.existsSync(pkgPath) || !fs.existsSync(tauriPath) || !fs.existsSync(cargoPath)) {
  console.error("Error: Required configuration files not found for restoration.");
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const tauri = JSON.parse(fs.readFileSync(tauriPath, 'utf8'));
let cargo = fs.readFileSync(cargoPath, 'utf8');

if (pkg.version === strippedVersion) {
  console.log(`[restore_version] Restoring suffix: ${strippedVersion} -> ${originalVersion}`);
  
  pkg.version = originalVersion;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  
  tauri.version = originalVersion;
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
      cargoLines[i] = `version = "${originalVersion}"`;
      break;
    }
  }
  fs.writeFileSync(cargoPath, cargoLines.join('\n'), 'utf8');
} else {
  console.warn(`[restore_version] Warning: Current package version (${pkg.version}) does not match expected stripped version (${strippedVersion}). Restoring skipped.`);
}
