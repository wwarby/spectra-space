"use client";

import { FileText } from 'lucide-react';
import styles from './TermsPage.module.css';

export default function TermsPage({ t }) {
  return (
    <section className={styles['legal-section']}>
      <div className={styles['legal-header']}>
        <FileText className={`${styles['legal-icon']} ${styles['icon-blue']}`} size={48} />
        <h1>{t('terms_title')}</h1>
        <span className={styles['last-updated']}>{t('terms_last_updated')}</span>
      </div>
      <div className={`${styles['legal-body']} ${styles['glass-panel']}`}>
        <h3>{t('terms_sec_1_title')}</h3>
        <p>{t('terms_sec_1_body')}</p>

        <h3>{t('terms_sec_2_title')}</h3>
        <p>{t('terms_sec_2_body')}</p>

        <h3>{t('terms_sec_3_title')}</h3>
        <p>{t('terms_sec_3_body')}</p>

        <h3>{t('terms_sec_4_title')}</h3>
        <p>{t('terms_sec_4_body')}</p>
      </div>
    </section>
  );
}
