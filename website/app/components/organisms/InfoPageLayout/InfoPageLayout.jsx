"use client";

import styles from './InfoPageLayout.module.css';

export default function InfoPageLayout({ 
  visual, 
  title, 
  subtitle, 
  hideFrameOnMobile = false, 
  children 
}) {
  return (
    <section className={styles['info-page-section']}>
      <div className={styles['info-page-header']}>
        {visual && <div className={styles['header-visual']}>{visual}</div>}
        <h1>{title}</h1>
        {subtitle && <span className={styles['last-updated']}>{subtitle}</span>}
      </div>
      <div 
        className={`${styles['glass-panel']} ${hideFrameOnMobile ? styles['hide-frame-mobile'] : ''}`}
      >
        <div className={styles['info-page-body']}>
          {children}
        </div>
      </div>
    </section>
  );
}
