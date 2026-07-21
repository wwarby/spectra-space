"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import Logo from '../../atoms/Logo/Logo';
import Button from '../../atoms/Button/Button';
import LanguageSwitcher from '../../molecules/LanguageSwitcher/LanguageSwitcher';
import styles from './Header.module.css';

export default function Header({ lang, dict }) {
  const t = (key) => dict?.[key] || key;
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Determine active tab from pathname
  let tab = 'home';
  if (pathname) {
    const segments = pathname.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1];
    if (lastSegment && ['features', 'faq', 'support', 'privacy', 'terms', 'license', 'pricing', 'changelog'].includes(lastSegment)) {
      tab = lastSegment;
    }
  }

  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  const handle = {
    toggleMobileMenu() {
      setIsMobileMenuOpen(prev => !prev);
    },
    mobileMenuClose() {
      setIsMobileMenuOpen(false);
    },
    languageChange(newLang) {
      let subpath = '';
      if (tab !== 'home') {
        subpath = `/${tab}`;
      }
      const newUrl = newLang === 'en' ? (subpath || '/') : `/${newLang}${subpath}`;
      router.push(newUrl);
    }
  };

  const navItems = [
    { id: 'home', label: t('nav_home') },
    { id: 'features', label: t('nav_features') },
    { id: 'pricing', label: t('nav_pricing') },
    { id: 'faq', label: t('nav_faq') },
    { id: 'support', label: t('nav_support') }
  ];

  const desktopNavElements = navItems.map((item) => (
    <Link 
      key={item.id}
      href={getLocalizedLink(item.id)} 
      className={`${styles['nav-link']} ${tab === item.id ? styles.active : ''}`}
    >
      {item.label}
    </Link>
  ));

  const mobileNavElements = navItems.map((item) => (
    <Link 
      key={item.id}
      href={getLocalizedLink(item.id)} 
      className={`${styles['mobile-nav-link']} ${tab === item.id ? styles.active : ''}`}
      onClick={handle.mobileMenuClose}
    >
      {item.label}
    </Link>
  ));

  return (
    <header className={styles['site-header']}>
      <div className={styles['nav-container']} data-nosnippet>
        <Link href={getLocalizedLink('home')} className={styles['logo-section']}>
          <Logo />
          <span className={styles['logo-text']}>SpectraSpace</span>
        </Link>

        <nav className={styles['desktop-nav']} aria-label={t('aria_main_navigation')}>
          {desktopNavElements}
        </nav>

        <div className={styles['header-actions']}>
          <Button
            href={getLocalizedLink('pricing')}
            variant="header-cta"
            className={styles['header-cta-btn']}
            aria-label={t('btn_header_get_pro')}
          >
            {t('btn_header_get_pro')}
          </Button>
          <LanguageSwitcher lang={lang} onChange={handle.languageChange} t={t} />

          <button 
            className={styles['mobile-menu-toggle']} 
            onClick={handle.toggleMobileMenu}
            aria-label={t('aria_toggle_menu')}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <nav className={styles['mobile-nav-drawer']} aria-label={t('aria_mobile_navigation')}>
          {mobileNavElements}
          <Button
            href={getLocalizedLink('pricing')}
            variant="primary"
            size="sm"
            className={styles['mobile-cta-btn']}
            onClick={handle.mobileMenuClose}
          >
            {t('btn_header_get_pro')}
          </Button>
        </nav>
      )}
    </header>
  );
}
