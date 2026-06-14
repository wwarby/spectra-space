"use client";

import { Languages } from 'lucide-react';
import styles from './LanguageSwitcher.module.css';

const languageNames = {
  en: "English", zh: "简体中文", ja: "日本語", de: "Deutsch", fr: "Français",
  ko: "한국어", es: "Español", it: "Italiano", pt: "Português", ru: "Русский",
  nl: "Nederlands", sv: "Svenska", ar: "العربية", da: "Dansk", fi: "Suomi",
  no: "Norsk", tr: "Türkçe", pl: "Polski", th: "ไทย", vi: "Tiếng Việt",
  id: "Bahasa Indonesia", ms: "Bahasa Melayu", el: "Ελληνικά", hu: "Magyar",
  cs: "Čeština", ro: "Română", uk: "Українська", hr: "Hrvatski", sk: "Slovenčina",
  ca: "Català", he: "עברית", hi: "हिन्दी", bg: "Български", et: "Eesti",
  lv: "Latviešu", lt: "Lietuvių", sl: "Slovenščina", sr: "Српски", is: "Íslenska",
  ga: "Gaeilge", sq: "Shqip", mk: "Македонски", sw: "Kiswahili", cy: "Cymraeg",
  lb: "Lëtzebuergesch", af: "Afrikaans", tl: "Tagalog", ta: "தமிழ்", te: "తెలుగు",
  eu: "Euskara", gl: "Galego", mt: "Malti", bn: "বাংলা", gu: "ગુજરાતી",
  kn: "ಕನ್ನಡ", ml: "മലയാളം", mr: "मराठी", or: "ଓଡ଼ିଆ", pa: "ਪੰਜਾਬੀ", ur: "اردو"
};

const locales = [
  'en', 'zh', 'ja', 'de', 'fr', 'ko', 'es', 'it', 'pt', 'ru', 'nl', 'sv', 'ar', 
  'da', 'fi', 'no', 'tr', 'pl', 'th', 'vi', 'id', 'ms', 'el', 'hu', 'cs', 'ro', 
  'uk', 'hr', 'sk', 'ca', 'he', 'hi', 'bg', 'et', 'lv', 'lt', 'sl', 'sr', 'is', 
  'ga', 'sq', 'mk', 'sw', 'cy', 'lb', 'af', 'tl', 'ta', 'te', 'eu', 'gl', 'mt', 
  'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ur'
];

export default function LanguageSwitcher({ lang, onChange }) {
  const handle = {
    change(e) {
      onChange(e.target.value);
    }
  };

  const optionElements = locales.map((l) => (
    <option key={l} value={l}>
      {languageNames[l] || l.toUpperCase()}
    </option>
  ));

  return (
    <div className={styles['lang-switcher']}>
      <Languages size={16} aria-hidden="true" />
      <select 
        value={lang} 
        onChange={handle.change}
        aria-label="Select Language"
      >
        {optionElements}
      </select>
    </div>
  );
}
