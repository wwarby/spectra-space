import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("App translation validation unit test", () => {
  it("verifies all keys in english have corresponding translations in all other languages", () => {
    const localesDir = path.resolve(__dirname, "../locales");
    const files = fs.readdirSync(localesDir);
    
    // Find the English file
    const enFilePath = path.join(localesDir, "en.json");
    const enContent = JSON.parse(fs.readFileSync(enFilePath, "utf8"));
    const englishKeys = Object.keys(enContent);
    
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
      throw new Error(
        `App translation validation failed:\n${failures.slice(0, 20).join("\n")}${
          failures.length > 20 ? `\n...and ${failures.length - 20} more errors` : ""
        }`
      );
    }
  });
});
