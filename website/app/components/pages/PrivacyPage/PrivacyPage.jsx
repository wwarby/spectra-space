"use client";

import { ShieldCheck } from 'lucide-react';
import styles from './PrivacyPage.module.css';

export default function PrivacyPage({ t }) {
  return (
    <section className={styles['legal-section']}>
      <div className={styles['legal-header']}>
        <ShieldCheck className={`${styles['legal-icon']} ${styles['icon-purple']}`} size={48} />
        <h1>{t('privacy_title')}</h1>
        <span className={styles['last-updated']}>{t('privacy_last_updated')}</span>
      </div>
      <div className={`${styles['legal-body']} ${styles['glass-panel']}`}>
        <h3>{t('privacy_sec_1_title')}</h3>
        <p>{t('privacy_sec_1_body')}</p>

        <h3>{t('privacy_sec_2_title')}</h3>
        <p>{t('privacy_sec_2_body_1')}</p>
        <ul>
          <li>{t('privacy_sec_2_bullet_1')}</li>
          <li>{t('privacy_sec_2_bullet_2')}</li>
          <li>{t('privacy_sec_2_bullet_3')}</li>
        </ul>
        <p>{t('privacy_sec_2_body_2')}</p>

        <h3>{t('privacy_sec_3_title')}</h3>
        <p>{t('privacy_sec_3_body')}</p>
      </div>
    </section>
  );
}
