"use client";

import React, { useState, useEffect } from 'react';
import { FolderOpen, Columns, List, LayoutGrid, PieChart, Copy, HardDrive } from 'lucide-react';
import Badge from '../../atoms/Badge/Badge';
import Button from '../../atoms/Button/Button';
import MacAppStoreButton from '../../atoms/MacAppStoreButton/MacAppStoreButton';
import { DMG_DOWNLOAD_URL } from '../../../constants';
import styles from './HomePage.module.css';

export default function HomePage({ lang, dict }) {
  const t = (key) => dict?.[key] || key;
  const [price, setPrice] = useState(t('pro_price_localized'));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mockCountry = params.get('mockCountry');
    const cacheKey = `ss_price_cache_${lang}_${mockCountry || ''}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      setPrice(cached);
      return;
    }
    const fetchUrl = `/api/detect-price?lang=${lang}` + (mockCountry ? `&mockCountry=${mockCountry}` : '');
    fetch(fetchUrl)
      .then(res => res.json())
      .then(data => {
        if (data && data.price) {
          setPrice(data.price);
          sessionStorage.setItem(cacheKey, data.price);
        }
      })
      .catch(() => {});
  }, [lang]);
  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  const renderPhilosophyText = (text) => {
    if (!text) return null;
    return text.split('\n\n').map((para, pIdx) => {
      const parts = para.split(/(_[^_]+_)/g);
      const formatted = parts.map((part, index) => {
        if (part.startsWith('_') && part.endsWith('_')) {
          return <em key={index}>{part.slice(1, -1)}</em>;
        }
        return part;
      });
      return (
        <p key={pIdx} className={styles['philosophy-text']} style={pIdx > 0 ? { marginTop: '1.25rem' } : undefined}>
          {formatted}
        </p>
      );
    });
  };

  return (
    <>
      <section className={styles['hero-section']}>
        <div className={styles['hero-content']}>
          <Badge variant="primary">{t('tagline_badge')}</Badge>
          <h1 className={styles['hero-title']}>{t('hero_title')}</h1>
          <p className={styles['hero-subtitle']}>{t('hero_subtitle')}</p>
          <div className={styles['hero-actions']}>
            <MacAppStoreButton lang={lang} height={44} dict={dict} />
            <Button href={DMG_DOWNLOAD_URL} variant="secondary" target="_blank" rel="noopener noreferrer">
              <HardDrive size={16} aria-hidden="true" />
              {t('btn_download_dmg')}
            </Button>
          </div>
          <p className={styles['hero-microcopy']}>
            {t('hero_free_note').replace('{price}', price)}
            {' '}
            <a href={getLocalizedLink('pricing')} className={styles['hero-pricing-link']}>
              {t('btn_see_pricing')}
            </a>
          </p>
        </div>

        <div className={styles['hero-visual']} data-nosnippet>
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
            <div className={styles['card-header-row']}>
              <Columns className={`${styles['feat-icon']} ${styles['icon-cyan']}`} size={32} />
              <span className={styles['free-badge']}>{t('feat_free')}</span>
            </div>
            <h3>{t('feat_col_title')}</h3>
            <p>{t('feat_col_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['card-header-row']}>
              <List className={`${styles['feat-icon']} ${styles['icon-cyan']}`} size={32} />
              <span className={styles['free-badge']}>{t('feat_free')}</span>
            </div>
            <h3>{t('feat_list_title')}</h3>
            <p>{t('feat_list_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['card-header-row']}>
              <LayoutGrid className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <h3>{t('feat_tree_title')}</h3>
            <p>{t('feat_tree_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['card-header-row']}>
              <PieChart className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <h3>{t('feat_sun_title')}</h3>
            <p>{t('feat_sun_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['card-header-row']}>
              <FolderOpen className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <h3>{t('feat_custom_title')}</h3>
            <p>{t('feat_custom_desc')}</p>
          </div>
          <div className={styles['feature-card']}>
            <div className={styles['card-header-row']}>
              <Copy className={`${styles['feat-icon']} ${styles['icon-purple']}`} size={32} />
              <span className={styles['pro-badge']}>{t('feat_pro')}</span>
            </div>
            <h3>{t('feat_dup_title')}</h3>
            <p>{t('feat_dup_desc')}</p>
          </div>
        </div>
      </section>

      <section className={styles['philosophy-section']}>
        <div className={styles['philosophy-card']}>
          <div className={styles['philosophy-left']}>
            <span className={styles['philosophy-tag']}>{t('philosophy_tag')}</span>
            <h2 className={styles['philosophy-title']}>{t('philosophy_title')}</h2>
          </div>
          <div className={styles['philosophy-right']}>
            {renderPhilosophyText(t('philosophy_text'))}
          </div>
        </div>
      </section>
    </>
  );
}
