import { describe, it, expect } from "vitest";
import { makeGenerateMetadata, getPageProps, getSchemaGraph, getSoftwareApplicationSchema, makeLayoutMetadata, getBreadcrumbSchema, getFAQSchema } from "./app/route-helpers";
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
      expect(meta.openGraph.images[0].url).toBe("https://spectraspace.app/screenshots/homepage.png");
      expect(meta.twitter.card).toBe("summary_large_image");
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

  describe("makeLayoutMetadata", () => {
    it("generates layout metadata for en", async () => {
      const generator = makeLayoutMetadata();
      const metadata = await generator({ params: Promise.resolve({ lang: "en" }) });
      expect(metadata.title).toContain(translations.en.hero_title.split('.')[0]);
      expect(metadata.alternates.canonical).toBe("https://spectraspace.app");
    });

    it("generates layout metadata for fr", async () => {
      const generator = makeLayoutMetadata();
      const metadata = await generator({ params: Promise.resolve({ lang: "fr" }) });
      expect(metadata.title).toContain(translations.fr.hero_title.split('.')[0]);
      expect(metadata.alternates.canonical).toBe("https://spectraspace.app/fr");
    });
  });

  describe("getBreadcrumbSchema", () => {
    it("generates breadcrumb schema for en", () => {
      const schema = getBreadcrumbSchema({ lang: "en", path: "pricing", pageName: "Pricing" });
      expect(schema["@type"]).toBe("BreadcrumbList");
      expect(schema.itemListElement[0].item).toBe("https://spectraspace.app");
      expect(schema.itemListElement[1].item).toBe("https://spectraspace.app/pricing");
    });

    it("generates breadcrumb schema for fr", () => {
      const schema = getBreadcrumbSchema({ lang: "fr", path: "faq", pageName: "FAQ" });
      expect(schema["@type"]).toBe("BreadcrumbList");
      expect(schema.itemListElement[0].item).toBe("https://spectraspace.app/fr");
      expect(schema.itemListElement[1].item).toBe("https://spectraspace.app/fr/faq");
    });
  });

  describe("getFAQSchema", () => {
    it("generates faq schema correctly", () => {
      const mockDict = {
        faq_q1_title: "Question 1",
        faq_q1_body: "Answer 1",
        faq_q2_title: "Question 2",
        faq_q2_body: "Answer 2"
      };
      const schema = getFAQSchema({ dict: mockDict, lang: "en" });
      expect(schema["@type"]).toBe("FAQPage");
      expect(schema.mainEntity.length).toBe(2);
      expect(schema.mainEntity[0].name).toBe("Question 1");
      expect(schema.mainEntity[1].acceptedAnswer.text).toBe("Answer 2");
    });
  });
});
