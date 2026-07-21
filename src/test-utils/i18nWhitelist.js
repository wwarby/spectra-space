/**
 * Shared i18n test utilities for both app and website translation validation tests.
 *
 * Extracted to avoid DRY violation between app_i18n.test.js and website_i18n.test.js.
 */

export const SHARED_VALUES_WHITELIST = new Set([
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

export const ALLOWED_IDENTICAL_BY_KEY = {
  video: ["af", "cs", "da", "de", "es", "fi", "hr", "hu", "it", "lb", "lt", "lv", "ms", "nl", "no", "pl", "ro", "sk", "sl", "sv", "sw", "tr"],
  audio: ["de", "es", "fi", "fr", "hu", "it", "lb", "lt", "lv", "ms", "nl", "pl", "pt", "ro", "sk", "sl", "sv", "sw", "tr"],
  view_sunburst: ["ca", "cy", "da", "de", "el", "es", "fi", "fr", "ga", "gl", "hu", "id", "is", "it", "lb", "lt", "lv", "ms", "mt", "nl", "no", "pl", "pt", "ro", "sk", "sl", "sv", "tr", "vi"],
  sandbox_title: ["de", "es", "fr", "it", "lb", "mk", "mt", "nl", "no", "pt", "sv"],
  ok: ["af", "ca", "da", "de", "es", "fi", "fr", "hr", "hu", "id", "is", "it", "lb", "lt", "lv", "ms", "mt", "nl", "no", "pl", "pt", "ro", "sk", "sl", "sq", "sv", "sw", "tr", "vi"],
  system: ["da", "de", "lb", "nl", "no", "pl", "sv"],
  document: ["nl", "fr"],
  about_website_link: ["da", "de", "nl", "no", "pt", "sv"],
  folder: ["ms", "pl"],
  table_header_direct: ["fr", "nl", "ro"]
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
