import { describe, it, expect } from "vitest";
import sitemap from "../../website/app/sitemap";

describe("Website Sitemap Generator", () => {
  it("generates a valid list of sitemap entries", async () => {
    const entries = await sitemap();
    
    expect(Array.isArray(entries)).toBe(true);
    expect(entries.length).toBeGreaterThan(0);
    
    // Ensure all entries have required fields
    for (const entry of entries) {
      expect(entry.url).toBeDefined();
      expect(entry.url.startsWith("https://spectraspace.app")).toBe(true);
      expect(entry.lastModified).toBeDefined();
      expect(entry.changeFrequency).toBe("weekly");
      expect(typeof entry.priority).toBe("number");
    }
  });

  it("never prefixes the default language 'en'", async () => {
    const entries = await sitemap();
    
    const enUrl = entries.find(e => e.url.includes("/en"));
    expect(enUrl).toBeUndefined(); // Should not contain any /en urls
  });

  it("correctly includes all tabs for localized routes", async () => {
    const entries = await sitemap();
    
    // Check root routes exist
    const rootUrls = entries.filter(e => e.url === "https://spectraspace.app" || e.url.startsWith("https://spectraspace.app/"));
    expect(rootUrls.length).toBeGreaterThan(0);
    
    // Check that French routes exist for all tabs
    const frUrls = entries.filter(e => e.url.includes("/fr"));
    expect(frUrls.map(e => e.url)).toEqual([
      "https://spectraspace.app/fr",
      "https://spectraspace.app/fr/get-started",
      "https://spectraspace.app/fr/support",
      "https://spectraspace.app/fr/privacy",
      "https://spectraspace.app/fr/terms"
    ]);
  });
});
