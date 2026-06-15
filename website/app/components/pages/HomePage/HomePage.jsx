"use client";

import { FolderOpen, Columns, List, LayoutGrid, PieChart, Copy } from 'lucide-react';
import Badge from '../../atoms/Badge/Badge';
import Button from '../../atoms/Button/Button';
import styles from './HomePage.module.css';

export default function HomePage({ lang, dict }) {
  const t = (key) => dict?.[key] || key;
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
            <Button href="https://apps.apple.com/app/id6779937344" variant="primary">
              <FolderOpen size={18} />
              {t('btn_download')}
            </Button>
            <Button href={getLocalizedLink('get-started')} variant="secondary">
              {t('btn_get_started')}
            </Button>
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
                    <div className={`${styles['bar-fill']} ${styles['fill-media']}`}></div>
                  </div>
                  <span className={styles['bar-val']}>115.6 GB</span>
                </div>
                <div className={styles['bar-row']}>
                  <span className={styles['bar-label']}>{t('dash_archives')}</span>
                  <div className={styles['bar-container']}>
                    <div className={`${styles['bar-fill']} ${styles['fill-archives']}`}></div>
                  </div>
                  <span className={styles['bar-val']}>76.2 GB</span>
                </div>
                <div className={styles['bar-row']}>
                  <span className={styles['bar-label']}>{t('dash_code')}</span>
                  <div className={styles['bar-container']}>
                    <div className={`${styles['bar-fill']} ${styles['fill-code']}`}></div>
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
            <div className={styles['badge-row']}>
              <span className={styles['free-badge']}>{t('feat_free')}</span>
            </div>
            <Columns className={`${styles['feat-icon']} ${styles['icon-cyan']}`} size={32} />
            <h3>{t('feat_col_title')}</h3>
            <p>{t('feat_col_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['badge-row']}>
              <span className={styles['free-badge']}>{t('feat_free')}</span>
            </div>
            <List className={`${styles['feat-icon']} ${styles['icon-cyan']}`} size={32} />
            <h3>{t('feat_list_title')}</h3>
            <p>{t('feat_list_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['badge-row']}>
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <LayoutGrid className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
            <h3>{t('feat_tree_title')}</h3>
            <p>{t('feat_tree_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['badge-row']}>
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <PieChart className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
            <h3>{t('feat_sun_title')}</h3>
            <p>{t('feat_sun_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['badge-row']}>
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <FolderOpen className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
            <h3>{t('feat_custom_title')}</h3>
            <p>{t('feat_custom_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['badge-row']}>
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <Copy className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
            <h3>{t('feat_dup_title')}</h3>
            <p>{t('feat_dup_desc')}</p>
          </div>
        </div>
      </section>

      <section className={styles['philosophy-section']}>
        <div className={styles['philosophy-card']}>
          <span className={styles['philosophy-tag']}>{t('philosophy_tag')}</span>
          <h2>{t('philosophy_title')}</h2>
          <p>{t('philosophy_text')}</p>
        </div>
      </section>
    </>
  );
}
