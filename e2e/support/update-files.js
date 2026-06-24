/**
 * update-files.js
 *
 * Node-side helpers for the autoupdate spec.
 * Extracted from scripts/tests_autoupdate.js — logic unchanged.
 *
 * Exports:
 *   setupMockUpdateFiles()   — writes public/updates/ manifest + tarball
 *   cleanupMockFiles()       — removes the created files
 */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { execSync } from 'child_process';

const updatesDir = path.resolve('public/updates');
const tarPath = path.join(updatesDir, 'SpectraSpace.app.tar.gz');
const manifestPath = path.join(updatesDir, 'latest.json');
const betaManifestPath = path.join(updatesDir, 'latest-beta.json');

export function setupMockUpdateFiles() {
  console.log('Setting up mock update files in public/updates/...');
  if (!fs.existsSync(updatesDir)) {
    fs.mkdirSync(updatesDir, { recursive: true });
  }

  // 1. Write a dummy tarball with valid gzip content to simulate real downloading
  const dummyContent = 'mock update archive content - testing the real network layer download progress';
  const compressedContent = zlib.gzipSync(dummyContent);
  fs.writeFileSync(tarPath, compressedContent);

  // 2. Sign the dummy tarball using Tauri CLI signer if private key is available
  let signature = 'dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVUQzI1a1B3eHBrbUZiVFNYSGZUdTE2bTZrbGpxN1FOQVdHZEhSeElhYmZLOEVyRFl5bEh6bUpQTmFsclNuZkhaTGxabVhleXYya1VmT0FHOHJ5RHVEMm4xYytZdnJBY3cwPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzgyMTYyNzI2CWZpbGU6dGVzdC50eHQKeU8zcTQ3Vlp2bUR1ZWVKc3o3M1BIRzB2akJ4L0owRFduMFhoWlpkV1lBdXluRk5GQmQvZ1lTdHZYZ0FKcG9KQU1NclBDY2I5YXVrTzF6Tjl0Ull5RFE9PQo=';
  const privateKeyPath = 'private_keys/tauri_updater.key';

  if (fs.existsSync(privateKeyPath)) {
    try {
      const privateKey = fs.readFileSync(privateKeyPath, 'utf8').trim();
      const output = execSync(`npx tauri signer sign -p "" "${tarPath}"`, {
        env: {
          ...process.env,
          TAURI_SIGNING_PRIVATE_KEY: privateKey
        },
        encoding: 'utf8'
      });

      const sigPath = `${tarPath}.sig`;
      if (fs.existsSync(sigPath)) {
        signature = fs.readFileSync(sigPath, 'utf8').trim();
        fs.unlinkSync(sigPath);
      } else {
        const lines = output.split('\n');
        const pubSigLineIndex = lines.findIndex((l) => l.includes('Public signature:'));
        if (pubSigLineIndex !== -1 && lines[pubSigLineIndex + 1]) {
          signature = lines[pubSigLineIndex + 1].trim();
        }
      }
    } catch (err) {
      console.error('Warning: Failed to sign dummy updater package in test setup:', err.message);
    }
  }

  // 3. Create the mock manifests
  const manifest = {
    version: '0.1.46',
    notes: 'Functional Test Version 0.1.46 Changelog:\n- Friction-free auto-update test passing\n- Real network layer download progress',
    pub_date: new Date().toISOString(),
    platforms: {
      'darwin-aarch64': {
        signature: signature,
        url: 'http://localhost:1420/updates/SpectraSpace.app.tar.gz'
      },
      'darwin-x86_64': {
        signature: signature,
        url: 'http://localhost:1420/updates/SpectraSpace.app.tar.gz'
      }
    }
  };

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  const betaManifest = {
    ...manifest,
    version: '0.1.46-beta',
    notes: 'Functional Test Version 0.1.46-beta Changelog'
  };
  fs.writeFileSync(betaManifestPath, JSON.stringify(betaManifest, null, 2));
  console.log('✓ Mock update files written successfully.');
}

export function cleanupMockFiles() {
  console.log('Cleaning up mock update files...');
  try {
    if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);
    if (fs.existsSync(manifestPath)) fs.unlinkSync(manifestPath);
    if (fs.existsSync(betaManifestPath)) fs.unlinkSync(betaManifestPath);
    if (fs.existsSync(updatesDir) && fs.readdirSync(updatesDir).length === 0) {
      fs.rmdirSync(updatesDir);
    }
    console.log('✓ Cleanup finished.');
  } catch (err) {
    console.error('✗ Failed to clean up mock update files:', err);
  }
}
