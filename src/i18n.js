import languages from './languages.json';
import en from './locales/en.json';
import zh from './locales/zh.json';
import ja from './locales/ja.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import ko from './locales/ko.json';
import es from './locales/es.json';
import it from './locales/it.json';
import pt from './locales/pt.json';
import ru from './locales/ru.json';
import nl from './locales/nl.json';
import sv from './locales/sv.json';
import ar from './locales/ar.json';
import da from './locales/da.json';
import fi from './locales/fi.json';
import no from './locales/no.json';
import tr from './locales/tr.json';
import pl from './locales/pl.json';
import th from './locales/th.json';
import vi from './locales/vi.json';
import id from './locales/id.json';
import ms from './locales/ms.json';
import el from './locales/el.json';
import hu from './locales/hu.json';
import cs from './locales/cs.json';
import ro from './locales/ro.json';
import uk from './locales/uk.json';
import hr from './locales/hr.json';
import sk from './locales/sk.json';
import ca from './locales/ca.json';
import he from './locales/he.json';
import hi from './locales/hi.json';
import bg from './locales/bg.json';
import et from './locales/et.json';
import lv from './locales/lv.json';
import lt from './locales/lt.json';
import sl from './locales/sl.json';
import sr from './locales/sr.json';
import is from './locales/is.json';
import ga from './locales/ga.json';
import sq from './locales/sq.json';
import mk from './locales/mk.json';
import sw from './locales/sw.json';
import cy from './locales/cy.json';
import lb from './locales/lb.json';
import af from './locales/af.json';
import tl from './locales/tl.json';
import ta from './locales/ta.json';
import te from './locales/te.json';
import eu from './locales/eu.json';
import gl from './locales/gl.json';
import mt from './locales/mt.json';
import bn from './locales/bn.json';
import gu from './locales/gu.json';
import kn from './locales/kn.json';
import ml from './locales/ml.json';
import mr from './locales/mr.json';
import or from './locales/or.json';
import pa from './locales/pa.json';
import ur from './locales/ur.json';

const translations = {
  "en": en,
  "zh": zh,
  "ja": ja,
  "de": de,
  "fr": fr,
  "ko": ko,
  "es": es,
  "it": it,
  "pt": pt,
  "ru": ru,
  "nl": nl,
  "sv": sv,
  "ar": ar,
  "da": da,
  "fi": fi,
  "no": no,
  "tr": tr,
  "pl": pl,
  "th": th,
  "vi": vi,
  "id": id,
  "ms": ms,
  "el": el,
  "hu": hu,
  "cs": cs,
  "ro": ro,
  "uk": uk,
  "hr": hr,
  "sk": sk,
  "ca": ca,
  "he": he,
  "hi": hi,
  "bg": bg,
  "et": et,
  "lv": lv,
  "lt": lt,
  "sl": sl,
  "sr": sr,
  "is": is,
  "ga": ga,
  "sq": sq,
  "mk": mk,
  "sw": sw,
  "cy": cy,
  "lb": lb,
  "af": af,
  "tl": tl,
  "ta": ta,
  "te": te,
  "eu": eu,
  "gl": gl,
  "mt": mt,
  "bn": bn,
  "gu": gu,
  "kn": kn,
  "ml": ml,
  "mr": mr,
  "or": or,
  "pa": pa,
  "ur": ur,
};

// Codes that systems use for languages the app files under another code
const ALIASES = { nb: "no", nn: "no", fil: "tl", iw: "he", in: "id" };

/** The app's language for a system tag such as "de-AT" or "nb-NO", or null. */
export function matchLanguage(tag) {
  const base = String(tag || "").toLowerCase().split(/[-_]/)[0];
  const code = ALIASES[base] || base;
  return Object.hasOwn(translations, code) ? code : null;
}

/**
 * The first of the person's preferred languages that the app has. The Mac app is given the
 * system's own list (see src-tauri/src/language.rs), because a web view may report only English.
 */
export function detectLanguage() {
  const nav = typeof navigator === "undefined" ? {} : navigator;
  const own = typeof window === "undefined" ? null : window.__SYSTEM_LANGUAGES__;
  const preferred = own?.length ? own : nav.languages?.length ? nav.languages : [nav.language];
  for (const tag of preferred) {
    const code = matchLanguage(tag);
    if (code) return code;
  }
  return "en";
}

const CHOICE_KEY = "spectra-space-language-choice";
const OLD_KEY = "spectra-space-language";

/** The language the person picked, or null if the app follows the system. */
export function getLanguageChoice() {
  // Versions up to 2026.12.2 saved the detected language as if it had been picked, and could
  // detect English wrongly, so a saved "en" isn't evidence of a choice.
  const old = localStorage.getItem(OLD_KEY);
  if (old !== null) {
    localStorage.removeItem(OLD_KEY);
    if (old !== "en" && localStorage.getItem(CHOICE_KEY) === null) localStorage.setItem(CHOICE_KEY, old);
  }
  const choice = localStorage.getItem(CHOICE_KEY);
  return choice !== null && Object.hasOwn(translations, choice) ? choice : null;
}

/** Remembers a picked language; null goes back to following the system. */
export function saveLanguageChoice(code) {
  if (code) localStorage.setItem(CHOICE_KEY, code);
  else localStorage.removeItem(CHOICE_KEY);
}

let activeLang = detectLanguage();

export function setLanguage(langCode) {
  if (Object.hasOwn(translations, langCode)) {
    activeLang = langCode;
  }
}

export function getActiveLanguage() {
  return activeLang;
}

export function getSupportedLanguages() {
  return Object.keys(translations);
}

/** Text direction of the active language. */
export function getDirection() {
  return languages.find((l) => l.code === activeLang)?.dir ?? "ltr";
}

/** An arrow key as it would be in a left-to-right layout, where right means onwards. */
export function logicalArrow(key) {
  if (getDirection() !== "rtl") return key;
  return { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" }[key] ?? key;
}

/** Menu bar labels in the active language, by the names used in src-tauri/src/menu.rs. */
export function menuLabels() {
  const keys = [
    "about_title", "menu_check_updates", "menu_quit", "menu_file", "open", "reveal_in_finder", "quick_view",
    "copy_full_path", "move_to_trash", "scan_home", "menu_select_folder", "scan_disk", "menu_reset_warnings",
    "menu_edit", "menu_select_all", "language", "language_auto"
  ];
  return Object.fromEntries(keys.map((key) => [key, t(key)]));
}

export function t(key, replacements = {}) {
  const langDict = translations[activeLang] || translations.en;
  let text = langDict[key] || translations.en[key] || key;

  Object.entries(replacements).forEach(([k, v]) => {
    text = text.replace(`{${k}}`, () => v);
  });

  return text;
}

export { languages };
