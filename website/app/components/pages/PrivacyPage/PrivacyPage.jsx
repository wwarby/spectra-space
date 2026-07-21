"use client";

import { ShieldCheck } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './PrivacyPage.module.css';

export default function PrivacyPage({ dict }) {
  const t = (key) => dict?.[key] || key;
  return (
    <InfoPageLayout
      visual={<ShieldCheck className={styles['icon-purple']} size={48} aria-hidden="true" />}
      title={t('privacy_title')}
      subtitle={t('privacy_last_updated')}
      hideFrameOnMobile={true}
    >
      <h2>{t('privacy_sec_1_title')}</h2>
      <p>{t('privacy_sec_1_body')}</p>

      <h2>{t('privacy_sec_2_title')}</h2>
      <p>{t('privacy_sec_2_body_1')}</p>
      <ul>
        <li>{t('privacy_sec_2_bullet_1')}</li>
        <li>{t('privacy_sec_2_bullet_2')}</li>
        <li>{t('privacy_sec_2_bullet_3')}</li>
      </ul>
      <p>{t('privacy_sec_2_body_2')}</p>

      <h2>{t('privacy_sec_3_title')}</h2>
      <p>{t('privacy_sec_3_body')}</p>

      <h2>{t('privacy_sec_4_title')}</h2>
      <p>{t('privacy_sec_4_body')}</p>
    </InfoPageLayout>
  );
}
