import { describe, it, expect, beforeEach, vi } from "vitest";
import { t, setLanguage, getActiveLanguage, getSupportedLanguages } from "./i18n";

describe("i18n translation system", () => {
  beforeEach(() => {
    setLanguage("en");
  });

  it("checks supported languages list", () => {
    const langs = getSupportedLanguages();
    expect(langs).toContain("en");
    expect(langs).toContain("zh");
    expect(langs).toContain("ja");
  });

  it("translates standard keys correctly in English", () => {
    expect(t("welcome_tagline")).toBe("Discover what's eating your storage space.");
  });

  it("translates to a different language when setLanguage is called", () => {
    setLanguage("zh");
    // Verify translation mechanism works — the zh value should differ from en
    const enValue = (() => { setLanguage("en"); return t("welcome_tagline"); })();
    setLanguage("zh");
    const zhValue = t("welcome_tagline");
    // The zh translation should exist and be different from English
    expect(typeof zhValue).toBe("string");
    expect(zhValue.length).toBeGreaterThan(0);
    // NOTE: We deliberately do NOT hardcode the zh string here. Hardcoding a specific
    // translation value would break silently if the translation changes without catching
    // any real bug in the i18n system. We only test the mechanism.
    expect(zhValue).not.toBe(enValue); // zh should be translated differently from en
  });

  it("echoes back the key name when the key does not exist in any locale (not English fallback)", () => {
    // This tests the actual fallback behaviour: missing keys return the key name itself,
    // NOT a fallback English translation. The test description previously said "falls back to English"
    // which was misleading — the real behaviour is key-name echo.
    setLanguage("zh");
    expect(t("non_existent_key")).toBe("non_existent_key");
  });

  it("replaces parameters correctly in translation strings", () => {
    // "move_items_to_trash": "Move {count} Items to Trash"
    expect(t("move_items_to_trash", { count: 5 })).toBe("Move 5 Items to Trash");

    setLanguage("zh");
    // The zh translation for this key should include the count placeholder substituted
    expect(t("move_items_to_trash", { count: 3 })).toContain("3");
  });

  it("retains active language state correctly", () => {
    setLanguage("de");
    expect(getActiveLanguage()).toBe("de");
  });

  it("ignores setLanguage if the language code is unsupported", () => {
    setLanguage("de");
    setLanguage("xyz"); // unsupported
    expect(getActiveLanguage()).toBe("de");
  });

  it("initializes systemLang from navigator.language if supported", async () => {
    vi.stubGlobal("navigator", { language: "zh-CN" });
    
    // Use dynamic import with query parameter to force module re-evaluation
    const mod = await import("./i18n?test-init-zh");
    expect(mod.getActiveLanguage()).toBe("zh");
    
    vi.unstubAllGlobals();
  });

  it("initializes systemLang to en if navigator.language is unsupported", async () => {
    vi.stubGlobal("navigator", { language: "xyz-XYZ" });
    
    const mod = await import("./i18n?test-init-unsupported");
    expect(mod.getActiveLanguage()).toBe("en");
    
    vi.unstubAllGlobals();
  });
});
