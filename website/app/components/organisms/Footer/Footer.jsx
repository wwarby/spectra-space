"use client";

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';

export default function Footer({ lang, dict }) {
  const t = (key) => dict?.[key] || key;
  const [showDevMenu, setShowDevMenu] = useState(false);
  const devMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (devMenuRef.current && !devMenuRef.current.contains(event.target)) {
        setShowDevMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  const triggerJsError = () => {
    const obj = null;
    obj.triggerJsError();
  };

  const triggerPromiseRejection = () => {
    Promise.reject(new Error("Simulated Website Unhandled Promise Rejection"));
  };

  return (
    <footer className={styles['site-footer']}>
      <div className={styles['footer-container']} data-nosnippet>
        <div className={styles['footer-copyright-area']}>
          <span>{t('footer_text')}</span>
          {process.env.NODE_ENV === 'development' && (
            <div className={styles['dev-menu-wrapper']} ref={devMenuRef}>
              <button
                className={styles['dev-trigger-btn']}
                onClick={() => setShowDevMenu(!showDevMenu)}
                aria-expanded={showDevMenu}
                aria-haspopup="true"
              >
                ⚡ Dev
              </button>
              {showDevMenu && (
                <div className={styles['dev-flyout']}>
                  <div className={styles['dev-flyout-header']}>Simulate Dev Error</div>
                  <button className={styles['dev-flyout-item']} onClick={triggerJsError}>
                    JavaScript Error
                  </button>
                  <button className={styles['dev-flyout-item']} onClick={triggerPromiseRejection}>
                    Promise Rejection
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <nav className={styles['footer-links']} aria-label={t('aria_footer_navigation')}>
          <Link href={getLocalizedLink('privacy')}>{t('nav_privacy')}</Link>
          <Link href={getLocalizedLink('terms')}>{t('nav_terms')}</Link>
          <Link href={getLocalizedLink('license')}>{t('nav_license')}</Link>
          <Link href={getLocalizedLink('changelog')}>{t('nav_changelog')}</Link>
          <Link href={getLocalizedLink('pricing')}>{t('nav_pricing')}</Link>
          <Link href={getLocalizedLink('features')}>{t('nav_features')}</Link>
          <Link href={getLocalizedLink('faq')}>{t('nav_faq')}</Link>
          <Link href={getLocalizedLink('support')}>{t('nav_support')}</Link>
        </nav>
      </div>
    </footer>
  );
}
