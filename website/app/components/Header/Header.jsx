"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Languages, Menu, X } from 'lucide-react';
import styles from './Header.module.css';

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

export default function Header({ lang, tab, t }) {
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLanguageChange = (newLang) => {
    let subpath = '';
    if (tab !== 'home') {
      subpath = `/${tab}`;
    }
    const newUrl = newLang === 'en' ? (subpath || '/') : `/${newLang}${subpath}`;
    router.push(newUrl);
  };

  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  return (
    <header className={styles['site-header']}>
      <div className={styles['nav-container']}>
        <Link href={getLocalizedLink('home')} className={styles['logo-section']}>
          <div className={styles['app-logo']}>
            <div className={`${styles.ring} ${styles['ring-outer']}`}></div>
            <div className={`${styles.ring} ${styles['ring-inner']}`}></div>
          </div>
          <span className={styles['logo-text']}>SpectraSpace</span>
        </Link>

        <nav className={styles['desktop-nav']}>
          <Link 
            href={getLocalizedLink('home')} 
            className={`${styles['nav-link']} ${tab === 'home' ? styles.active : ''}`}
          >
            {t('nav_home')}
          </Link>
          <Link 
            href={getLocalizedLink('get-started')} 
            className={`${styles['nav-link']} ${tab === 'get-started' ? styles.active : ''}`}
          >
            {t('nav_get_started')}
          </Link>
          <Link 
            href={getLocalizedLink('faq')} 
            className={`${styles['nav-link']} ${tab === 'faq' ? styles.active : ''}`}
          >
            {t('nav_faq')}
          </Link>
          <Link 
            href={getLocalizedLink('support')} 
            className={`${styles['nav-link']} ${tab === 'support' ? styles.active : ''}`}
          >
            {t('nav_support')}
          </Link>
        </nav>

        <div className={styles['header-actions']}>
          <div className={styles['lang-switcher']}>
            <Languages size={16} />
            <select 
              value={lang} 
              onChange={(e) => handleLanguageChange(e.target.value)}
              aria-label="Select Language"
            >
              {locales.map((l) => (
                <option key={l} value={l}>
                  {languageNames[l] || l.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <button 
            className={styles['mobile-menu-toggle']} 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className={styles['mobile-nav-drawer']}>
          <Link 
            href={getLocalizedLink('home')} 
            className={`${styles['mobile-nav-link']} ${tab === 'home' ? styles.active : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('nav_home')}
          </Link>
          <Link 
            href={getLocalizedLink('get-started')} 
            className={`${styles['mobile-nav-link']} ${tab === 'get-started' ? styles.active : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('nav_get_started')}
          </Link>
          <Link 
            href={getLocalizedLink('faq')} 
            className={`${styles['mobile-nav-link']} ${tab === 'faq' ? styles.active : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('nav_faq')}
          </Link>
          <Link 
            href={getLocalizedLink('support')} 
            className={`${styles['mobile-nav-link']} ${tab === 'support' ? styles.active : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {t('nav_support')}
          </Link>
        </div>
      )}
    </header>
  );
}
