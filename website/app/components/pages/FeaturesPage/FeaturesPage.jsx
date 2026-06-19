"use client";

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { HardDrive, ChevronLeft, ChevronRight, Play, Pause, CheckCircle } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Badge from '../../atoms/Badge/Badge';
import Button from '../../atoms/Button/Button';
import styles from './FeaturesPage.module.css';

export default function FeaturesPage({ dict }) {
  const t = (key) => dict?.[key] || key;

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

  const tableRows = [
    // 1. Free features ordered by impact
    { name: t('table_feat_visual'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_bulk'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_protection'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_quicklook'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_i18n'), free: '✔', pro: '✔', isProOnly: false },

    // 2. Scan Locations (grouped together)
    { name: t('table_feat_sandbox'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_specific'), free: '—', pro: '✔', isProOnly: true },
    { name: t('table_feat_external'), free: '—', pro: '✔', isProOnly: true },
    { name: t('table_feat_whole'), free: '—', pro: '✔', isProOnly: true },

    // 3. Pro features ordered by impact
    { name: t('table_feat_duplicate'), free: '—', pro: '✔', isProOnly: true },
    { name: t('table_feat_visualizers'), free: '—', pro: '✔', isProOnly: true },
    { name: t('table_feat_support'), free: '—', pro: '✔', isProOnly: true }
  ];

  const tableRowElements = tableRows.map((row, index) => {
    const freeClass = row.free === '✔' ? styles['icon-green'] : styles['text-muted'];
    const proClass = row.pro === '✔' ? styles['icon-green'] : styles['text-muted'];
    return (
      <tr key={index} className={styles['table-row']}>
        <td>{row.name}</td>
        <td className={`${styles['text-center']} ${freeClass}`}>{row.free}</td>
        <td className={`${styles['text-center']} ${proClass}`}>{row.pro}</td>
      </tr>
    );
  });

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
            <h1 className={styles['features-title']}>{t('features_page_title') || "Features"}</h1>
            <p className={styles['features-subtitle']}>{t('features_page_subtitle') || "Explore the capabilities of SpectraSpace"}</p>
          </div>
        </div>
        <div className={styles['header-right']}>
          <Button 
            href="https://apps.apple.com/app/id6779937344" 
            variant="primary" 
            size="md"
          >
            <HardDrive size={18} aria-hidden="true" />
            {t('btn_download')}
          </Button>
        </div>
      </div>

      {/* Main Split Layout: Screenshot on Left, Features list on Right */}
      <div className={styles['split-layout']}>
        {/* Left Column: Carousel viewport (No outer page border, is as big as possible) */}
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
                aria-label="Previous slide"
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={handle.nextSlide} 
                className={`${styles['arrow-btn']} ${styles.right}`}
                aria-label="Next slide"
              >
                <ChevronRight size={24} />
              </button>
            </div>
            
            {/* Control Bar */}
            <div className={styles['carousel-controls']}>
              <button 
                onClick={handle.togglePlay} 
                className={styles['play-pause-btn']}
                aria-label={isPlaying ? "Pause autoplay" : "Play autoplay"}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>
              
              <div className={styles['indicator-dots']}>
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    onClick={() => handle.goToSlide(idx)}
                    className={`${styles['dot-indicator']} ${idx === activeIndex ? styles.active : ''}`}
                    aria-label={`Go to slide ${idx + 1}`}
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

        {/* Right Column: Features Info Panels (SSR Rendered, Active is Visible) */}
        <div className={styles['info-column']}>
          {slides.map((slide, idx) => (
            <div 
              key={slide.id} 
              className={`${styles['info-card']} ${idx === activeIndex ? styles.active : ''}`}
            >
              <div className={styles['card-header']}>
                <Badge variant="featured">{slide.badge}</Badge>
                {slide.isPro && <span className={styles['pro-badge-label']}>Pro</span>}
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
                            <span className={styles['pro-badge-label']}>Pro</span>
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

      {/* Comparison Table Section */}
      <h3 className={styles['section-title']}>{t('features_compare_editions')}</h3>
      <div className={styles['table-wrapper']}>
        <table className={styles['comparison-table']}>
          <thead>
            <tr className={styles['table-header-row']}>
              <th>{t('table_header_feature')}</th>
              <th className={styles['text-center']}>
                <span className={styles['desktop-label']}>{t('table_header_free')}</span>
                <span className={styles['mobile-label']}>{t('table_header_free_mobile') || "Free"}</span>
              </th>
              <th className={styles['text-center']}>
                <span className={styles['desktop-label']}>{t('table_header_pro')}</span>
                <span className={styles['mobile-label']}>{t('table_header_pro_mobile') || "Pro"}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tableRowElements}
            <tr className={styles['table-row-last']}>
              <td>{t('table_feat_pricing')}</td>
              <td className={styles['text-center']}>
                <a 
                  href="https://apps.apple.com/app/id6779937344" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className={styles['price-free-link']}
                >
                  <span className={styles['desktop-label']}>{t('table_price_free')}</span>
                  <span className={styles['mobile-label']}>{t('table_price_free_mobile') || "Free"}</span>
                </a>
              </td>
              <td className={styles['text-center']}>
                <a 
                  href="https://apps.apple.com/app/id6779937344" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className={styles['price-pro-link']}
                >
                  <span className={styles['desktop-label']}>{t('pro_price_localized')}</span>
                  <span className={styles['mobile-label']}>{t('table_price_pro_mobile_localized') || "$4.99"}</span>
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className={styles['bottom-btn-container']}>
        <Button 
          href="https://apps.apple.com/app/id6779937344" 
          variant="primary" 
          size="lg"
        >
          <HardDrive size={20} aria-hidden="true" />
          {t('btn_get_app_store')}
        </Button>
      </div>
    </InfoPageLayout>
  );
}
