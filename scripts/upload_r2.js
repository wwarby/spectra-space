import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// Read configuration from environment variables
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME;
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;

if (!R2_BUCKET_NAME || !R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
  console.error("Error: Missing required Cloudflare R2 environment variables.");
  console.error("Please ensure the following are set:");
  console.error("  - R2_BUCKET_NAME");
  console.error("  - R2_ACCOUNT_ID");
  console.error("  - R2_ACCESS_KEY_ID");
  console.error("  - R2_SECRET_ACCESS_KEY");
  process.exit(1);
}

// Read version from package.json
const packageJsonPath = path.resolve("package.json");
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
const version = packageJson.version;

const dmgFileName = `SpectraSpace_${version}.dmg`;
const dmgPath = path.join("src-tauri/target/release/bundle/dmg", dmgFileName);

if (!fs.existsSync(dmgPath)) {
  console.error(`Error: Packaged DMG file not found at: ${dmgPath}`);
  console.error("Please run the build/packaging script first.");
  process.exit(1);
}

console.log(`Found packaged DMG at: ${dmgPath}`);

// Initialize S3 client for Cloudflare R2
const s3 = new S3Client({
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  region: "auto",
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

async function uploadFile(filePath, destinationKey, contentType) {
  console.log(`Uploading ${filePath} to R2 bucket ${R2_BUCKET_NAME} as key: ${destinationKey}...`);
  const fileStream = fs.createReadStream(filePath);
  
  const uploadParams = {
    Bucket: R2_BUCKET_NAME,
    Key: destinationKey,
    Body: fileStream,
    ContentType: contentType,
  };

  try {
    await s3.send(new PutObjectCommand(uploadParams));
    console.log(`✓ Successfully uploaded: ${destinationKey}`);
  } catch (err) {
    console.error(`✗ Failed to upload ${destinationKey}:`, err);
    throw err;
  }
}

const isBeta = process.argv.includes("--beta");

async function main() {
  try {
    const suffix = (isBeta && !version.endsWith("-beta")) ? "-beta" : "";

    // 1. Generate DMG SHA-256 checksum file
    console.log("Generating SHA-256 checksum for DMG...");
    const fileBuffer = fs.readFileSync(dmgPath);
    const hash = crypto.createHash("sha256").update(fileBuffer).digest("hex");
    const sha256Content = `${hash}  ${dmgFileName}\n`;
    const sha256Path = `${dmgPath}.sha256`;
    fs.writeFileSync(sha256Path, sha256Content);
    console.log(`✓ Checksum generated: ${sha256Path}`);

    // 2. Locate and verify updater artifacts
    const updaterTarPath = "src-tauri/target/release/bundle/macos/SpectraSpace.app.tar.gz";
    const updaterSigPath = "src-tauri/target/release/bundle/macos/SpectraSpace.app.tar.gz.sig";

    let hasUpdater = false;
    if (fs.existsSync(updaterTarPath) && fs.existsSync(updaterSigPath)) {
      console.log(`Found updater artifacts at: ${updaterTarPath}`);
      hasUpdater = true;
    } else {
      console.log("⚠️ Updater artifacts not found. Skipping updater publication.");
    }

    // 3. Upload versioned assets
    const versionedDmgKey = `releases/v${version}${suffix}/SpectraSpace.dmg`;
    const versionedShaKey = `releases/v${version}${suffix}/SpectraSpace.dmg.sha256`;
    await uploadFile(dmgPath, versionedDmgKey, "application/x-apple-diskimage");
    await uploadFile(sha256Path, versionedShaKey, "text/plain");

    if (hasUpdater) {
      const versionedTarKey = `releases/v${version}${suffix}/SpectraSpace.app.tar.gz`;
      await uploadFile(updaterTarPath, versionedTarKey, "application/gzip");
    }

    // 4. Upload latest assets
    const latestDmgKey = isBeta ? "releases/latest-beta/SpectraSpace.dmg" : "releases/latest/SpectraSpace.dmg";
    const latestShaKey = isBeta ? "releases/latest-beta/SpectraSpace.dmg.sha256" : "releases/latest/SpectraSpace.dmg.sha256";
    await uploadFile(dmgPath, latestDmgKey, "application/x-apple-diskimage");
    await uploadFile(sha256Path, latestShaKey, "text/plain");

    if (hasUpdater) {
      const latestTarKey = isBeta ? "releases/latest-beta/SpectraSpace.app.tar.gz" : "releases/latest/SpectraSpace.app.tar.gz";
      await uploadFile(updaterTarPath, latestTarKey, "application/gzip");

      // 5. Generate and upload updater JSON manifest
      console.log("Generating updater manifest JSON...");
      const sigContent = fs.readFileSync(updaterSigPath, "utf8").trim();
      const downloadUrl = `https://download.spectraspace.app/releases/v${version}${suffix}/SpectraSpace.app.tar.gz`;

      const manifest = {
        version: `${version}${suffix}`,
        notes: `SpectraSpace Release v${version}${suffix}`,
        pub_date: new Date().toISOString(),
        platforms: {
          "darwin-aarch64": {
            signature: sigContent,
            url: downloadUrl
          },
          "darwin-x86_64": {
            signature: sigContent,
            url: downloadUrl
          }
        }
      };

      const manifestPath = path.resolve(`src-tauri/target/release/bundle/macos/latest${suffix}.json`);
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

      const manifestKey = isBeta ? "releases/latest-beta.json" : "releases/latest.json";
      await uploadFile(manifestPath, manifestKey, "application/json");

      // Clean up local temp manifest
      if (fs.existsSync(manifestPath)) {
        fs.unlinkSync(manifestPath);
      }
    }

    // Clean up temporary local checksum file
    if (fs.existsSync(sha256Path)) {
      fs.unlinkSync(sha256Path);
    }

    console.log("\n==================================================");
    console.log(`🎉 Cloudflare R2 DMG & Updater ${isBeta ? "BETA " : ""}assets uploaded successfully!`);
    console.log(`- DMG Versioned: https://download.spectraspace.app/releases/v${version}${suffix}/SpectraSpace.dmg`);
    console.log(`- DMG Latest:    https://download.spectraspace.app/releases/latest${suffix}/SpectraSpace.dmg`);
    if (hasUpdater) {
      console.log(`- Tar Versioned: https://download.spectraspace.app/releases/v${version}${suffix}/SpectraSpace.app.tar.gz`);
      console.log(`- Manifest JSON: https://download.spectraspace.app/releases/latest${suffix === "-beta" ? "-beta" : ""}.json`);
    }
    console.log("==================================================");
  } catch (err) {
    console.error("Fatal: R2 upload process failed.", err);
    process.exit(1);
  }
}

main();
