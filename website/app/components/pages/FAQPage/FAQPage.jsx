"use client";

import { FileText } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './FAQPage.module.css';

export default function FAQPage({ dict }) {
  const t = (key) => dict?.[key] || key;
  return (
    <InfoPageLayout
      visual={<FileText className={styles['icon-blue']} size={48} aria-hidden="true" />}
      title={t('faq_title')}
      subtitle={t('faq_subtitle')}
    >
      <h2>{t('faq_q1_title')}</h2>
      <p>{t('faq_q1_body')}</p>

      <h2>{t('faq_q2_title')}</h2>
      <p>{t('faq_q2_body')}</p>

      <h2>{t('faq_q3_title')}</h2>
      <p>{t('faq_q3_body')}</p>

      <h2>{t('faq_q4_title')}</h2>
      <p>{t('faq_q4_body')}</p>

      <h2>{t('faq_q5_title')}</h2>
      <p>{t('faq_q5_body')}</p>

      <h2>{t('faq_q6_title')}</h2>
      <p>{t('faq_q6_body')}</p>

      <h2>{t('faq_q7_title')}</h2>
      <p>{t('faq_q7_body')}</p>

      <h2>{t('faq_q8_title')}</h2>
      <p>{t('faq_q8_body')}</p>

      <h2>{t('faq_q9_title')}</h2>
      <p>{t('faq_q9_body')}</p>

      <h2>{t('faq_q10_title')}</h2>
      <p>{t('faq_q10_body')}</p>

      <h2>{t('faq_q11_title')}</h2>
      <p>{t('faq_q11_body')}</p>

      <h2>{t('faq_q12_title')}</h2>
      <p>{t('faq_q12_body')}</p>

      <h2>{t('faq_q13_title')}</h2>
      <p>{t('faq_q13_body')}</p>

      <h2>{t('faq_q14_title')}</h2>
      <p>{t('faq_q14_body')}</p>
    </InfoPageLayout>
  );
}
