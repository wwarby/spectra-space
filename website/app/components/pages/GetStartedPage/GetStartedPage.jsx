"use client";

import Image from 'next/image';
import { HardDrive, ShieldAlert } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Badge from '../../atoms/Badge/Badge';
import Button from '../../atoms/Button/Button';
import styles from './GetStartedPage.module.css';

export default function GetStartedPage({ dict }) {
  const t = (key) => dict?.[key] || key;
  const tableRows = [
    { name: t('table_feat_visual'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_visualizers'), free: '—', pro: '✔', isProOnly: true },
    { name: t('table_feat_duplicate'), free: '—', pro: '✔', isProOnly: true },
    { name: t('table_feat_sandbox'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_bulk'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_protection'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_quicklook'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_i18n'), free: '✔', pro: '✔', isProOnly: false },
    { name: t('table_feat_specific'), free: '—', pro: '✔', isProOnly: true },
    { name: t('table_feat_whole'), free: '—', pro: '✔', isProOnly: true },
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
    <InfoPageLayout
      visual={
        <Image 
          src="/logo_square_240.webp" 
          alt="SpectraSpace Logo" 
          width={120} 
          height={120} 
          sizes="120px"
          className={styles['logo-image']}
          priority
        />
      }
      title={t('get_started_title')}
      subtitle={t('get_started_subtitle')}
      hideFrameOnMobile={true}
    >
      <div className={styles['download-btn-container']}>
        <Button 
          href="https://apps.apple.com/app/id6779937344" 
          variant="primary" 
          size="lg"
        >
          <HardDrive size={20} aria-hidden="true" />
          {t('btn_download')}
        </Button>
      </div>

      <h3>{t('gs_step_1_title')}</h3>
      <p>
        {t('gs_step_1_body_prefix') || "SpectraSpace is distributed exclusively through Apple's Mac App Store to ensure absolute sandbox integrity."}{' '}
        <a href="https://apps.apple.com/app/id6779937344" target="_blank" rel="noopener noreferrer" className={styles['inline-app-link']}>
          {t('gs_step_1_link_text') || "Visit the Mac App Store download page"}
        </a>
        {t('gs_step_1_body_suffix') || ", click Get, and open the application directly from your Launchpad."}
      </p>

      {/* Step 2: Scan Home Directory */}
      <div className={styles['gs-feature-row']}>
        <div className={styles['gs-feature-text-card']}>
          <Badge variant="featured">Scan your Home Dir Free</Badge>
          <h3>{t('gs_step_2_title')}</h3>
          <ul className={styles['gs-bullet-list']}>
            <li className={styles['gs-bullet-item']}>{t('gs_step_2_bullet_1')}</li>
            <li className={styles['gs-bullet-item']}>{t('gs_step_2_bullet_2')}</li>
            <li className={styles['gs-bullet-item']}>{t('gs_step_2_bullet_3')}</li>
          </ul>
        </div>

        <div className={styles['gs-screenshot-frame']}>
          <Image 
            src="/gs_feature_03.webp" 
            alt="SpectraSpace Home Directory Scan View" 
            width={856}
            height={902}
            sizes="(max-width: 900px) calc(100vw - 32px), 625px"
            priority
          />
        </div>
      </div>

      {/* Step 3: Column Analysis */}
      <div className={`${styles['gs-feature-row']} ${styles.reverse}`}>
        <div className={styles['gs-feature-text-card']}>
          <Badge variant="featured">Visual Inspector</Badge>
          <h3>{t('gs_col_analysis_title')}</h3>
          <ul className={styles['gs-bullet-list']}>
            <li className={styles['gs-bullet-item']}>{t('gs_col_analysis_bullet_1')}</li>
            <li className={styles['gs-bullet-item']}>{t('gs_col_analysis_bullet_2')}</li>
            <li className={styles['gs-bullet-item']}>{t('gs_col_analysis_bullet_3')}</li>
          </ul>
        </div>

        <div className={styles['gs-screenshot-frame']}>
          <Image 
            src="/gs_feature_01.webp" 
            alt="SpectraSpace Storage Breakdown View" 
            width={856}
            height={902}
            sizes="(max-width: 900px) calc(100vw - 32px), 512px"
          />
        </div>
      </div>

      {/* Step 4: Choose Folders / Pro Features */}
      <div className={styles['gs-feature-row']}>
        <div className={styles['gs-feature-text-card']}>
          <Badge variant="featured">Pro Features</Badge>
          <h3>{t('gs_step_3_title')}</h3>
          <ul className={styles['gs-bullet-list']}>
            <li className={styles['gs-bullet-item']}>{t('gs_step_3_bullet_1')}</li>
            <li className={styles['gs-bullet-item']}>{t('gs_step_3_bullet_2')}</li>
            <li className={styles['gs-bullet-item']}>{t('gs_step_3_bullet_3')}</li>
          </ul>
        </div>

        <div className={styles['gs-screenshot-frame']}>
          <Image 
            src="/gs_feature_02.webp" 
            alt="SpectraSpace Welcome Scan Mode Selection" 
            width={856}
            height={902}
            sizes="(max-width: 900px) calc(100vw - 32px), 625px"
          />
        </div>
      </div>

      {/* Safety First Callout */}
      <div className={styles['safety-callout-panel']}>
        <div className={styles['safety-icon-wrapper']}>
          <ShieldAlert size={32} color="#f59e0b" aria-hidden="true" />
        </div>
        <div>
          <h4 className={styles['safety-title']}>
            {t('safety_first_title')}
          </h4>
          <p className={styles['safety-desc']}>
            {t('safety_first_desc')}
          </p>
        </div>
      </div>

      <div className={styles['table-wrapper']}>
        <table className={styles['comparison-table']}>
          <thead>
            <tr className={styles['table-header-row']}>
              <th>{t('table_header_feature')}</th>
              <th className={styles['text-center']}>
                <span className={styles['desktop-label']}>{t('table_header_free')}</span>
                <span className={styles['mobile-label']}>{t('table_header_free_mobile')}</span>
              </th>
              <th className={styles['text-center']}>
                <span className={styles['desktop-label']}>{t('table_header_pro')}</span>
                <span className={styles['mobile-label']}>{t('table_header_pro_mobile')}</span>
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
                  <span className={styles['mobile-label']}>{t('table_price_free_mobile')}</span>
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
                  <span className={styles['mobile-label']}>{t('table_price_pro_mobile_localized')}</span>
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
