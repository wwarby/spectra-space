"use client";

import styles from './InfoPageLayout.module.css';

export default function InfoPageLayout({ 
  visual, 
  title, 
  subtitle, 
  hideFrameOnMobile = false, 
  noFrame = false,
  children 
}) {
  const sectionClass = `${styles['info-page-section']} ${noFrame ? styles['no-frame'] : ''}`;

  return (
    <section className={sectionClass}>
      {(visual || title || subtitle) && (
        <div className={styles['info-page-header']}>
          {visual && <div className={styles['header-visual']}>{visual}</div>}
          {title && <h1>{title}</h1>}
          {subtitle && <span className={styles['last-updated']}>{subtitle}</span>}
        </div>
      )}
      
      {noFrame ? (
        <div className={styles['info-page-body-noframe']}>
          {children}
        </div>
      ) : (
        <div 
          className={`${styles['glass-panel']} ${hideFrameOnMobile ? styles['hide-frame-mobile'] : ''}`}
        >
          <div className={styles['info-page-body']}>
            {children}
          </div>
        </div>
      )}
    </section>
  );
}
