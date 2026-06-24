import { describe, it, expect } from "vitest";
import sitemap from "./app/sitemap";
import { translations } from "./src/i18n";
import path from "path";
import fs from "fs";

/**
 * Compute the expected sitemap entry count dynamically from the actual route list.
 * This avoids the brittle magic number (previously hardcoded as 660) breaking whenever
 * a new route is added — the formula now self-documents the intent.
 */
function getExpectedSitemapCount() {
  // Detect routes the same way sitemap.js does at build time
  const rootDir = path.join(process.cwd(), "website/app/(root)");
  const subpages = fs.readdirSync(rootDir).filter(file => {
    const fullPath = path.join(rootDir, file);
    return fs.statSync(fullPath).isDirectory() && fs.existsSync(path.join(fullPath, "page.jsx"));
  });
  const routes = ["", ...subpages]; // root + all subpages

  const allLocales = Object.keys(translations);
  const nonEnLocales = allLocales.filter(l => l !== "en");

  // 1 set of English (root-level) routes + 1 set of routes per non-English locale
  return routes.length + nonEnLocales.length * routes.length;
}

describe("Website Sitemap Generator", () => {
  it("generates a valid list of sitemap entries", async () => {
    const entries = await sitemap();
    
    expect(Array.isArray(entries)).toBe(true);

    const expectedCount = getExpectedSitemapCount();
    expect(entries.length).toBe(expectedCount);
    
    // Ensure all entries have required fields
    for (const entry of entries) {
      expect(entry.url).toBeDefined();
      expect(entry.url.startsWith("https://spectraspace.app")).toBe(true);
      expect(entry.lastModified).toBeDefined();
      expect(entry.changeFrequency).toBe("weekly");
      expect(typeof entry.priority).toBe("number");
    }
  });

  it("contains unique URLs only", async () => {
    const entries = await sitemap();
    const urls = entries.map(e => e.url);
    const uniqueUrls = new Set(urls);
    expect(urls.length).toBe(uniqueUrls.size);
  });

  it("never prefixes the default language 'en'", async () => {
    const entries = await sitemap();
    
    const enUrl = entries.find(e => e.url.includes("/en"));
    expect(enUrl).toBeUndefined(); // Should not contain any /en urls
  });

  it("correctly includes all routes for localized subpages", async () => {
    const entries = await sitemap();
    
    // Check root routes exist
    const rootUrls = entries.filter(e => e.url === "https://spectraspace.app" || e.url.startsWith("https://spectraspace.app/"));
    expect(rootUrls.length).toBeGreaterThan(0);
    
    // Check that French routes exist for all subpages in alphabetical order
    const frUrls = entries.filter(e => e.url.includes("/fr"));
    expect(frUrls.map(e => e.url)).toEqual([
      "https://spectraspace.app/fr",
      "https://spectraspace.app/fr/changelog",
      "https://spectraspace.app/fr/claim",
      "https://spectraspace.app/fr/faq",
      "https://spectraspace.app/fr/features",
      "https://spectraspace.app/fr/license",
      "https://spectraspace.app/fr/pricing",
      "https://spectraspace.app/fr/privacy",
      "https://spectraspace.app/fr/support",
      "https://spectraspace.app/fr/terms",
      "https://spectraspace.app/fr/thank-you"
    ]);
  });

  it("assigns correct priority levels based on route hierarchy", async () => {
    const entries = await sitemap();

    // 1. Root-level home page has priority 1.0
    const mainHome = entries.find(e => e.url === "https://spectraspace.app");
    expect(mainHome.priority).toBe(1.0);

    // 2. Root-level subpages have priority 0.8
    const mainFeatures = entries.find(e => e.url === "https://spectraspace.app/features");
    expect(mainFeatures.priority).toBe(0.8);

    // 3. Localized home pages have priority 0.9
    const frHome = entries.find(e => e.url === "https://spectraspace.app/fr");
    expect(frHome.priority).toBe(0.9);

    // 4. Localized subpages have priority 0.7
    const frFeatures = entries.find(e => e.url === "https://spectraspace.app/fr/features");
    expect(frFeatures.priority).toBe(0.7);
  });
});
