import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Tests for website/middleware.js — getLocale() and middleware()
 *
 * Next.js primitives (NextResponse) are mocked so the logic can run in a
 * pure Node Vitest environment without the Next.js runtime.
 */

// ----- Mock Next.js primitives -----

class MockHeaders {
  constructor(init = {}) {
    this._map = new Map();
    for (const [k, v] of Object.entries(init)) {
      this._map.set(k.toLowerCase(), v);
    }
  }
  get(key) { return this._map.get(key.toLowerCase()) ?? null; }
  set(key, value) { this._map.set(key.toLowerCase(), value); }
}

class MockCookies {
  constructor(init = {}) {
    this._map = new Map(Object.entries(init));
  }
  get(key) {
    const val = this._map.get(key);
    return val !== undefined ? { value: val } : undefined;
  }
}

class MockResponseCookies {
  constructor() { this._map = new Map(); }
  set(key, value, _opts) { this._map.set(key, value); }
  get(key) { return this._map.get(key); }
}

function createMockResponse(status = 200) {
  return { status, _isRedirect: false, headers: new MockHeaders(), cookies: new MockResponseCookies() };
}

const { MockNextResponse } = vi.hoisted(() => {
  // Simple factory for initial mock — beforeEach re-assigns with createMockResponse
  const makeSimpleResponse = (status, isRedirect) => ({
    status,
    _isRedirect: isRedirect,
    headers: { get: () => null, set: () => {} },
    cookies: { get: () => undefined, set: () => {} }
  });
  const MockNextResponse = {
    redirect: vi.fn((_url, status) => makeSimpleResponse(status ?? 307, true)),
    next: vi.fn(() => makeSimpleResponse(200, false))
  };
  return { MockNextResponse };
});

vi.mock("next/server", () => ({ NextResponse: MockNextResponse }));

vi.mock("./app/locales", () => ({
  locales: [
    "zh", "ja", "de", "fr", "ko", "es", "it", "pt", "ru", "nl", "sv", "ar",
    "da", "fi", "no", "tr", "pl", "th", "vi", "id", "ms", "el", "hu", "cs", "ro",
    "uk", "hr", "sk", "ca", "he", "hi", "bg", "et", "lv", "lt", "sl", "sr", "is",
    "ga", "sq", "mk", "sw", "cy", "lb", "af", "tl", "ta", "te", "eu", "gl", "mt",
    "bn", "gu", "kn", "ml", "mr", "or", "pa", "ur"
  ]
}));

// Import AFTER mocks are set up. Using static import is safe here because
// vi.mock() calls are hoisted by Vitest's module transformation.
import { getLocale, middleware } from "./middleware.js";

// ----- Request factory -----

function makeNextUrl(pathname, search = "") {
  return {
    pathname,
    searchParams: new URLSearchParams(search),
    toString: () => `https://spectraspace.app${pathname}${search ? "?" + search : ""}`
  };
}

function makeRequest({ pathname = "/", search = "", headers = {}, cookies = {} } = {}) {
  return {
    nextUrl: makeNextUrl(pathname, search),
    headers: new MockHeaders(headers),
    cookies: new MockCookies(cookies)
  };
}

// =====================================================================

describe("getLocale() — Accept-Language header parsing", () => {
  it("returns 'en' when Accept-Language header is missing", () => {
    expect(getLocale(makeRequest())).toBe("en");
  });

  it("returns 'en' when preferred language is English", () => {
    expect(getLocale(makeRequest({ headers: { "accept-language": "en-US,en;q=0.9" } }))).toBe("en");
  });

  it("returns 'fr' when preferred language is French", () => {
    expect(getLocale(makeRequest({ headers: { "accept-language": "fr-FR,fr;q=0.9,en;q=0.8" } }))).toBe("fr");
  });

  it("returns 'de' for 'de-AT' — strips region code", () => {
    expect(getLocale(makeRequest({ headers: { "accept-language": "de-AT,de;q=0.9" } }))).toBe("de");
  });

  it("respects q= quality weights — higher weight wins", () => {
    // fr at q=0.9 beats de at q=0.8
    expect(getLocale(makeRequest({ headers: { "accept-language": "fr;q=0.9,de;q=0.8" } }))).toBe("fr");
  });

  it("returns 'en' when the highest-priority language is not in supported locales", () => {
    expect(getLocale(makeRequest({ headers: { "accept-language": "xx-XX,xx;q=0.9" } }))).toBe("en");
  });

  it("falls through to a supported language if first preference is unsupported", () => {
    expect(getLocale(makeRequest({ headers: { "accept-language": "xx;q=1.0,ja;q=0.8" } }))).toBe("ja");
  });
});

describe("middleware() — redirect logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    MockNextResponse.redirect.mockImplementation((_url, status) => {
      const r = createMockResponse(status ?? 307);
      r._isRedirect = true;
      return r;
    });
    MockNextResponse.next.mockImplementation(() => createMockResponse(200));
  });

  it("redirects /en to / with 308", () => {
    const response = middleware(makeRequest({ pathname: "/en" }));
    expect(response._isRedirect).toBe(true);
    expect(response.status).toBe(308);
  });

  it("redirects /en/pricing to /pricing with 308", () => {
    const response = middleware(makeRequest({ pathname: "/en/pricing" }));
    expect(response._isRedirect).toBe(true);
    expect(response.status).toBe(308);
  });

  it("passes through /fr/features without redirect (already has locale)", () => {
    const response = middleware(makeRequest({ pathname: "/fr/features" }));
    expect(response._isRedirect).toBe(false);
    expect(response.status).toBe(200);
  });

  it("redirects root request with Accept-Language: fr to /fr", () => {
    const response = middleware(makeRequest({
      pathname: "/",
      headers: { "accept-language": "fr-FR,fr;q=0.9" }
    }));
    expect(response._isRedirect).toBe(true);
  });

  it("does NOT redirect root request with Accept-Language: en", () => {
    const response = middleware(makeRequest({
      pathname: "/",
      headers: { "accept-language": "en-US,en;q=0.9" }
    }));
    expect(response._isRedirect).toBe(false);
  });

  it("static file paths (containing a '.') are never redirected", () => {
    const response = middleware(makeRequest({ pathname: "/favicon.ico" }));
    expect(response._isRedirect).toBe(false);
  });
});

describe("middleware() — nocache cookie logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    MockNextResponse.redirect.mockImplementation((_url, status) => {
      const r = createMockResponse(status ?? 307);
      r._isRedirect = true;
      return r;
    });
    MockNextResponse.next.mockImplementation(() => createMockResponse(200));
  });

  it("sets nocache=1 cookie when ?nocache param is present on an HTML request", () => {
    const response = middleware(makeRequest({
      pathname: "/",
      search: "nocache",
      headers: { accept: "text/html,application/xhtml+xml" }
    }));
    expect(response.cookies.get("nocache")).toBe("1");
  });

  it("clears nocache cookie on standard HTML navigation when cookie is already set", () => {
    const response = middleware(makeRequest({
      pathname: "/",
      headers: { accept: "text/html,application/xhtml+xml" },
      cookies: { nocache: "1" }
    }));
    // Cookie cleared — set to ""
    expect(response.cookies.get("nocache")).toBe("");
  });

  it("sets Cache-Control: no-store headers when ?nocache param is present", () => {
    const response = middleware(makeRequest({
      pathname: "/",
      search: "nocache"
    }));
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("sets no-cache headers when nocache cookie is active (without ?nocache param)", () => {
    const response = middleware(makeRequest({
      pathname: "/pricing",
      cookies: { nocache: "1" }
    }));
    expect(response.headers.get("cache-control")).toContain("no-store");
  });
});
