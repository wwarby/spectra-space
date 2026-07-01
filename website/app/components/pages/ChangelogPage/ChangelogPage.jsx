"use client";

import React from 'react';
import { History, Download } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './ChangelogPage.module.css';

// This array is updated automatically by the release script
const PREVIOUS_VERSIONS = ["2026.6.10-beta", "2026.6.9", "2026.6.8", "2026.6.7", "2026.6.6", "2026.6.5", "2026.6.4", "2026.6.3-beta", "2026.6.2-beta", "2026.6.1-beta", "0.1.45"];

// This array is updated automatically by the release script to track versions that have a Direct DMG build
const VERSIONS_WITH_DMG = ["2026.7.1-beta", "2026.6.10-beta", "2026.6.3-beta", "2026.6.2-beta", "2026.6.1-beta", "0.1.45"];

function getDownloadUrl(ver) {
  return `https://download.spectraspace.app/releases/v${ver}/SpectraSpace.dmg`;
}

function toUserVersion(semver) {
  return semver || "";
}

export default function ChangelogPage({ dict, currentVersion }) {
  const t = (key) => dict?.[key] || key;
  const userVersion = toUserVersion(currentVersion);

  return (
    <InfoPageLayout
      visual={<History className={styles['icon-changelog']} size={48} aria-hidden="true" />}
      title={t('changelog_title')}
      subtitle={t('changelog_subtitle')}
    >
      {/* Latest Version */}
      <div className={styles['changelog-item']}>
        <div className={styles['version-header']}>
          <span className={styles['version-badge']}>{t('changelog_badge')}</span>
          <h2 className={styles['version-number']}>{t('changelog_version_title')}</h2>
          <span className={styles['version-date']}>{t('changelog_version_date')}</span>
        </div>
        <p className={styles['version-intro']}>{t('changelog_version_desc')}</p>
        <ul className={styles['version-bullets']}>
          {t('changelog_version_bullet_1') && <li>{t('changelog_version_bullet_1')}</li>}
          {t('changelog_version_bullet_2') && <li>{t('changelog_version_bullet_2')}</li>}
          {t('changelog_version_bullet_3') && <li>{t('changelog_version_bullet_3')}</li>}
          {t('changelog_version_bullet_4') && <li>{t('changelog_version_bullet_4')}</li>}
        </ul>
        {VERSIONS_WITH_DMG.includes(userVersion) && (
          <div className={styles['version-actions']}>
            <a
              href={getDownloadUrl(userVersion)}
              className={styles['download-btn']}
              title={t('btn_download_dmg')}
            >
              <Download size={15} aria-hidden="true" />
              <span>{t('btn_download_dmg')}</span>
            </a>
          </div>
        )}
      </div>

      <div className={styles['divider']} />

      {/* Previous Versions */}
      <div className={styles['previous-versions-section']}>
        <h3>{t('changelog_prev_versions_title')}</h3>
        {PREVIOUS_VERSIONS.length === 0 ? (
          <p className={styles['no-previous-text']}>{t('changelog_no_previous')}</p>
        ) : (
          PREVIOUS_VERSIONS.map((ver, idx) => {
            const verKey = ver.replace(/\./g, '_').replace(/-/g, '_');
            const title = dict[`changelog_version_title_v${verKey}`] || `v${ver}`;
            const date = dict[`changelog_version_date_v${verKey}`] || "";
            const desc = dict[`changelog_version_desc_v${verKey}`] || "";
            const badge = dict[`changelog_badge_v${verKey}`] || "Update";
            const b1 = dict[`changelog_version_bullet_1_v${verKey}`];
            const b2 = dict[`changelog_version_bullet_2_v${verKey}`];
            const b3 = dict[`changelog_version_bullet_3_v${verKey}`];
            const b4 = dict[`changelog_version_bullet_4_v${verKey}`];

            return (
              <div key={ver} className={styles['changelog-item']} style={{ marginTop: idx > 0 ? '2rem' : '0' }}>
                {idx > 0 && <div className={styles['divider']} style={{ marginBottom: '2rem' }} />}
                <div className={styles['version-header']}>
                  <span className={styles['version-badge']}>{badge}</span>
                  <h2 className={styles['version-number']}>{title}</h2>
                  <span className={styles['version-date']}>{date}</span>
                </div>
                <p className={styles['version-intro']}>{desc}</p>
                <ul className={styles['version-bullets']}>
                  {b1 && <li>{b1}</li>}
                  {b2 && <li>{b2}</li>}
                  {b3 && <li>{b3}</li>}
                  {b4 && <li>{b4}</li>}
                </ul>
                {VERSIONS_WITH_DMG.includes(ver) && (
                  <div className={styles['version-actions']}>
                    <a
                      href={getDownloadUrl(ver)}
                      className={styles['download-btn']}
                      title={t('btn_download_dmg')}
                    >
                      <Download size={15} aria-hidden="true" />
                      <span>{t('btn_download_dmg')}</span>
                    </a>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </InfoPageLayout>
  );
}
