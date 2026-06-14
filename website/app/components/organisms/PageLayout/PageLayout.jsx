"use client";

import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import styles from './PageLayout.module.css';

export default function PageLayout({ children, lang, dict }) {
  const t = (key) => dict?.[key] || key;

  return (
    <div className={styles['app-container']}>
      <div className={styles['glow-wrapper']}>
        <div className={`${styles.glow} ${styles['glow-1']}`}></div>
        <div className={`${styles.glow} ${styles['glow-2']}`}></div>
        <div className={`${styles.glow} ${styles['glow-3']}`}></div>
      </div>

      <Header lang={lang} t={t} />

      <main className={styles['main-content']}>
        {children}
      </main>

      <Footer lang={lang} t={t} />
    </div>
  );
}
