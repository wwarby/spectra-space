"use client";

import React from 'react';
import { History, Download } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './ChangelogPage.module.css';

export default function ChangelogPage({ dict }) {
  const t = (key) => dict?.[key] || key;

  return (
    <InfoPageLayout
      visual={<History className={styles['icon-changelog']} size={48} aria-hidden="true" />}
      title={t('changelog_title')}
      subtitle={t('changelog_subtitle')}
    >
      <div className={styles['changelog-item']}>
        <div className={styles['version-header']}>
          <span className={styles['version-badge']}>{t('changelog_badge')}</span>
          <h2 className={styles['version-number']}>{t('changelog_version_title')}</h2>
          <span className={styles['version-date']}>{t('changelog_version_date')}</span>
        </div>
        <p className={styles['version-intro']}>{t('changelog_version_desc')}</p>
        <ul className={styles['version-bullets']}>
          <li>{t('changelog_version_bullet_1')}</li>
          <li>{t('changelog_version_bullet_2')}</li>
          <li>{t('changelog_version_bullet_3')}</li>
          <li>{t('changelog_version_bullet_4')}</li>
        </ul>
        <div className={styles['version-actions']}>
          <a
            href="https://download.spectraspace.app/releases/v0.1.45/SpectraSpace.dmg"
            className={styles['download-btn']}
            title={t('btn_download_dmg')}
          >
            <Download size={15} aria-hidden="true" />
            <span>{t('btn_download_dmg')}</span>
          </a>
        </div>
      </div>

      <div className={styles['divider']} />

      <div className={styles['previous-versions-section']}>
        <h3>{t('changelog_prev_versions_title')}</h3>
        <p className={styles['no-previous-text']}>{t('changelog_no_previous')}</p>
      </div>
    </InfoPageLayout>
  );
}
