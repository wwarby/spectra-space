import fs from "fs";
import path from "path";

// Load .env manually if it exists
try {
  const envPath = path.resolve(".env");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");
    for (const line of envContent.split("\n")) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
      if (match) {
        const key = match[1];
        let val = match[2].trim();
        if (val.startsWith('"') && val.endsWith('"')) {
          val = val.substring(1, val.length - 1);
        } else if (val.startsWith("'") && val.endsWith("'")) {
          val = val.substring(1, val.length - 1);
        }
        process.env[key] = val;
      }
    }
  }
} catch (e) {
  // Ignore
}

const CLOUDFLARE_TOKEN = process.env.CLOUDFLARE_API_TOKEN || "cfut_d6r5hixQCWBQU3DsSiUSsrt4fYyHMCbnAogTFQxCdc797595";
const CLOUDFLARE_ACCOUNT_ID = process.env.R2_ACCOUNT_ID || "451c9355a2cd8eda0968da3a18b73927";
const DOMAIN = "spectraspace.app";
const BUCKET_NAME = "spectra-space-downloads";

async function getZoneId(domain) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/zones?name=${domain}`, {
    headers: { Authorization: `Bearer ${CLOUDFLARE_TOKEN}` }
  });
  const data = await res.json();
  if (!data.success || data.result.length === 0) {
    throw new Error(`Failed to find Cloudflare zone ID for ${domain}`);
  }
  return data.result[0].id;
}

async function run() {
  console.log("==================================================");
  console.log("📦 Initializing Cloudflare R2 Bucket & Custom Domain Connect");
  console.log("==================================================");

  try {
    const zoneId = await getZoneId(DOMAIN);
    console.log(`✓ Cloudflare Zone ID: ${zoneId}`);

    console.log(`- Attempting to create bucket '${BUCKET_NAME}'...`);
    const createBucketRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/r2/buckets/${BUCKET_NAME}`,
      {
        method: "PUT",
        headers: { Authorization: `Bearer ${CLOUDFLARE_TOKEN}` }
      }
    );
    const bucketData = await createBucketRes.json();

    if (!bucketData.success) {
      if (bucketData.errors && bucketData.errors.some(e => e.code === 10004)) {
        console.log(`✓ Bucket '${BUCKET_NAME}' already exists and is owned by you.`);
      } else if (bucketData.errors && bucketData.errors.some(e => e.code === 10042)) {
        console.error("\n❌ Error: Cloudflare R2 is still NOT enabled on your Cloudflare account.");
        console.error("👉 Please log into the Cloudflare Dashboard, go to 'Storage & Databases > R2', and activate R2.");
        console.error("Once done, run this script again: `node scripts/connect_r2.js` to complete setup.");
        process.exit(1);
      } else {
        throw new Error(`Failed to create bucket: ${JSON.stringify(bucketData.errors)}`);
      }
    }

    console.log(`✓ Bucket '${BUCKET_NAME}' is ready.`);

    console.log(`- Connecting custom domain 'download.${DOMAIN}'...`);
    const mapDomainRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/r2/buckets/${BUCKET_NAME}/custom_domains`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${CLOUDFLARE_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          domain: `download.${DOMAIN}`,
          zoneId: zoneId,
          zoneName: DOMAIN
        })
      }
    );
    const mapDomainData = await mapDomainRes.json();
    if (mapDomainData.success) {
      console.log(`\n🎉 Success! Custom domain 'download.${DOMAIN}' is now connected to '${BUCKET_NAME}'!`);
      console.log("Cloudflare will automatically provision the SSL certificate and setup DNS routing records.");
    } else {
      if (mapDomainData.errors && mapDomainData.errors.some(e => e.message.includes("already exists") || e.message.includes("already in use") || e.code === 10052)) {
        console.log(`✓ Domain 'download.${DOMAIN}' is already mapped to bucket.`);
      } else {
        throw new Error(`Domain mapping failed: ${JSON.stringify(mapDomainData.errors)}`);
      }
    }

    console.log("==================================================");
  } catch (err) {
    console.error("\n❌ Error during execution:", err.message);
    process.exit(1);
  }
}

run();
