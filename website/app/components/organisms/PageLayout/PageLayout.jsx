"use client";

import Link from 'next/link';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import Logo from '../../atoms/Logo/Logo';
import styles from './PageLayout.module.css';

/**
 * PageLayout wraps every page with the site header, glow background, and footer.
 *
 * @param {boolean} noNav - When true, replaces the full header/footer with a
 *   logo-only minimal bar. Used on high-conversion pages like /pricing where
 *   navigation distractions reduce conversion rate.
 */
export default function PageLayout({ children, lang, dict, noNav = false }) {
  const t = (key) => dict?.[key] || key;
  const homeHref = lang === 'en' ? '/' : `/${lang}`;

  return (
    <div className={styles['app-container']}>
      <div className={styles['glow-wrapper']}>
        <div className={`${styles.glow} ${styles['glow-1']}`}></div>
        <div className={`${styles.glow} ${styles['glow-2']}`}></div>
        <div className={`${styles.glow} ${styles['glow-3']}`}></div>
      </div>

      {noNav ? (
        <div className={styles['minimal-header']}>
          <Link href={homeHref} className={styles['minimal-logo']} aria-label="SpectraSpace — back to homepage">
            <Logo />
            <span className={styles['minimal-logo-text']}>SpectraSpace</span>
          </Link>
        </div>
      ) : (
        <Header lang={lang} t={t} />
      )}

      <main className={styles['main-content']}>
        {children}
      </main>

      {!noNav && <Footer lang={lang} t={t} />}
    </div>
  );
}
