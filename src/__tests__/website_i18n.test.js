import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

const SHARED_VALUES_WHITELIST = new Set([
  "Pro",
  "PRO",
  "SpectraSpace",
  "Tauri",
  "React",
  "Rust",
  "macOS",
  "Apple",
  "Sentry",
  "Safari",
  "Vite",
  "Next.js",
  "GitHub",
  "Mac App Store",
  "App Store",
  "Lemon Squeezy",
  "Vercel",
  "TestFlight",
  "iOS",
  "Android",
  "Linux",
  "Windows",
  "OS",
  "OS:",
  "CPU",
  "GPU",
  "RAM",
  "SSD",
  "MB",
  "GB",
  "KB",
  "B",
  "ID",
  "API",
  "URL",
  "DMG",
  "HMAC",
  "SHA-256",
  "JWT",
  "REST",
  "KV",
  "DNS",
  "Intel x86_64",
  "Apple Silicon (ARM64)",
  "FAQ",
  "your.email@example.com",
  "john@example.com",
  "John Doe",
  "e.g. SSMC-3V6FXZKP3L5-A3F8",
  "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
]);

const ALLOWED_IDENTICAL_BY_KEY = {
  video: ["af", "cs", "da", "de", "es", "fi", "hr", "hu", "it", "lb", "lt", "lv", "ms", "nl", "no", "pl", "ro", "sk", "sl", "sv", "sw", "tr"],
  audio: ["de", "es", "fi", "fr", "hu", "it", "lb", "lt", "lv", "ms", "nl", "pl", "pt", "ro", "sk", "sl", "sv", "sw", "tr"],
  view_sunburst: ["ca", "cy", "da", "de", "el", "es", "fi", "fr", "ga", "gl", "hu", "id", "is", "it", "lb", "lt", "lv", "ms", "mt", "nl", "no", "pl", "pt", "ro", "sk", "sl", "sv", "tr", "vi"],
  sandbox_title: ["de", "es", "fr", "it", "lb", "mk", "mt", "nl", "no", "pt", "sv"],
  ok: ["af", "ca", "da", "de", "es", "fi", "fr", "hr", "hu", "id", "is", "it", "lb", "lt", "lv", "ms", "mt", "nl", "no", "pl", "pt", "ro", "sk", "sl", "sq", "sv", "sw", "tr", "vi"],
  system: ["da", "de", "lb", "nl", "no", "pl", "sv"],
  document: ["nl", "fr"],
  about_website_link: ["da", "de", "nl", "no", "pt", "sv"],
  folder: ["ms", "pl"]
};

function isAllowedIdentical(value, key, lang) {
  if (SHARED_VALUES_WHITELIST.has(value)) {
    return true;
  }
  if (key && lang && ALLOWED_IDENTICAL_BY_KEY[key] && ALLOWED_IDENTICAL_BY_KEY[key].includes(lang)) {
    return true;
  }
  // Replace whitelisted terms with space
  let temp = value;
  const sortedWhitelist = Array.from(SHARED_VALUES_WHITELIST).sort((a, b) => b.length - a.length);
  for (const term of sortedWhitelist) {
    temp = temp.replaceAll(term, " ");
  }
  // Allow numbers, punctuation, templates (e.g. {count}), percent, etc.
  return /^[\d\s%\-/:.,(){}_|—+]*$/.test(temp.trim());
}

describe("Website translation validation unit test", () => {
  const localesDir = path.resolve(__dirname, "../../website/src/locales");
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
      throw new Error(`Website translation missing keys check failed:\n${failures.join("\n")}`);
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
      throw new Error(`Website translation extraneous keys check failed:\n${failures.join("\n")}`);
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
        `Website translation English leak check failed (found ${failures.length} leaks):\n${failures.slice(0, 30).join("\n")}${
          failures.length > 30 ? `\n...and ${failures.length - 30} more leaks.` : ""
        }`
      );
    }
  });

  it("verifies all SEO meta descriptions are between 110 and 160 characters in all languages", () => {
    const failures = [];
    const keysToCheck = [
      "hero_subtitle",
      "features_seo_desc",
      "pricing_seo_desc",
      "faq_subtitle",
      "support_seo_desc",
      "privacy_seo_desc",
      "terms_seo_desc",
      "license_seo_desc",
      "changelog_seo_desc",
      "thank_you_seo_desc",
      "claim_seo_desc",
      "get_started_seo_desc"
    ];

    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const filePath = path.join(localesDir, file);
      const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const lang = path.basename(file, ".json");

      for (const key of keysToCheck) {
        const val = content[key];
        if (val !== undefined) {
          const renderedVal = val.replace("{price}", "$9.99");
          const len = renderedVal.length;
          if (len < 110 || len > 160) {
            failures.push(`Language "${lang}" key "${key}" length is ${len} (must be 110-160 characters): "${val}"`);
          }
        }
      }
    }

    if (failures.length > 0) {
      throw new Error(
        `Website meta description length checks failed (found ${failures.length} issues):\n${failures.slice(0, 30).join("\n")}${
          failures.length > 30 ? `\n...and ${failures.length - 30} more issues.` : ""
        }`
      );
    }
  });
});
