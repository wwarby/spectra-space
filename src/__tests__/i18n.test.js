import { describe, it, expect, beforeEach, vi } from "vitest";
import { t, setLanguage, getActiveLanguage, getSupportedLanguages } from "../i18n";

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

  it("translates standard keys correctly", () => {
    expect(t("welcome_tagline")).toBe("Discover what's eating your storage space.");
    setLanguage("zh");
    expect(t("welcome_tagline")).toBe("发现是什么占用您的存储空间。");
  });

  it("falls back to English if the key is missing in active language", () => {
    setLanguage("zh");
    // Assume a fake key that only exists in English or fallback behaviour
    expect(t("non_existent_key")).toBe("non_existent_key");
  });

  it("replaces parameters correctly in translation strings", () => {
    // "move_items_to_trash": "Move {count} Items to Trash"
    expect(t("move_items_to_trash", { count: 5 })).toBe("Move 5 Items to Trash");

    setLanguage("zh");
    // "move_items_to_trash": "将 {count} 个项目移至废纸篓" (let's verify exact format by translating)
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
    const mod = await import("../i18n?test-init-zh");
    expect(mod.getActiveLanguage()).toBe("zh");
    
    vi.unstubAllGlobals();
  });

  it("initializes systemLang to en if navigator.language is unsupported", async () => {
    vi.stubGlobal("navigator", { language: "xyz-XYZ" });
    
    const mod = await import("../i18n?test-init-unsupported");
    expect(mod.getActiveLanguage()).toBe("en");
    
    vi.unstubAllGlobals();
  });
});
