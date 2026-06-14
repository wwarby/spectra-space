"use client";

import Image from 'next/image';
import { HardDrive, ShieldAlert } from 'lucide-react';
import styles from './GetStartedTab.module.css';

export default function GetStartedTab({ t }) {
  return (
    <section className={styles['legal-section']}>
      <div className={styles['legal-header']}>
        <Image 
          src="/logo_square_240.webp" 
          alt="SpectraSpace Logo" 
          width={120} 
          height={120} 
          className={styles['logo-image']}
        />
        <h1>{t('get_started_title')}</h1>
        <span className={styles['last-updated']}>{t('get_started_subtitle')}</span>
      </div>
      <div className={`${styles['legal-body']} ${styles['glass-panel']}`}>
        <div className={styles['download-btn-container']}>
          <a 
            href="https://apps.apple.com/app/id6779937344" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="btn btn-primary btn-lg"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 2rem', fontSize: '1rem' }}
          >
            <HardDrive size={20} />
            {t('btn_download')}
          </a>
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
          <div className={styles['gs-screenshot-frame']}>
            <Image 
              src="/gs_feature_03.webp" 
              alt="SpectraSpace Home Directory Scan View" 
              width={856}
              height={902}
              priority
            />
          </div>

          <div className={styles['gs-feature-text-card']}>
            <span className={styles['gs-feature-badge']}>Scan your Home Dir Free</span>
            <h3>{t('gs_step_2_title')}</h3>
            <ul className={styles['gs-bullet-list']}>
              <li className={styles['gs-bullet-item']}>{t('gs_step_2_bullet_1')}</li>
              <li className={styles['gs-bullet-item']}>{t('gs_step_2_bullet_2')}</li>
              <li className={styles['gs-bullet-item']}>{t('gs_step_2_bullet_3')}</li>
            </ul>
          </div>
        </div>

        {/* Step 3: Column Analysis */}
        <div className={`${styles['gs-feature-row']} ${styles.reverse}`}>
          <div className={styles['gs-feature-text-card']}>
            <span className={styles['gs-feature-badge']}>Visual Inspector</span>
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
            />
          </div>
        </div>

        {/* Step 4: Choose Folders / Pro Features */}
        <div className={styles['gs-feature-row']}>
          <div className={styles['gs-screenshot-frame']}>
            <Image 
              src="/gs_feature_02.webp" 
              alt="SpectraSpace Welcome Scan Mode Selection" 
              width={856}
              height={902}
            />
          </div>

          <div className={styles['gs-feature-text-card']}>
            <span className={styles['gs-feature-badge']}>Pro Features</span>
            <h3>{t('gs_step_3_title')}</h3>
            <ul className={styles['gs-bullet-list']}>
              <li className={styles['gs-bullet-item']}>{t('gs_step_3_bullet_1')}</li>
              <li className={styles['gs-bullet-item']}>{t('gs_step_3_bullet_2')}</li>
              <li className={styles['gs-bullet-item']}>{t('gs_step_3_bullet_3')}</li>
            </ul>
          </div>
        </div>

        {/* Safety First Callout */}
        <div className={styles['safety-callout-panel']}>
          <div className={styles['safety-icon-wrapper']}>
            <ShieldAlert size={32} color="#f59e0b" />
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
              <tr>
                <th>{t('table_header_feature')}</th>
                <th className={styles['text-center']}>{t('table_header_free')}</th>
                <th className={styles['text-center']}>{t('table_header_pro')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t('table_feat_visual')}</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_sandbox')}</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_bulk')}</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_protection')}</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_quicklook')}</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_i18n')}</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_specific')}</td>
                <td className={`${styles['text-center']} ${styles['text-muted']}`}>—</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_whole')}</td>
                <td className={`${styles['text-center']} ${styles['text-muted']}`}>—</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_support')}</td>
                <td className={`${styles['text-center']} ${styles['text-muted']}`}>—</td>
                <td className={`${styles['text-center']} ${styles['icon-green']}`}>✔</td>
              </tr>
              <tr>
                <td>{t('table_feat_pricing')}</td>
                <td className={styles['text-center']}>
                  <a 
                    href="https://apps.apple.com/app/id6779937344" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className={styles['price-free-link']}
                  >
                    {t('table_price_free')}
                  </a>
                </td>
                <td className={styles['text-center']}>
                  <a 
                    href="https://apps.apple.com/app/id6779937344" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className={styles['price-pro-link']}
                  >
                    {t('pro_price_localized')}
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className={styles['bottom-btn-container']}>
          <a 
            href="https://apps.apple.com/app/id6779937344" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="btn btn-primary btn-lg"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 2rem', fontSize: '1rem' }}
          >
            <HardDrive size={20} />
            {t('btn_get_app_store')}
          </a>
        </div>
      </div>
    </section>
  );
}
