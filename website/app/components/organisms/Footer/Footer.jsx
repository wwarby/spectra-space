"use client";

import Link from 'next/link';
import styles from './Footer.module.css';

export default function Footer({ lang, t }) {
  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  return (
    <footer className={styles['site-footer']}>
      <div className={styles['footer-container']} data-nosnippet>
        <span>{t('footer_text')}</span>
        <nav className={styles['footer-links']} aria-label={t('aria_footer_navigation')}>
          <Link href={getLocalizedLink('privacy')}>{t('nav_privacy')}</Link>
          <Link href={getLocalizedLink('terms')}>{t('nav_terms')}</Link>
          <Link href={getLocalizedLink('license')}>{t('nav_license')}</Link>
          <Link href={getLocalizedLink('features')}>{t('nav_features')}</Link>
          <Link href={getLocalizedLink('faq')}>{t('nav_faq')}</Link>
          <Link href={getLocalizedLink('support')}>{t('nav_support')}</Link>
        </nav>
      </div>
    </footer>
  );
}
