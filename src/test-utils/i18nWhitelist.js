/** Strings that may legitimately match English in other locales. */

export const SHARED_VALUES_WHITELIST = new Set([
  "SpectraSpace",
  "macOS",
  "Apple"
]);

export const ALLOWED_IDENTICAL_BY_KEY = {
  video: ["af", "cs", "da", "de", "es", "fi", "hr", "hu", "it", "lb", "lt", "lv", "ms", "nl", "no", "pl", "ro", "sk", "sl", "sv", "sw", "tr"],
  audio: ["de", "es", "fi", "fr", "hu", "it", "lb", "lt", "lv", "ms", "nl", "pl", "pt", "ro", "sk", "sl", "sv", "sw", "tr"],
  view_sunburst: ["ca", "cy", "da", "de", "el", "es", "fi", "fr", "ga", "gl", "hu", "id", "is", "it", "lb", "lt", "lv", "ms", "mt", "nl", "no", "pl", "pt", "ro", "sk", "sl", "sv", "tr", "vi"],
  system: ["da", "de", "lb", "nl", "no", "pl", "sv"],
  document: ["nl", "fr"],
  folder: ["ms", "pl"],
  table_header_direct: ["fr", "nl", "ro"],
  update_later: ["af", "nl"]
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
