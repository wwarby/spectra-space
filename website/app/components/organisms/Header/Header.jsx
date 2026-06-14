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
    { id: 'get-started', label: t('nav_get_started') },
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
      <div className={styles['nav-container']}>
        <Link href={getLocalizedLink('home')} className={styles['logo-section']}>
          <Logo />
          <span className={styles['logo-text']}>SpectraSpace</span>
        </Link>

        <nav className={styles['desktop-nav']}>
          {desktopNavElements}
        </nav>

        <div className={styles['header-actions']}>
          <LanguageSwitcher lang={lang} onChange={handle.languageChange} />

          <button 
            className={styles['mobile-menu-toggle']} 
            onClick={handle.toggleMobileMenu}
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className={styles['mobile-nav-drawer']}>
          {mobileNavElements}
        </div>
      )}
    </header>
  );
}
