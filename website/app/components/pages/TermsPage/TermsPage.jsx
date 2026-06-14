"use client";

import { FileText } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './TermsPage.module.css';

export default function TermsPage({ dict }) {
  const t = (key) => dict?.[key] || key;
  return (
    <InfoPageLayout
      visual={<FileText className={styles['icon-blue']} size={48} aria-hidden="true" />}
      title={t('terms_title')}
      subtitle={t('terms_last_updated')}
    >
      <h3>{t('terms_sec_1_title')}</h3>
      <p>{t('terms_sec_1_body')}</p>

      <h3>{t('terms_sec_2_title')}</h3>
      <p>{t('terms_sec_2_body')}</p>

      <h3>{t('terms_sec_3_title')}</h3>
      <p>{t('terms_sec_3_body')}</p>

      <h3>{t('terms_sec_4_title')}</h3>
      <p>{t('terms_sec_4_body')}</p>
    </InfoPageLayout>
  );
}
