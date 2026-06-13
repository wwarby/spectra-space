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

// Simple helper to get user browser language code
let systemLang = "en";
if (typeof navigator !== "undefined" && navigator.language) {
  const code = navigator.language.split("-")[0].toLowerCase();
  if (translations[code]) {
    systemLang = code;
  }
}

export function setLanguage(langCode) {
  if (translations[langCode]) {
    systemLang = langCode;
  }
}

export function getActiveLanguage() {
  return systemLang;
}

export function getSupportedLanguages() {
  return Object.keys(translations);
}

export function t(key, replacements = {}) {
  const langDict = translations[systemLang] || translations.en;
  let text = langDict[key] || translations.en[key] || key;
  
  Object.entries(replacements).forEach(([k, v]) => {
    text = text.replace(`{${k}}`, v);
  });
  
  return text;
}
