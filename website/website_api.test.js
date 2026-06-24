import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "crypto";

// Mock next/server before importing the routes
vi.mock("next/server", () => {
  return {
    NextResponse: {
      json: (data, init) => {
        return {
          status: init?.status ?? 200,
          json: async () => data,
          text: async () => JSON.stringify(data),
          headers: {
            get: (key) => init?.headers?.[key] || null
          }
        };
      }
    }
  };
});

import { POST } from "./app/api/submit-issue/route";
import { GET as updateGET } from "./app/api/update/route";
import { GET as detectPriceGET } from "./app/api/detect-price/route";
import { POST as lemonSqueezyPOST } from "./app/api/webhooks/lemonsqueezy/route";
import { POST as claimLicensePOST } from "./app/api/claim-license/route";

describe("Website submit-issue API Route", () => {
  const mockRequest = (body) => {
    return {
      json: async () => body
    };
  };

  beforeEach(() => {
    vi.stubEnv("GITHUB_TOKEN", "mock_github_token");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns 400 error when required fields are missing", async () => {
    const req = mockRequest({ name: "Demo" }); // missing email, subject, message
    const res = await POST(req);
    
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("Missing required fields");
  });

  it("returns 500 error when GITHUB_TOKEN environment variable is missing", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    const req = mockRequest({
      email: "test@example.com",
      subject: "My Issue",
      message: "Hello world"
    });
    
    const res = await POST(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toContain("Support queue integration not set up");
  });

  it("sends correct markdown body and returns 200 on success", async () => {
    const mockFetchResponse = {
      ok: true,
      status: 200,
      json: async () => ({ number: 123 })
    };
    
    global.fetch.mockResolvedValueOnce(mockFetchResponse);
    
    const req = mockRequest({
      name: "Alice",
      email: "alice@example.com",
      subject: "Bug Report",
      message: "Something broke!",
      telemetry: {
        os: "macOS",
        userAgent: "Chrome",
        language: "en-US",
        screenSize: "1920x1080",
        arch: "arm64"
      },
      attachments: [
        {
          name: "log.txt",
          type: "text/plain",
          data: Buffer.from("System is running fine\nError at line 12").toString("base64")
        }
      ]
    });
    
    const res = await POST(req);
    expect(res.status).toBe(200);
    
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.issueNumber).toBe(123);
    
    // Verify fetch parameters
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe("https://api.github.com/repos/wwarby/spectra-space/issues");
    expect(options.method).toBe("POST");
    expect(options.headers["Authorization"]).toBe("token mock_github_token");
    
    const bodyObj = JSON.parse(options.body);
    expect(bodyObj.title).toBe("[Support Feedback] Bug Report");
    expect(bodyObj.body).toContain("alice@example.com");
    expect(bodyObj.body).toContain("Something broke!");
    expect(bodyObj.body).toContain("System is running fine");
  });

  it("returns github api status and message on github failure", async () => {
    const mockFetchResponse = {
      ok: false,
      status: 403,
      json: async () => ({ message: "Rate limit exceeded" })
    };
    
    global.fetch.mockResolvedValueOnce(mockFetchResponse);
    
    const req = mockRequest({
      email: "bob@example.com",
      subject: "Help",
      message: "I need help"
    });
    
    const res = await POST(req);
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toBe("Failed to log support ticket");
    expect(data.details).toBe("Rate limit exceeded");
  });
});

describe("Website update API Route", () => {

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches latest.json and returns data if beta header is not set", async () => {
    const mockRequest = {
      headers: {
        get: vi.fn().mockReturnValue("false")
      }
    };

    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({ version: "1.0.0" })
    });

    const res = await updateGET(mockRequest);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.version).toBe("1.0.0");
    expect(global.fetch).toHaveBeenCalledWith(
      "https://download.spectraspace.app/releases/latest.json",
      expect.any(Object)
    );
  });

  it("fetches latest-beta.json and returns data if beta header is true", async () => {
    const mockRequest = {
      headers: {
        get: vi.fn().mockReturnValue("true")
      }
    };

    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({ version: "1.0.0-beta" })
    });

    const res = await updateGET(mockRequest);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.version).toBe("1.0.0-beta");
    expect(global.fetch).toHaveBeenCalledWith(
      "https://download.spectraspace.app/releases/latest-beta.json",
      expect.any(Object)
    );
  });

  it("returns 204 status if manifest fetch returns 404", async () => {
    const mockRequest = { headers: { get: vi.fn() } };
    global.fetch.mockResolvedValueOnce({ status: 404 });

    const res = await updateGET(mockRequest);
    expect(res.status).toBe(204);
  });

  it("returns 204 status if fetch fails", async () => {
    const mockRequest = { headers: { get: vi.fn() } };
    global.fetch.mockResolvedValueOnce({ ok: false, statusText: "Bad Request" });

    const res = await updateGET(mockRequest);
    expect(res.status).toBe(204);
  });

  it("returns 204 status if fetch throws an error", async () => {
    const mockRequest = { headers: { get: vi.fn() } };
    global.fetch.mockRejectedValueOnce(new Error("Network Error"));

    const res = await updateGET(mockRequest);
    expect(res.status).toBe(204);
  });
});

describe("Website detect-price API Route", () => {

  beforeEach(() => {
    vi.stubEnv("LEMONSQUEEZY_API_KEY", "");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns fallback price if API key is missing", async () => {
    const mockRequest = {
      url: "https://example.com/api/detect-price?lang=en",
      headers: {
        get: vi.fn().mockReturnValue("GB")
      }
    };

    const res = await detectPriceGET(mockRequest);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.country).toBe("GB");
    expect(data.price).toContain("9.99");
    expect(data.source).toBe("fallback");
  });

  it("returns Lemon Squeezy checkout preview price if API key is present", async () => {
    vi.stubEnv("LEMONSQUEEZY_API_KEY", "mock_key");
    const mockRequest = {
      url: "https://example.com/api/detect-price?lang=en",
      headers: {
        get: vi.fn().mockReturnValue("FR")
      }
    };

    // First fetch: variants list
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [
          {
            id: "v123",
            attributes: { status: "published" },
            relationships: {
              store: { data: { id: "s456" } }
            }
          }
        ]
      })
    });

    // Second fetch: checkout preview
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          attributes: {
            preview: {
              currency: "EUR",
              subtotal: 999
            }
          }
        }
      })
    });

    const res = await detectPriceGET(mockRequest);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.country).toBe("FR");
    expect(data.price).toContain("9.99");
    expect(data.currency).toBe("EUR");
    expect(data.source).toBe("lemonsqueezy");
  });

  it("falls back to default price if Lemon Squeezy API calls fail", async () => {
    vi.stubEnv("LEMONSQUEEZY_API_KEY", "mock_key");
    const mockRequest = {
      url: "https://example.com/api/detect-price?lang=en",
      headers: {
        get: vi.fn().mockReturnValue("FR")
      }
    };

    global.fetch.mockRejectedValueOnce(new Error("API Down"));

    const res = await detectPriceGET(mockRequest);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.country).toBe("FR");
    expect(data.source).toBe("fallback");
  });
});

describe("Website lemonsqueezy Webhook API Route", () => {

  beforeEach(() => {
    vi.stubEnv("LEMONSQUEEZY_WEBHOOK_SECRET", "webhook_secret");
    vi.stubEnv("LEMONSQUEEZY_API_KEY", "api_key");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const generateSignature = (body, secret) => {
    return crypto.createHmac("sha256", secret).update(body).digest("hex");
  };

  it("returns 500 if webhook secret is missing", async () => {
    vi.stubEnv("LEMONSQUEEZY_WEBHOOK_SECRET", "");
    const body = JSON.stringify({ meta: { event_name: "test" } });
    const mockRequest = {
      text: async () => body,
      headers: {
        get: vi.fn().mockReturnValue("invalid_signature")
      }
    };

    const res = await lemonSqueezyPOST(mockRequest);
    expect(res.status).toBe(500);
  });

  it("returns 401 if signature mismatch", async () => {
    const body = JSON.stringify({ meta: { event_name: "test" } });
    const mockRequest = {
      text: async () => body,
      headers: {
        get: vi.fn().mockReturnValue("invalid_signature")
      }
    };

    const res = await lemonSqueezyPOST(mockRequest);
    expect(res.status).toBe(401);
  });

  it("handles order_refunded event by disabling corresponding license keys", async () => {
    const payloadObj = {
      meta: { event_name: "order_refunded" },
      data: { id: "ord_999" }
    };
    const body = JSON.stringify(payloadObj);
    const signature = generateSignature(body, "webhook_secret");

    const mockRequest = {
      text: async () => body,
      headers: {
        get: vi.fn().mockImplementation((header) => {
          if (header === "x-signature") return signature;
          return null;
        })
      }
    };

    // Mock fetch for license keys
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [{ id: "key_abc" }]
      })
    });

    // Mock patch for disabling key
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({})
    });

    const res = await lemonSqueezyPOST(mockRequest);
    expect(res.status).toBe(200);

    // Should fetch license keys
    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.lemonsqueezy.com/v1/license-keys?filter[order_id]=ord_999",
      expect.any(Object)
    );

    // Should patch license key to disable
    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.lemonsqueezy.com/v1/license-keys/key_abc",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          data: {
            type: "license-keys",
            id: "key_abc",
            attributes: { disabled: true }
          }
        })
      })
    );
  });
});

describe("Website claim-license API Route", () => {
  const mockRequest = (body) => {
    return {
      json: async () => body
    };
  };

  beforeEach(() => {
    vi.stubEnv("LICENSE_HMAC_SECRET", "mock_secret");
    vi.stubEnv("APPLE_STOREKIT_KEY", "mock_private_key");
    vi.stubEnv("KV_REST_API_URL", "https://mock-kv.upstash.io");
    vi.stubEnv("KV_REST_API_TOKEN", "mock_kv_token");
    vi.stubGlobal("fetch", vi.fn());
    vi.spyOn(crypto, "sign").mockReturnValue(Buffer.from("mock_signature"));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns 400 error when transactionId is missing", async () => {
    const req = mockRequest({});
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Missing required fields");
  });

  it("bypasses Apple API in development mode for mock transactions", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const req = mockRequest({ transactionId: "MOCKCODE0001" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.licenseKey).toContain("SPECT");
  });

  it("returns cached key if duplicate claim is detected", async () => {
    // KV get request returns a cached key
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: "SPECT-CACHED-KEY-HERE" })
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.licenseKey).toBe("SPECT-CACHED-KEY-HERE");

    expect(global.fetch).toHaveBeenCalledWith(
      "https://mock-kv.upstash.io/get/spectra-claim:12345",
      expect.any(Object)
    );
  });

  it("returns 500 if App Store key is missing", async () => {
    vi.stubEnv("APPLE_STOREKIT_KEY", "");
    // KV get returns null (no cache)
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toBe("App Store server credentials missing or invalid");
  });

  it("retries on sandbox and returns 400 if transaction not found", async () => {
    // KV get returns null
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });
    // Apple Production call returns 404
    global.fetch.mockResolvedValueOnce({
      status: 404,
      ok: false
    });
    // Apple Sandbox call returns 404
    global.fetch.mockResolvedValueOnce({
      status: 404,
      ok: false,
      text: async () => "Not found"
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("Transaction ID not found in App Store");
  });

  it("returns 400 if transaction belongs to a different app", async () => {
    // KV get returns null
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });
    // Apple Prod returns 200
    const mockTransactionInfo = {
      bundleId: "different.app",
      productId: "com.wwarby.spectraspace.pro_lifetime"
    };
    const mockPayload = Buffer.from(JSON.stringify(mockTransactionInfo)).toString("base64");
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({
        signedTransactionInfo: `header.${mockPayload}.signature`
      })
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Transaction belongs to a different app.");
  });

  it("returns 400 if transaction is not for Pro Lifetime", async () => {
    // KV get returns null
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });
    // Apple Prod returns 200
    const mockTransactionInfo = {
      bundleId: "com.wwarby.spectraspace",
      productId: "different.product"
    };
    const mockPayload = Buffer.from(JSON.stringify(mockTransactionInfo)).toString("base64");
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({
        signedTransactionInfo: `header.${mockPayload}.signature`
      })
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Transaction is not for SpectraSpace Pro Lifetime Edition.");
  });

  it("returns 400 if transaction is revoked", async () => {
    // KV get returns null
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });
    // Apple Prod returns 200
    const mockTransactionInfo = {
      bundleId: "com.wwarby.spectraspace",
      productId: "com.wwarby.spectraspace.pro_lifetime",
      revocationDate: 1719232800000
    };
    const mockPayload = Buffer.from(JSON.stringify(mockTransactionInfo)).toString("base64");
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({
        signedTransactionInfo: `header.${mockPayload}.signature`
      })
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("This transaction has been refunded or revoked.");
  });

  it("returns 200 and generates/caches license key on success", async () => {
    // KV get returns null
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });
    // Apple Prod returns 200
    const mockTransactionInfo = {
      bundleId: "com.wwarby.spectraspace",
      productId: "com.wwarby.spectraspace.pro_lifetime"
    };
    const mockPayload = Buffer.from(JSON.stringify(mockTransactionInfo)).toString("base64");
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({
        signedTransactionInfo: `header.${mockPayload}.signature`
      })
    });
    // KV set (fetch) returns 200
    global.fetch.mockResolvedValueOnce({
      ok: true
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.licenseKey).toContain("SPECT");

    expect(global.fetch).toHaveBeenCalledWith(
      "https://mock-kv.upstash.io/set/spectra-claim:12345/SPECT-00000-000C1-SC100-655AE",
      expect.any(Object)
    );
  });

  it("returns 500 if App Store returns 200 but signedTransactionInfo is missing", async () => {
    // KV get returns null
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });
    // Apple Prod returns 200 with empty object
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({})
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toBe("Invalid response from App Store");
  });

  it("returns 500 if signedTransactionInfo has invalid format", async () => {
    // KV get returns null
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: null })
    });
    // Apple Prod returns 200 with invalid format token
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({
        signedTransactionInfo: "invalid_format_no_dots"
      })
    });

    const req = mockRequest({ transactionId: "12345" });
    const res = await claimLicensePOST(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toBe("Invalid signature payload from App Store");
  });

  it("returns 500 if request processing throws an error", async () => {
    // Make request.json throw
    const badReq = {
      json: async () => {
        throw new Error("Bad JSON payload");
      }
    };
    const res = await claimLicensePOST(badReq);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toBe("Internal server error");
  });
});
