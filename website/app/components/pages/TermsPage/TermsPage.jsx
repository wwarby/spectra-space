"use client";

import { FileText } from 'lucide-react';
import Link from 'next/link';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './TermsPage.module.css';

export default function TermsPage({ dict, lang = 'en' }) {
  const t = (key) => dict?.[key] || key;

  const renderTermsSec3Body = () => {
    const text = t('terms_sec_3_body');
    const placeholder = '{contact_link}';
    if (!text.includes(placeholder)) {
      return text;
    }
    const parts = text.split(placeholder);
    const supportUrl = lang === 'en' ? '/support' : `/${lang}/support`;
    return (
      <>
        {parts[0]}
        <Link href={supportUrl} className={styles['link']}>
          {t('terms_contact_link_text')}
        </Link>
        {parts[1]}
      </>
    );
  };

  return (
    <InfoPageLayout
      visual={<FileText className={styles['icon-blue']} size={48} aria-hidden="true" />}
      title={t('terms_title')}
      subtitle={t('terms_last_updated')}
      hideFrameOnMobile={true}
    >
      <h2>{t('terms_sec_1_title')}</h2>
      <p>{t('terms_sec_1_body')}</p>

      <h2>{t('terms_sec_2_title')}</h2>
      <p>{t('terms_sec_2_body')}</p>

      <h2>{t('terms_sec_3_title')}</h2>
      <p>{renderTermsSec3Body()}</p>

      <h2>{t('terms_sec_4_title')}</h2>
      <p>{t('terms_sec_4_body')}</p>
    </InfoPageLayout>
  );
}
