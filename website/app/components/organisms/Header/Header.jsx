"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Logo from '../../atoms/Logo/Logo';
import LanguageSwitcher from '../../molecules/LanguageSwitcher/LanguageSwitcher';
import styles from './Header.module.css';

export default function Header({ lang, tab, t }) {
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  return (
    <header className={styles['site-header']}>
      <div className={styles['nav-container']}>
        <Link href={getLocalizedLink('home')} className={styles['logo-section']}>
          <Logo />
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
          <LanguageSwitcher lang={lang} onChange={(newLang) => {
            let subpath = '';
            if (tab !== 'home') {
              subpath = `/${tab}`;
            }
            const newUrl = newLang === 'en' ? (subpath || '/') : `/${newLang}${subpath}`;
            router.push(newUrl);
          }} />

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
