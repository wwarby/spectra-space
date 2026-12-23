/** Strings that may legitimately match English in other locales. */

export const SHARED_VALUES_WHITELIST = new Set([
  "SpectraSpace",
  "macOS",
  "Apple"
]);

export const ALLOWED_IDENTICAL_BY_KEY = {
  items_count: ["af"],
  item_count: ["af", "id", "ms", "pt", "tl"],
  video: ["af", "cs", "da", "de", "es", "id", "it", "lb", "lv", "ms", "nl", "no", "ro", "sk", "sq", "sv", "sw", "tl", "tr", "vi"],
  update_later: ["af", "nl"],
  document: ["ca", "fr", "nl", "ro"],
  system: ["cy", "de", "lb", "no", "pl", "tl"],
  about_version: ["da", "de", "fr", "sv"],
  view_sunburst: ["da", "de", "ms", "nl", "tl"],
  view_treemap: ["de", "fr", "nl", "tl"],
  column_name: ["de"],
  audio: ["de", "es", "fr", "id", "it", "lb", "lv", "ms", "nl", "pl", "ro", "sq", "tl"],
  code: ["de", "fr", "lb", "nl", "tl"],
  copies: ["fr"],
  image: ["fr"],
  archive: ["fr", "tl"],
  folder: ["id", "ms", "mt", "pl", "tl"],
  file: ["id", "it", "tl"],
  folder_count: ["id", "ms", "pl", "tl"],
  file_count_single: ["id", "it", "tl"],
  menu_file: ["id", "it", "tl"],
  menu_edit: ["id"],
  open: ["nl"]
};

export function isAllowedIdentical(value, key, lang) {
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
