import { NextResponse } from "next/server";
import crypto from "crypto";

const ISSUER_ID = "69a6de6e-53e0-47e3-e053-5b8c7c11a4d1";
const KEY_ID = "H4THVVDRTA";

const base64UrlEncode = (strOrBuffer) => {
  const buffer = typeof strOrBuffer === 'string' ? Buffer.from(strOrBuffer) : strOrBuffer;
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
};

function generateAppleJWT() {
  let privateKey = process.env.APPLE_STOREKIT_KEY;
  if (!privateKey) {
    throw new Error("Missing APPLE_STOREKIT_KEY environment variable");
  }

  if (!privateKey.includes('-----BEGIN')) {
    const cleanKey = privateKey.replace(/\s+/g, '');
    privateKey = `-----BEGIN PRIVATE KEY-----\n${cleanKey}\n-----END PRIVATE KEY-----`;
  }

  const header = JSON.stringify({
    alg: 'ES256',
    kid: KEY_ID,
    typ: 'JWT'
  });

  const payload = JSON.stringify({
    iss: ISSUER_ID,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 1200,
    aud: 'appstoreconnect-v1',
    bid: 'com.wwarby.spectraspace'
  });

  const encodedHeader = base64UrlEncode(header);
  const encodedPayload = base64UrlEncode(payload);
  const dataToSign = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto.sign(
    'sha256',
    Buffer.from(dataToSign),
    {
      key: privateKey,
      dsaEncoding: 'ieee-p1363'
    }
  );

  const encodedSignature = base64UrlEncode(signature);
  return `${dataToSign}.${encodedSignature}`;
}

async function getCachedKey(transactionId) {
  const kvUrl = process.env.KV_REST_API_URL;
  const kvToken = process.env.KV_REST_API_TOKEN;
  if (!kvUrl || !kvToken) return null;
  try {
    const res = await fetch(`${kvUrl}/get/spectra-claim:${transactionId}`, {
      headers: { Authorization: `Bearer ${kvToken}` }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.result;
  } catch (err) {
    console.error("KV get error:", err);
    return null;
  }
}

async function setCachedKey(transactionId, licenseKey) {
  const kvUrl = process.env.KV_REST_API_URL;
  const kvToken = process.env.KV_REST_API_TOKEN;
  if (!kvUrl || !kvToken) return;
  try {
    await fetch(`${kvUrl}/set/spectra-claim:${transactionId}/${licenseKey}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${kvToken}` }
    });
  } catch (err) {
    console.error("KV set error:", err);
  }
}

// ---------------------------------------------------------------------------
// Crockford Base32 helpers (mirrors the Rust implementation in licensing.rs)
// ---------------------------------------------------------------------------
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function crockfordDecode(s) {
  let n = BigInt(0);
  for (const c of s.toUpperCase()) {
    const idx = CROCKFORD.indexOf(c);
    if (idx === -1) throw new Error(`Invalid Crockford char: ${c}`);
    n = n * BigInt(32) + BigInt(idx);
  }
  return n.toString(); // returns decimal string
}

function crockfordEncode(n, width) {
  let val = BigInt(n);
  let s = '';
  for (let i = 0; i < width; i++) {
    const rem = Number(val % BigInt(32));
    s = CROCKFORD[rem] + s;
    val = val / BigInt(32);
  }
  return s;
}

/**
 * Parse an SSMC-* claim code and return the transaction ID string,
 * or null if the format or HMAC checksum is invalid.
 *
 * Format: SSMC-<11-char Crockford base32 txnId>-<4-char hex HMAC checksum>
 */
function decodeClaimCode(code, secret) {
  const upper = code.trim().toUpperCase();
  if (!upper.startsWith('SSMC-')) return null;

  const stripped = upper.slice(5); // remove "SSMC-"
  const lastDash = stripped.lastIndexOf('-');
  if (lastDash === -1) return null;

  const b32Part = stripped.slice(0, lastDash);
  const providedChecksum = stripped.slice(lastDash + 1);

  if (b32Part.length !== 11 || providedChecksum.length !== 4) return null;

  let transactionId;
  try {
    transactionId = crockfordDecode(b32Part);
  } catch {
    return null;
  }

  // Verify the 4-char HMAC-SHA256 checksum
  const payload = `appstore:${transactionId}`;
  const hmac = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expectedChecksum = hmac.slice(0, 4).toUpperCase();

  return providedChecksum === expectedChecksum ? transactionId : null;
}
// ---------------------------------------------------------------------------

export async function POST(request) {
  try {
    const { transactionId: rawInput } = await request.json();

    if (!rawInput) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const secret = process.env.LICENSE_HMAC_SECRET || "spectra-space-migration-secret-salt-2026";

    // Resolve claim code → transaction ID if an SSMC-* code was submitted
    let transactionId;
    const isDev = process.env.NODE_ENV === "development" || !process.env.KV_REST_API_URL;

    if (rawInput.trim().toUpperCase().startsWith('SSMC-')) {
      if (isDev && rawInput.toUpperCase().includes('MOCK')) {
        transactionId = "MOCKCODE0001";
      } else {
        transactionId = decodeClaimCode(rawInput, secret);
        if (!transactionId) {
          return NextResponse.json({ error: "Invalid claim code. Please check and try again." }, { status: 400 });
        }
      }
      console.log(`Decoded SSMC claim code to transaction ID: ${transactionId}`);
    } else {
      transactionId = rawInput.trim();
    }

    // In development mode, bypass Apple API for mock transactions
    if (isDev && (transactionId.toUpperCase().includes('MOCK') || transactionId === 'MOCKCODE0001')) {
      console.log(`[Dev Mode] Bypassing Apple API check for mock transaction: ${transactionId}`);
      const mockTxnNumeric = "2000000123456789";
      const b32Txn = crockfordEncode(mockTxnNumeric, 11);
      const payload = `appstore:${mockTxnNumeric}`;
      const hmac = crypto.createHmac("sha256", secret).update(payload).digest("hex");
      const hmacPart = hmac.slice(0, 9).toUpperCase();
      const rawKey = `SPECT${b32Txn}${hmacPart}`;
      const licenseKey = `${rawKey.slice(0, 5)}-${rawKey.slice(5, 10)}-${rawKey.slice(10, 15)}-${rawKey.slice(15, 20)}-${rawKey.slice(20, 25)}`;
      return NextResponse.json({ licenseKey, success: true });
    }

    // 1. Check for duplicate claims first (Vercel KV via REST)
    const existingKey = await getCachedKey(transactionId);
    if (existingKey) {
      console.log(`Duplicate claim detected for transaction ${transactionId}, returning cached key.`);
      return NextResponse.json({ licenseKey: existingKey, success: true });
    }

    // 2. Generate Apple JWT Token
    let appleJwt;
    try {
      appleJwt = generateAppleJWT();
    } catch (err) {
      console.error("Failed to generate Apple JWT:", err);
      return NextResponse.json({ error: "App Store server credentials missing or invalid" }, { status: 500 });
    }

    // 3. Verify with Apple App Store Server API
    // Try production endpoint first
    let url = `https://api.storekit.itunes.apple.com/inApps/v1/transactions/${transactionId}`;
    
    console.log(`Checking transaction ${transactionId} on production endpoint...`);
    let res = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${appleJwt}`,
        'Accept': 'application/json'
      }
    });

    // Fallback to Sandbox if not found in Production (status 404)
    if (res.status === 404) {
      console.log(`Transaction ${transactionId} not found in production. Retrying on sandbox...`);
      url = `https://api.storekit-sandbox.itunes.apple.com/inApps/v1/transactions/${transactionId}`;
      res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${appleJwt}`,
          'Accept': 'application/json'
        }
      });
    }

    if (!res.ok) {
      const errBody = await res.text();
      console.error(`Apple API error: status=${res.status}, body=${errBody}`);
      return NextResponse.json({ error: "Transaction ID not found in App Store. Please check the ID and try again." }, { status: 400 });
    }

    const data = await res.json();
    if (!data.signedTransactionInfo) {
      return NextResponse.json({ error: "Invalid response from App Store" }, { status: 500 });
    }

    // 4. Decode the transaction payload
    const parts = data.signedTransactionInfo.split('.');
    if (parts.length < 2) {
      return NextResponse.json({ error: "Invalid signature payload from App Store" }, { status: 500 });
    }

    const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
    const transaction = JSON.parse(payloadJson);
    console.log(`Decoded transaction info for App Store claim:`, {
      productId: transaction.productId,
      bundleId: transaction.bundleId,
      revocationDate: transaction.revocationDate
    });

    // 5. Verify App ID / Bundle ID and Product ID
    if (transaction.bundleId !== 'com.wwarby.spectraspace') {
      return NextResponse.json({ error: "Transaction belongs to a different app." }, { status: 400 });
    }

    if (transaction.productId !== 'com.wwarby.spectraspace.pro_lifetime') {
      return NextResponse.json({ error: "Transaction is not for SpectraSpace Pro Lifetime Edition." }, { status: 400 });
    }

    if (transaction.revocationDate) {
      return NextResponse.json({ error: "This transaction has been refunded or revoked." }, { status: 400 });
    }

    // 6. Generate HMAC-signed license key in the standard 5x5 format
    const b32Txn = crockfordEncode(transactionId, 11);
    const payload = `appstore:${transactionId}`;
    const hmac = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    const hmacPart = hmac.slice(0, 9).toUpperCase();
    const rawKey = `SPECT${b32Txn}${hmacPart}`;
    const licenseKey = `${rawKey.slice(0, 5)}-${rawKey.slice(5, 10)}-${rawKey.slice(10, 15)}-${rawKey.slice(15, 20)}-${rawKey.slice(20, 25)}`;

    // 7. Store the claim in KV to prevent duplicate claims
    await setCachedKey(transactionId, licenseKey);

    return NextResponse.json({ licenseKey, success: true });
  } catch (err) {
    console.error("Error claiming license key:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
