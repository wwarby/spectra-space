import fs from "fs";
import path from "path";
import { execSync } from "child_process";

import zlib from "zlib";

const updatesDir = path.resolve("public/updates");
if (!fs.existsSync(updatesDir)) {
  fs.mkdirSync(updatesDir, { recursive: true });
}

// 1. Read current version from package.json
const packageJsonPath = path.resolve("package.json");
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
const currentVersion = packageJson.version;

// 2. Increment the patch version for the update target
const versionParts = currentVersion.split(".").map(Number);
versionParts[2] += 1;
const nextVersion = versionParts.join(".");

// 3. Create a dummy update tarball with valid gzip content
const tarPath = path.join(updatesDir, "SpectraSpace.app.tar.gz");
const dummyContent = "mock update archive content - testing the real network layer download progress";
fs.writeFileSync(tarPath, zlib.gzipSync(dummyContent));

// 4. Sign the dummy tarball using Tauri CLI signer
let signature = "";
const privateKeyPath = "private_keys/tauri_updater.key";

if (fs.existsSync(privateKeyPath)) {
  try {
    const privateKey = fs.readFileSync(privateKeyPath, "utf8").trim();
    const output = execSync(`npx tauri signer sign -p "" "${tarPath}"`, {
      env: {
        ...process.env,
        TAURI_SIGNING_PRIVATE_KEY: privateKey
      },
      encoding: "utf8"
    });

    const sigPath = `${tarPath}.sig`;
    if (fs.existsSync(sigPath)) {
      signature = fs.readFileSync(sigPath, "utf8").trim();
      fs.unlinkSync(sigPath);
    } else {
      const lines = output.split("\n");
      const pubSigLineIndex = lines.findIndex((l) => l.includes("Public signature:"));
      if (pubSigLineIndex !== -1 && lines[pubSigLineIndex + 1]) {
        signature = lines[pubSigLineIndex + 1].trim();
      }
    }
    console.log("✓ Successfully signed the update package.");
  } catch (err) {
    console.error("✗ Failed to sign updater package using private key:", err.message);
  }
} else {
  console.log("⚠️ Warning: private_keys/tauri_updater.key not found. Generating unsigned/mock signature.");
  signature = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVUQzI1a1B3eHBrbUZiVFNYSGZUdTE2bTZrbGpxN1FOQVdHZEhSeElhYmZLOEVyRFl5bEh6bUpQTmFsclNuZkhaTGxabVhleXYya1VmT0FHOHJ5RHVEMm4xYytZdnJBY3cwPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzgyMTYyNzI2CWZpbGU6dGVzdC50eHQKeU8zcTQ3Vlp2bUR1ZWVKc3o3M1BIRzB2akJ4L0owRFduMFhoWlpkV1lBdXluRk5GQmQvZ1lTdHZYZ0FKcG9KQU1NclBDY2I5YXVrTzF6Tjl0Ull5RFE9PQo=";
}

// 5. Create mock manifests
const manifest = {
  version: nextVersion,
  notes: `SpectraSpace Release v${nextVersion} (Local Dev Mock)\n- Friction-free auto-update test passing\n- Real network layer download progress`,
  pub_date: new Date().toISOString(),
  platforms: {
    "darwin-aarch64": {
      signature: signature,
      url: `http://localhost:1420/updates/SpectraSpace.app.tar.gz`
    },
    "darwin-x86_64": {
      signature: signature,
      url: `http://localhost:1420/updates/SpectraSpace.app.tar.gz`
    }
  }
};

fs.writeFileSync(path.join(updatesDir, "latest.json"), JSON.stringify(manifest, null, 2));

const betaManifest = {
  ...manifest,
  version: `${nextVersion}-beta`,
  notes: `SpectraSpace Release v${nextVersion}-beta (Local Dev Mock)`
};
fs.writeFileSync(path.join(updatesDir, "latest-beta.json"), JSON.stringify(betaManifest, null, 2));

console.log(`✓ Generated:
  - public/updates/latest.json
  - public/updates/latest-beta.json
  - public/updates/SpectraSpace.app.tar.gz
`);
