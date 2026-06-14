"use client";

import Link from 'next/link';
import { HardDrive, FolderOpen, Trash2, ShieldCheck, Lock } from 'lucide-react';
import Badge from '../../atoms/Badge/Badge';
import styles from './HomePage.module.css';

export default function HomePage({ lang, t }) {
  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  return (
    <>
      <section className={styles['hero-section']}>
        <div className={styles['hero-content']}>
          <Badge variant="primary">{t('tagline_badge')}</Badge>
          <h1 className={styles['hero-title']}>{t('hero_title')}</h1>
          <p className={styles['hero-subtitle']}>{t('hero_subtitle')}</p>
          <div className={styles['hero-actions']}>
            <a 
              href="https://apps.apple.com/app/id6779937344" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="btn btn-primary"
            >
              <HardDrive size={18} />
              {t('btn_download')}
            </a>
            <Link href={getLocalizedLink('get-started')} className="btn btn-secondary">
              {t('btn_get_started')}
            </Link>
          </div>
        </div>

        <div className={styles['hero-visual']}>
          <div className={styles['visual-dashboard']}>
            <div className={styles['dashboard-header']}>
              <span className={`${styles.dot} ${styles['dot-r']}`}></span>
              <span className={`${styles.dot} ${styles['dot-y']}`}></span>
              <span className={`${styles.dot} ${styles['dot-g']}`}></span>
              <div className={styles['dashboard-title']}>SpectraSpace - /Users/demo-user</div>
            </div>
            <div className={styles['dashboard-body']}>
              <div className={styles['disk-rings']}>
                <div className={styles['outer-ring']}>
                  <div className={`${styles.slice} ${styles['slice-1']}`}></div>
                  <div className={`${styles.slice} ${styles['slice-2']}`}></div>
                  <div className={`${styles.slice} ${styles['slice-3']}`}></div>
                  <div className={styles['inner-ring']}>
                    <div className={styles['center-hole']}>
                      <span className={styles['hole-title']}>512 GB</span>
                      <span className={styles['hole-desc']}>{t('dash_ssd_total')}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className={styles['bar-visualizer']}>
                <div className={styles['bar-row']}>
                  <span className={styles['bar-label']}>{t('dash_media')}</span>
                  <div className={styles['bar-container']}>
                    <div className={`${styles['bar-fill']} ${styles['fill-media']}`} style={{ width: '68%' }}></div>
                  </div>
                  <span className={styles['bar-val']}>115.6 GB</span>
                </div>
                <div className={styles['bar-row']}>
                  <span className={styles['bar-label']}>{t('dash_archives')}</span>
                  <div className={styles['bar-container']}>
                    <div className={`${styles['bar-fill']} ${styles['fill-archives']}`} style={{ width: '45%' }}></div>
                  </div>
                  <span className={styles['bar-val']}>76.2 GB</span>
                </div>
                <div className={styles['bar-row']}>
                  <span className={styles['bar-label']}>{t('dash_code')}</span>
                  <div className={styles['bar-container']}>
                    <div className={`${styles['bar-fill']} ${styles['fill-code']}`} style={{ width: '30%' }}></div>
                  </div>
                  <span className={styles['bar-val']}>51.2 GB</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles['features-section']}>
        <div className={styles['section-header']}>
          <h2>{t('features_title')}</h2>
          <p>{t('features_subtitle')}</p>
        </div>
        <div className={styles['features-grid']}>
          <div className={styles['feature-card']}>
            <FolderOpen className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
            <h3>{t('feat_1_title')}</h3>
            <p>{t('feat_1_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <Trash2 className={`${styles['feat-icon']} ${styles['icon-red']}`} size={32} />
            <h3>{t('feat_2_title')}</h3>
            <p>{t('feat_2_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <ShieldCheck className={`${styles['feat-icon']} ${styles['icon-green']}`} size={32} />
            <h3>{t('feat_3_title')}</h3>
            <p>{t('feat_3_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <Lock className={`${styles['feat-icon']} ${styles['icon-blue']}`} size={32} />
            <h3>{t('feat_4_title')}</h3>
            <p>{t('feat_4_desc')}</p>
          </div>
        </div>
      </section>
    </>
  );
}
