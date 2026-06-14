"use client";

import { FileText } from 'lucide-react';
import styles from './FAQPage.module.css';

export default function FAQPage({ t }) {
  return (
    <section className={styles['legal-section']}>
      <div className={styles['legal-header']}>
        <FileText className={`${styles['legal-icon']} ${styles['icon-blue']}`} size={48} />
        <h1>{t('faq_title')}</h1>
        <span className={styles['last-updated']}>{t('faq_subtitle')}</span>
      </div>
      <div className={`${styles['legal-body']} ${styles['glass-panel']}`}>
        <h3>{t('faq_q1_title')}</h3>
        <p>{t('faq_q1_body')}</p>

        <h3>{t('faq_q2_title')}</h3>
        <p>{t('faq_q2_body')}</p>

        <h3>{t('faq_q3_title')}</h3>
        <p>{t('faq_q3_body')}</p>

        <h3>{t('faq_q4_title')}</h3>
        <p>{t('faq_q4_body')}</p>

        <h3>{t('faq_q5_title')}</h3>
        <p>{t('faq_q5_body')}</p>

        <h3>{t('faq_q6_title')}</h3>
        <p>{t('faq_q6_body')}</p>

        <h3>{t('faq_q7_title')}</h3>
        <p>{t('faq_q7_body')}</p>
      </div>
    </section>
  );
}
