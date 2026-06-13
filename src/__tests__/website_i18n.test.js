import { describe, it, expect } from "vitest";
import { translations } from "../../website/src/i18n";

describe("Website translation validation unit test", () => {
  it("verifies all keys in english have corresponding translations in all other languages", () => {
    const targetLangs = Object.keys(translations);
    expect(targetLangs).toContain("en");
    expect(targetLangs).toContain("tr");
    expect(targetLangs).toContain("da");

    const englishKeys = Object.keys(translations.en);
    expect(englishKeys.length).toBeGreaterThan(0);

    const failures = [];

    for (const lang of targetLangs) {
      if (lang === "en") continue;
      const langTranslations = translations[lang];

      for (const key of englishKeys) {
        const value = langTranslations[key];

        // Ensure key exists
        if (value === undefined) {
          failures.push(`Language "${lang}" is missing key "${key}"`);
          continue;
        }
      }
    }

    if (failures.length > 0) {
      throw new Error(
        `Translation validation failed:\n${failures.slice(0, 20).join("\n")}${
          failures.length > 20 ? `\n...and ${failures.length - 20} more errors` : ""
        }`
      );
    }
  });
});
