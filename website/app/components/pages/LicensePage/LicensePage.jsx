"use client";

import { FileText } from 'lucide-react';
import styles from './LicensePage.module.css';

export default function LicensePage({ t }) {
  return (
    <section className={styles['legal-section']}>
      <div className={styles['legal-header']}>
        <FileText className={`${styles['legal-icon']} ${styles['icon-purple']}`} size={48} />
        <h1>{t('license_title')}</h1>
        <span className={styles['last-updated']}>{t('license_last_updated')}</span>
      </div>
      <div className={`${styles['legal-body']} ${styles['glass-panel']}`}>
        <h3>{t('license_sec_1_title')}</h3>
        <p>{t('license_sec_1_body')}</p>

        <h3>{t('license_sec_2_title')}</h3>
        <p>{t('license_sec_2_body')}</p>

        <h3>{t('license_sec_3_title')}</h3>
        <p>{t('license_sec_3_body')}</p>

        <h3>{t('license_sec_4_title')}</h3>
        <p>{t('license_sec_4_body')}</p>
      </div>
    </section>
  );
}
