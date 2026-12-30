import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

// The website (docs/) is built by Jekyll on GitHub Pages; this checks what it is built from.
const docs = path.resolve(__dirname, "../docs");
const read = (file) => fs.readFileSync(path.join(docs, file), "utf8");
const json = (file) => JSON.parse(read(file));
const languages = json("_data/languages.json");
const en = json("_data/i18n/en.json");
const marks = (text) => (text.match(/\{\w+\}|<\/?a>/g) || []).sort().join();

describe("website languages", () => {
  it("are the app's, in the same order", () => {
    const app = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../src/languages.json"), "utf8"));
    expect(languages.map(({ code, name, dir }) => ({ code, name, dir }))).toEqual(app);
  });

  it("has no text file without a language", () => {
    const files = fs.readdirSync(path.join(docs, "_data/i18n")).map((f) => path.basename(f, ".json"));
    expect(files.sort()).toEqual(languages.map((l) => l.code).sort());
  });

  it.each(languages.map((l) => l.code))("%s has every string and page", (code) => {
    const text = json(`_data/i18n/${code}.json`);
    expect(Object.keys(text)).toEqual(Object.keys(en));
    for (const key of Object.keys(en)) {
      expect(text[key].trim(), key).not.toBe("");
      expect(marks(text[key]), key).toBe(marks(en[key]));
    }
    expect(text.title.length).toBeLessThanOrEqual(60);
    const folder = code === "en" ? "" : `${code}/`;
    for (const page of ["index.html", "privacy.html"]) expect(read(folder + page)).toContain(`lang: "${code}"`);
  });

  it("uses only strings that exist, and all of them", () => {
    const source = ["_layouts/base.html", "_layouts/home.html", "_layouts/privacy.html", "_includes/lang-menu.html",
      "_includes/structured-data.html", "404.html"].map(read).join("\n");
    const used = new Set([...source.matchAll(/\bt\.(\w+)/g)].map(([, key]) => key));
    for (const [, key] of read("site.js").matchAll(/(?:text\.|fill\(")(\w+)/g)) used.add(key);
    expect([...used].filter((key) => !(key in en))).toEqual([]);
    expect(Object.keys(en).filter((key) => !used.has(key))).toEqual([]);
  });
});
