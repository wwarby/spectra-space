import { describe, it, expect } from "vitest";
import { makeGenerateMetadata, getPageProps, getSchemaGraph, getSoftwareApplicationSchema } from "./app/route-helpers";
import { getSeoDescription, getBaseMetadata } from "./app/seo-helper";
import { translations } from "./src/i18n";
import rootPkg from "../package.json";

describe("Website SEO and Route Helpers", () => {
  describe("getSeoDescription", () => {
    it("returns localized text when key exists", () => {
      const dict = { my_key: "Localized Title" };
      expect(getSeoDescription(dict, "my_key")).toBe("Localized Title");
    });

    it("falls back to English when key is missing in localized dict", () => {
      const dict = {}; // empty
      const fallback = translations.en.hero_subtitle;
      expect(getSeoDescription(dict, "hero_subtitle")).toBe(fallback);
    });

    it("returns fallbackText if key is not found anywhere", () => {
      expect(getSeoDescription({}, "non_existent_key", "Default")).toBe("Default");
    });
  });

  describe("getBaseMetadata", () => {
    it("returns expected openGraph and twitter structure", () => {
      const meta = getBaseMetadata({
        title: "Test Title",
        description: "Test Desc",
        url: "https://spectraspace.app/test",
        locale: "fr",
        dict: translations.fr
      });
      
      expect(meta.openGraph.title).toBe("Test Title");
      expect(meta.openGraph.locale).toBe("fr_FR");
      // Use explicit destructuring to verify the field name and contents precisely
      const { alternateLocale } = meta.openGraph;
      expect(Array.isArray(alternateLocale)).toBe(true);
      expect(alternateLocale).toContain("en_US");
      expect(alternateLocale).toContain("de_DE");
      // Current locale should not appear in alternates
      expect(alternateLocale).not.toContain("fr_FR");
      expect(meta.openGraph.url).toBe("https://spectraspace.app/test");
      expect(meta.openGraph.images[0].url).toBe("https://spectraspace.app/icon-512.png");
      expect(meta.twitter.card).toBe("summary");
      expect(meta.robots.index).toBe(true);
      expect(meta.robots.googleBot.index).toBe(true);
    });
  });

  describe("getPageProps", () => {
    it("returns English (en) dictionary when no params are provided", () => {
      const props = getPageProps();
      expect(props.lang).toBe("en");
      expect(props.dict.hero_title).toBe(translations.en.hero_title);
    });

    it("returns merged dictionary when localized params are provided", () => {
      const props = getPageProps({ lang: "fr" });
      expect(props.lang).toBe("fr");
      expect(props.dict.hero_title).toBe(translations.fr.hero_title);
      expect(props.dict.non_existent_key).toBeUndefined();
    });
  });

  describe("makeGenerateMetadata", () => {
    it("generates correct metadata for root path (en)", async () => {
      const generator = makeGenerateMetadata({
        path: "pricing",
        titleKey: "pricing_page_title",
        descKey: "pricing_seo_desc",
        fallbackTitle: "Pricing"
      });
      
      const metadata = await generator();
      
      expect(metadata.title).toContain(translations.en.pricing_page_title);
      expect(metadata.alternates.canonical).toBe("https://spectraspace.app/pricing");
      expect(metadata.alternates.languages.en).toBe("https://spectraspace.app/pricing");
      expect(metadata.alternates.languages.fr).toBe("https://spectraspace.app/fr/pricing");
    });

    it("generates correct metadata for localized path (fr)", async () => {
      const generator = makeGenerateMetadata({
        path: "faq",
        titleKey: "faq_title",
        descKey: "faq_subtitle",
        fallbackTitle: "FAQ"
      });
      
      const metadata = await generator({ params: Promise.resolve({ lang: "fr" }) });
      
      expect(metadata.title).toContain(translations.fr.faq_title);
      expect(metadata.alternates.canonical).toBe("https://spectraspace.app/fr/faq");
      expect(metadata.alternates.languages.en).toBe("https://spectraspace.app/faq");
      expect(metadata.alternates.languages.de).toBe("https://spectraspace.app/de/faq");
    });
  });

  describe("getSchemaGraph and getSoftwareApplicationSchema", () => {
    it("generates schema structures correctly for en", () => {
      const schema = getSchemaGraph({ lang: "en", dict: translations.en });
      
      expect(schema["@context"]).toBe("https://schema.org");
      const website = schema["@graph"].find(item => item["@type"] === "WebSite");
      const organization = schema["@graph"].find(item => item["@type"] === "Organization");
      
      expect(website.name).toBe("SpectraSpace");
      expect(organization.contactPoint.email).toBe("support@spectraspace.app");

      const software = getSoftwareApplicationSchema({ lang: "en", dict: translations.en });
      expect(software["@context"]).toBe("https://schema.org");
      expect(software["@type"]).toBe("SoftwareApplication");
      expect(software.softwareVersion).toBe(rootPkg.version);
      expect(software.offers.length).toBe(2);
    });

    it("generates schema structures correctly for localized language", () => {
      const software = getSoftwareApplicationSchema({ lang: "fr", dict: translations.fr });
      expect(software.inLanguage).toContain("fr");
    });
  });
});
