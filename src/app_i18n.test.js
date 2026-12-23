import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { SHARED_VALUES_WHITELIST, ALLOWED_IDENTICAL_BY_KEY, isAllowedIdentical } from "./test-utils/i18nWhitelist";

describe("App translation validation unit test", () => {
  const localesDir = path.resolve(__dirname, "./locales");
  const files = fs.readdirSync(localesDir);
  const enFilePath = path.join(localesDir, "en.json");
  const enContent = JSON.parse(fs.readFileSync(enFilePath, "utf8"));
  const englishKeys = Object.keys(enContent);

  it("verifies all keys in english have corresponding translations in all other languages", () => {
    expect(englishKeys.length).toBeGreaterThan(0);
    const failures = [];

    for (const file of files) {
      if (file === "en.json" || !file.endsWith(".json")) continue;
      const filePath = path.join(localesDir, file);
      const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const lang = path.basename(file, ".json");

      for (const key of englishKeys) {
        if (content[key] === undefined) {
          failures.push(`Language "${lang}" is missing key "${key}"`);
        }
      }
    }

    if (failures.length > 0) {
      throw new Error(`App translation missing keys check failed:\n${failures.join("\n")}`);
    }
  });

  it("verifies there are no extra keys in other languages that are missing in english", () => {
    const failures = [];

    for (const file of files) {
      if (file === "en.json" || !file.endsWith(".json")) continue;
      const filePath = path.join(localesDir, file);
      const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const lang = path.basename(file, ".json");

      for (const key of Object.keys(content)) {
        if (enContent[key] === undefined) {
          failures.push(`Language "${lang}" contains extra key "${key}" that is missing in en.json`);
        }
      }
    }

    if (failures.length > 0) {
      throw new Error(`App translation extraneous keys check failed:\n${failures.join("\n")}`);
    }
  });

  it("verifies no English presentation strings leak into other locales unless whitelisted", () => {
    const failures = [];

    for (const file of files) {
      if (file === "en.json" || !file.endsWith(".json")) continue;
      const filePath = path.join(localesDir, file);
      const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const lang = path.basename(file, ".json");

      for (const key of englishKeys) {
        const enVal = enContent[key];
        const langVal = content[key];

        if (langVal !== undefined && langVal === enVal) {
          if (!isAllowedIdentical(enVal, key, lang)) {
            failures.push(`Language "${lang}" has untranslated English value for key "${key}": "${enVal}"`);
          }
        }
      }
    }

    if (failures.length > 0) {
      throw new Error(
        `App translation English leak check failed (found ${failures.length} leaks):\n${failures.slice(0, 30).join("\n")}${
          failures.length > 30 ? `\n...and ${failures.length - 30} more leaks.` : ""
        }`
      );
    }
  });
});

describe("Strings used in the code", () => {
  const files = fs.readdirSync(__dirname, { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !f.includes("test"));
  const en = JSON.parse(fs.readFileSync(path.resolve(__dirname, "locales/en.json"), "utf8"));

  it("are all in en.json", () => {
    const missing = files.flatMap((file) =>
      [...fs.readFileSync(path.resolve(__dirname, file), "utf8").matchAll(/\bt\("(\w+)"/g)]
        .filter(([, key]) => !(key in en))
        .map(([, key]) => `${file}: ${key}`)
    );
    expect(missing).toEqual([]);
  });

  it("keep their placeholders in every language", () => {
    const placeholders = (text) => (text.match(/\{\w+\}/g) || []).sort().join();
    const wrong = fs.readdirSync(path.resolve(__dirname, "locales")).flatMap((file) => {
      const locale = JSON.parse(fs.readFileSync(path.resolve(__dirname, "locales", file), "utf8"));
      return Object.keys(en).filter((key) => placeholders(en[key]) !== placeholders(locale[key])).map((key) => `${file}: ${key}`);
    });
    expect(wrong).toEqual([]);
  });

  it("match what macOS is told: its language list and permission prompt", () => {
    const apple = { zh: "zh-Hans", tl: "fil" };
    const plist = fs.readFileSync(path.resolve(__dirname, "../src-tauri/Info.plist"), "utf8");
    for (const file of fs.readdirSync(path.resolve(__dirname, "locales"))) {
      const code = path.basename(file, ".json");
      const locale = JSON.parse(fs.readFileSync(path.resolve(__dirname, "locales", file), "utf8"));
      const folder = `../src-tauri/lproj/${apple[code] ?? code}.lproj/InfoPlist.strings`;
      expect(plist).toContain(`<string>${apple[code] ?? code}</string>`);
      expect(fs.readFileSync(path.resolve(__dirname, folder), "utf8"))
        .toBe(`"NSAppleEventsUsageDescription" = ${JSON.stringify(locale.finder_permission)};\n`);
    }
  });
});

// Verify the shared whitelist export has the expected shape (smoke test)
describe("Shared i18n whitelist utility", () => {
  it("exports a SHARED_VALUES_WHITELIST Set with known brand names", () => {
    expect(SHARED_VALUES_WHITELIST).toBeInstanceOf(Set);
    expect(SHARED_VALUES_WHITELIST.has("SpectraSpace")).toBe(true);
  });

  it("exports ALLOWED_IDENTICAL_BY_KEY map with correct structure", () => {
    expect(typeof ALLOWED_IDENTICAL_BY_KEY).toBe("object");
    expect(Array.isArray(ALLOWED_IDENTICAL_BY_KEY.video)).toBe(true);
  });

  it("isAllowedIdentical allows whitelisted values", () => {
    expect(isAllowedIdentical("SpectraSpace", "some_key", "de")).toBe(true);
    expect(isAllowedIdentical("macOS", "some_key", "fr")).toBe(true);
  });

  it("isAllowedIdentical allows key+lang specific exceptions", () => {
    expect(isAllowedIdentical("video", "video", "de")).toBe(true);
  });

  it("isAllowedIdentical rejects untranslated English text", () => {
    expect(isAllowedIdentical("Discover what's eating your storage space.", "welcome_tagline", "de")).toBe(false);
  });
});
