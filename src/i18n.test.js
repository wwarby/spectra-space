import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  t, setLanguage, getActiveLanguage, getSupportedLanguages, matchLanguage, detectLanguage, getLanguageChoice,
  saveLanguageChoice, getDirection, logicalArrow, menuLabels, languages
} from "./i18n";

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

describe("choosing the language", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete window.__SYSTEM_LANGUAGES__;
    localStorage.clear();
    setLanguage("en");
  });

  it("matches system tags, including codes the app files under another name", () => {
    expect(["de-AT", "nb-NO", "nn", "fil-PH", "zh-Hant-TW", "iw", "pt_PT"].map(matchLanguage))
      .toEqual(["de", "no", "no", "tl", "zh", "he", "pt"]);
    expect([undefined, "", "xx", "constructor"].map(matchLanguage)).toEqual([null, null, null, null]);
  });

  it("takes the first preferred language it has", () => {
    vi.stubGlobal("navigator", { languages: ["kk-KZ", "tr-TR", "en-US"], language: "kk-KZ" });
    expect(detectLanguage()).toBe("tr");
  });

  it("trusts the system's list over the web view's", () => {
    vi.stubGlobal("navigator", { languages: ["en-US"], language: "en-US" });
    window.__SYSTEM_LANGUAGES__ = ["uk-UA", "en-GB"];
    expect(detectLanguage()).toBe("uk");
  });

  it("remembers a choice until it is cleared", () => {
    expect(getLanguageChoice()).toBeNull();
    saveLanguageChoice("sw");
    expect(getLanguageChoice()).toBe("sw");
    saveLanguageChoice(null);
    expect(getLanguageChoice()).toBeNull();
  });

  it("keeps a language saved by an older version, unless it is English", () => {
    localStorage.setItem("spectra-space-language", "fr");
    expect(getLanguageChoice()).toBe("fr");
    expect(localStorage.getItem("spectra-space-language")).toBeNull();
    saveLanguageChoice(null);
    localStorage.setItem("spectra-space-language", "en");
    expect(getLanguageChoice()).toBeNull();
  });

  it("knows which languages run right to left", () => {
    expect(languages.filter((l) => l.dir === "rtl").map((l) => l.code).sort()).toEqual(["ar", "he", "ur"]);
    expect(getDirection()).toBe("ltr");
    expect(logicalArrow("ArrowLeft")).toBe("ArrowLeft");
    setLanguage("ar");
    expect(getDirection()).toBe("rtl");
    expect(["ArrowLeft", "ArrowRight", "ArrowUp"].map(logicalArrow)).toEqual(["ArrowRight", "ArrowLeft", "ArrowUp"]);
  });

  it("lists every locale file once", () => {
    expect(languages.map((l) => l.code).sort()).toEqual(getSupportedLanguages().sort());
  });

  it("translates the menu bar", () => {
    setLanguage("de");
    expect(menuLabels().menu_file).toBe("Ablage");
  });

  it("puts names in as they are", () => {
    expect(t("confirm_trash_single", { name: "$& $1" })).toContain("$& $1");
  });
});
