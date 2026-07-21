"use client";

import { FileText } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './LicensePage.module.css';

export default function LicensePage({ dict }) {
  const t = (key) => dict?.[key] || key;
  return (
    <InfoPageLayout
      visual={<FileText className={styles['icon-purple']} size={48} aria-hidden="true" />}
      title={t('license_title')}
      subtitle={t('license_last_updated')}
      hideFrameOnMobile={true}
    >
      <h2>{t('license_sec_1_title')}</h2>
      <p>{t('license_sec_1_body')}</p>

      <h2>{t('license_sec_2_title')}</h2>
      <p>{t('license_sec_2_body')}</p>

      <h2>{t('license_sec_3_title')}</h2>
      <p>{t('license_sec_3_body')}</p>

      <h2>{t('license_sec_4_title')}</h2>
      <p>{t('license_sec_4_body')}</p>
    </InfoPageLayout>
  );
}
