"use client";

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { HardDrive, ChevronLeft, ChevronRight, Play, Pause, CheckCircle, Check, Minus, Zap } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Badge from '../../atoms/Badge/Badge';
import Button from '../../atoms/Button/Button';
import MacAppStoreButton from '../../atoms/MacAppStoreButton/MacAppStoreButton';
import { DMG_DOWNLOAD_URL, STORE_URL } from '../../../constants';
import styles from './FeaturesPage.module.css';

export default function FeaturesPage({ lang = 'en', dict }) {
  const t = (key) => dict?.[key] || key;
  const [price, setPrice] = useState('$9.99');
  const [selectedEdition, setSelectedEdition] = useState(3);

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

  const slides = [
    {
      id: 'welcome',
      image: '/screenshots/homepage.png',
      badge: t('slide_welcome_badge'),
      title: t('slide_welcome_title'),
      isPro: false,
      desc: t('slide_welcome_desc'),
      features: [
        t('slide_welcome_feat_1'),
        t('slide_welcome_feat_2'),
        t('slide_welcome_feat_3')
      ]
    },
    {
      id: 'columns',
      image: '/screenshots/scan_results_column.png',
      badge: t('slide_columns_badge'),
      title: t('slide_columns_title'),
      isPro: false,
      desc: t('slide_columns_desc'),
      features: [
        t('slide_columns_feat_1'),
        t('slide_columns_feat_2'),
        t('slide_columns_feat_3')
      ]
    },
    {
      id: 'list',
      image: '/screenshots/scan_results_list.png',
      badge: t('slide_list_badge'),
      title: t('slide_list_title'),
      isPro: false,
      desc: t('slide_list_desc'),
      features: [
        t('slide_list_feat_1'),
        t('slide_list_feat_2'),
        t('slide_list_feat_3')
      ]
    },
    {
      id: 'treemap',
      image: '/screenshots/scan_results_treemap.png',
      badge: t('slide_treemap_badge'),
      title: t('slide_treemap_title'),
      isPro: true,
      desc: t('slide_treemap_desc'),
      features: [
        t('slide_treemap_feat_1'),
        t('slide_treemap_feat_2'),
        t('slide_treemap_feat_3')
      ]
    },
    {
      id: 'sunburst',
      image: '/screenshots/scan_results_sunburst.png',
      badge: t('slide_sunburst_badge'),
      title: t('slide_sunburst_title'),
      isPro: true,
      desc: t('slide_sunburst_desc'),
      features: [
        t('slide_sunburst_feat_1'),
        t('slide_sunburst_feat_2'),
        t('slide_sunburst_feat_3')
      ]
    },
    {
      id: 'duplicates',
      image: '/screenshots/duplicate_finder.png',
      badge: t('slide_duplicates_badge'),
      title: t('slide_duplicates_title'),
      isPro: true,
      desc: t('slide_duplicates_desc'),
      features: [
        t('slide_duplicates_feat_1'),
        t('slide_duplicates_feat_2'),
        t('slide_duplicates_feat_3')
      ]
    }
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const timerRef = useRef(null);

  // Auto-advance logic
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setActiveIndex((prevIndex) => (prevIndex + 1) % slides.length);
      }, 5000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, slides.length]);

  const handle = {
    nextSlide() {
      setIsPlaying(false);
      setActiveIndex((prevIndex) => (prevIndex + 1) % slides.length);
    },
    prevSlide() {
      setIsPlaying(false);
      setActiveIndex((prevIndex) => (prevIndex - 1 + slides.length) % slides.length);
    },
    goToSlide(index) {
      setIsPlaying(false);
      setActiveIndex(index);
    },
    togglePlay() {
      setIsPlaying((prev) => !prev);
    }
  };

  const activeSlide = slides[activeIndex];

  // ── Four-column comparison table ──────────────────────────────────────
  // cols: [App Store Free, App Store Pro, Direct Free, Direct Pro]
  const renderCell = (val) => {
    if (val === true) return <span className={styles['cell-check']} aria-label={t("aria_included")}><Check size={15} /></span>;
    if (val === false) return <span className={styles['cell-minus']} aria-label={t("aria_not_included")}><Minus size={13} /></span>;
    return <span className={styles['cell-label']}>{val}</span>;
  };

  const tableGroups = [
    {
      label: t('table_group_core'),
      rows: [
        { name: t('table_feat_visual'),          cols: [true, true, true, true] },
        { name: t('table_feat_bulk'),             cols: [true, true, true, true] },
        { name: t('table_feat_quicklook'),        cols: [true, true, true, true] },
        { name: t('table_feat_protection'),       cols: [true, true, true, true] },
        { name: t('table_feat_i18n'),             cols: [true, true, true, true] },
      ]
    },
    {
      label: t('table_group_pro'),
      rows: [
        { name: t('table_feat_visualizers'),      cols: [false, true, false, true] },
        { name: t('table_feat_duplicate'),        cols: [false, true, false, true] },
        { name: t('table_feat_support'),          cols: [false, true, false, true] },
      ]
    },
    {
      label: t('table_group_locations'),
      rows: [
        { name: t('table_feat_sandbox'),          cols: [true, true, true, true] },
        { name: t('table_feat_specific'),         cols: [false, true, false, true] },
        { name: t('table_feat_whole'),            cols: [false, true, false, true] },
        { name: t('table_feat_external_seamless'), cols: [false, t('table_cell_with_prompts'), false, t('table_cell_seamless')] },
      ]
    },
    {
      label: t('table_group_advantages'),
      rows: [
        { name: t('table_feat_no_sandbox'),       cols: [false, false, true, true] },
        { name: t('table_feat_no_prompts'),       cols: [false, false, true, true] },
        { name: t('table_feat_delete_anywhere'),  cols: [false, t('table_cell_limited'), false, true] },
        { name: t('table_feat_licence_key'),      cols: [false, false, false, true] },
        { name: t('table_feat_refund'),           cols: [false, t('table_cell_via_apple'), false, true] },
      ]
    },
    {
      label: t('table_group_upgrades'),
      rows: [
        { name: t('table_feat_lifetime_upgrades'), cols: [true, true, true, true] },
      ]
    }
  ];

  return (
    <InfoPageLayout noFrame={true}>
      
      {/* Custom Horizontal Header */}
      <div className={styles['custom-header']}>
        <div className={styles['header-left']}>
          <div className={styles['logo-frame']}>
            <Image 
              src="/icon.webp" 
              alt={t('logo_alt')} 
              width={80} 
              height={80} 
              className={styles['logo-image']}
              priority
            />
          </div>
          <div className={styles['header-text']}>
            <h1 className={styles['features-title']}>{t('features_page_title')}</h1>
            <p className={styles['features-subtitle']}>{t('features_page_subtitle')}</p>
          </div>
        </div>
        <div className={styles['header-right']}>
          <div className={styles['header-cta-group']}>
            <Button 
              href={STORE_URL} 
              variant="primary" 
              size="md"
              rel="noopener noreferrer nofollow"
            >
              <HardDrive size={18} aria-hidden="true" />
              {t('btn_get_pro').replace('{price}', price)}
            </Button>
            <MacAppStoreButton lang={lang} height={44} dict={dict} />
          </div>
        </div>
      </div>

      {/* Main Split Layout: Screenshot on Left, Features list on Right */}
      <div className={styles['split-layout']}>
        {/* Left Column: Carousel viewport */}
        <div className={styles['carousel-column']}>
          <div className={styles['macos-window-frame']}>
            <div className={styles['macos-titlebar']}>
              <div className={styles['macos-buttons']}>
                <span className={`${styles['macos-dot']} ${styles['macos-close']}`}></span>
                <span className={`${styles['macos-dot']} ${styles['macos-minimize']}`}></span>
                <span className={`${styles['macos-dot']} ${styles['macos-zoom']}`}></span>
              </div>
              <span className={styles['macos-title']}>SpectraSpace — {activeSlide.badge}</span>
            </div>
            
            <div className={styles['carousel-viewport']}>
              {slides.map((slide, idx) => (
                <div 
                  key={slide.id} 
                  className={`${styles['carousel-slide']} ${idx === activeIndex ? styles.active : ''}`}
                >
                  <Image
                    src={slide.image}
                    alt={t(`slide_${slide.id}_alt`) || slide.title}
                    fill
                    sizes="(max-width: 900px) 100vw, 750px"
                    className={styles['carousel-image']}
                    priority={idx === 0}
                    fetchPriority={idx === 0 ? "high" : "low"}
                  />
                </div>
              ))}
              
              {/* Arrow Overlays */}
              <button 
                onClick={handle.prevSlide} 
                className={`${styles['arrow-btn']} ${styles.left}`}
                aria-label={t('aria_prev_slide')}
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={handle.nextSlide} 
                className={`${styles['arrow-btn']} ${styles.right}`}
                aria-label={t('aria_next_slide')}
              >
                <ChevronRight size={24} />
              </button>
            </div>
            
            {/* Control Bar */}
            <div className={styles['carousel-controls']}>
              <button 
                onClick={handle.togglePlay} 
                className={styles['play-pause-btn']}
                aria-label={isPlaying ? t('aria_pause_autoplay') : t('aria_play_autoplay')}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>
              
              <div className={styles['indicator-dots']}>
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    onClick={() => handle.goToSlide(idx)}
                    className={`${styles['dot-indicator']} ${idx === activeIndex ? styles.active : ''}`}
                    aria-label={t('aria_go_to_slide').replace('{number}', String(idx + 1))}
                  >
                    {idx === activeIndex && isPlaying && (
                      <span className={styles['dot-progress-bar']} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Features Info Panels */}
        <div className={styles['info-column']}>
          {slides.map((slide, idx) => (
            <div 
              key={slide.id} 
              className={`${styles['info-card']} ${idx === activeIndex ? styles.active : ''}`}
            >
              <div className={styles['card-header']}>
                <Badge variant="featured">{slide.badge}</Badge>
                {slide.isPro && <span className={styles['pro-badge-label']}>{t('feat_pro')}</span>}
              </div>
              <h2 className={styles['slide-title']}>{slide.title}</h2>
              <p className={styles['slide-description']}>{slide.desc}</p>
              
              <hr className={styles['divider']} />
              
              <h3 className={styles['features-heading']}>{t('features_key_highlights')}</h3>
              <ul className={styles['highlights-list']}>
                {slide.features.map((feat, index) => {
                  const hasPro = feat.includes('(Pro)');
                  const parts = hasPro ? feat.split('(Pro)') : [feat];
                  return (
                    <li key={index} className={styles['highlight-item']}>
                      <CheckCircle size={16} className={styles['check-icon']} />
                      <span>
                        {hasPro ? (
                          <>
                            {parts[0]}
                            <span className={styles['pro-badge-label']}>{t('feat_pro')}</span>
                            {parts[1]}
                          </>
                        ) : (
                          feat
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Pro Upsell Banner */}
      <div className={styles['pro-upsell-banner']}>
        <div className={styles['upsell-icon']} aria-hidden="true"><Zap size={22} /></div>
        <div className={styles['upsell-text']}>
          <h3>{t('features_pro_upsell_title').replace('{price}', price)}</h3>
          <p>{t('features_pro_upsell_body')}</p>
        </div>
        <div className={styles['upsell-actions']}>
          <Button href={STORE_URL} variant="primary" size="md" rel="noopener noreferrer nofollow">
            {t('features_pro_upsell_cta_direct').replace('{price}', price)}
          </Button>
          <MacAppStoreButton lang={lang} height={44} dict={dict} />
        </div>
      </div>

      {/* Side-by-Side Comparison Table */}
      <h3 className={styles['section-title']}>{t('features_compare_editions')}</h3>
      
      {/* Desktop View: 4-Column Table */}
      <div className={styles['desktop-table-container']}>
        <div className={styles['table-wrapper']}>
          <table className={styles['comparison-table']}>
            <thead>
              <tr className={styles['table-header-row']}>
                <th style={{ textAlign: 'left' }}>{t('table_header_feature')}</th>
                <th className={styles['text-center']}>{t('table_header_as_free')}</th>
                <th className={styles['text-center']}>{t('table_header_as_pro')}</th>
                <th className={styles['text-center']}>{t('table_header_direct_free')}</th>
                <th className={`${styles['text-center']} ${styles['col-pro']}`}>{t('table_header_direct_pro')} ⭐</th>
              </tr>
            </thead>
            <tbody>
              {tableGroups.map((group) => (
                <React.Fragment key={group.label}>
                  <tr className={styles['group-header-row']}>
                    <td colSpan={5} className={styles['group-label']}>{group.label}</td>
                  </tr>
                  {group.rows.map((row, idx) => (
                    <tr key={`${group.label}-${idx}`} className={styles['table-row']}>
                      <td>{row.name}</td>
                      {row.cols.map((val, ci) => (
                        <td key={ci} className={`${styles['text-center']} ${ci === 3 ? styles['cell-featured-col'] : ''}`}>
                          {renderCell(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
              {/* Pricing row */}
              <tr className={styles['table-row-last']}>
                <td>{t('table_feat_pricing')}</td>
                <td className={styles['text-center']}>{t('table_price_free')}</td>
                <td className={styles['text-center']}>{price}</td>
                <td className={styles['text-center']}>{t('table_price_free')}</td>
                <td className={`${styles['text-center']} ${styles['cell-featured-col']} ${styles['price-pro-link']}`}>{price}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile View: Two 2-Column Tables */}
      <div className={styles['mobile-tables-container']}>
        {/* Table 1: Free vs Pro */}
        <div className={styles['mobile-table-card']}>
          <h4 className={styles['mobile-table-heading']}>{t('table_group_core')} & {t('table_group_pro')}</h4>
          <div className={styles['table-wrapper']}>
            <table className={styles['comparison-table']}>
              <thead>
                <tr className={styles['table-header-row']}>
                  <th style={{ textAlign: 'left' }}>{t('table_header_feature')}</th>
                  <th className={styles['text-center']}>{t('table_price_free')}</th>
                  <th className={`${styles['text-center']} ${styles['col-pro']}`}>{t('table_header_pro')} ⭐</th>
                </tr>
              </thead>
              <tbody>
                {tableGroups.filter((_, gIdx) => gIdx !== 3).map((group) => (
                  <React.Fragment key={group.label}>
                    <tr className={styles['group-header-row']}>
                      <td colSpan={3} className={styles['group-label']}>{group.label}</td>
                    </tr>
                    {group.rows.map((row, idx) => (
                      <tr key={`${group.label}-${idx}`} className={styles['table-row']}>
                        <td>{row.name}</td>
                        <td className={styles['text-center']}>{renderCell(row.cols[0])}</td>
                        <td className={`${styles['text-center']} ${styles['cell-featured-col']}`}>{renderCell(row.cols[1])}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
                <tr className={styles['table-row-last']}>
                  <td>{t('table_feat_pricing')}</td>
                  <td className={styles['text-center']}>{t('table_price_free')}</td>
                  <td className={`${styles['text-center']} ${styles['cell-featured-col']} ${styles['price-pro-link']}`}>{price}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: App Store vs Direct Purchase */}
        {tableGroups[3] && (
          <div className={styles['mobile-table-card']}>
            <h4 className={styles['mobile-table-heading']}>{t('table_group_advantages')}</h4>
            <div className={styles['table-wrapper']}>
              <table className={styles['comparison-table']}>
                <thead>
                  <tr className={styles['table-header-row']}>
                    <th style={{ textAlign: 'left' }}>{t('table_header_feature')}</th>
                    <th className={styles['text-center']}>{t('table_header_app_store')}</th>
                    <th className={`${styles['text-center']} ${styles['col-pro']}`}>{t('table_header_direct')} ⭐</th>
                  </tr>
                </thead>
                <tbody>
                  {tableGroups[3].rows.map((row, idx) => (
                    <tr key={`adv-${idx}`} className={styles['table-row']}>
                      <td>{row.name}</td>
                      <td className={styles['text-center']}>{renderCell(row.cols[1])}</td>
                      <td className={`${styles['text-center']} ${styles['cell-featured-col']}`}>{renderCell(row.cols[3])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Bottom CTAs */}
      <div className={styles['bottom-btn-container']}>
        <div className={styles['bottom-btn-wrapper']}>
          <MacAppStoreButton lang={lang} height={52} dict={dict} />
          <Button 
            href={STORE_URL} 
            variant="primary" 
            size="lg"
            rel="noopener noreferrer nofollow"
            style={{ height: '52px' }}
          >
            {t('btn_buy_direct').replace('{price}', price)}
          </Button>
        </div>
        <p className={styles['try-free-note']}>{t('features_try_free_note')}</p>
      </div>
    </InfoPageLayout>
  );
}
