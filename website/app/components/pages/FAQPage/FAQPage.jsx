"use client";

import React, { useState, useEffect } from 'react';
import { FileText } from 'lucide-react';
import Link from 'next/link';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import styles from './FAQPage.module.css';

export default function FAQPage({ lang = 'en', dict }) {
  const t = (key) => dict?.[key] || key;
  const [price, setPrice] = useState('$9.99');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mockCountry = params.get('mockCountry');
    const cacheKey = `ss_price_cache_${lang}_${mockCountry || ''}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      setPrice(cached);
      return;
    }
    const fetchUrl = `/api/detect-price?lang=${lang}` + (mockCountry ? `&mockCountry=${mockCountry}` : '');
    fetch(fetchUrl)
      .then(res => res.json())
      .then(data => {
        if (data && data.price) {
          setPrice(data.price);
          sessionStorage.setItem(cacheKey, data.price);
        }
      })
      .catch(() => {});
  }, [lang]);

  const renderFAQ13Body = () => {
    const text = t('faq_q13_body');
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
      title={t('faq_title')}
      subtitle={t('faq_subtitle')}
      hideFrameOnMobile={true}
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
      <p>{t('faq_q6_body').replace('{price}', price)}</p>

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
      <p>{renderFAQ13Body()}</p>

      <h2>{t('faq_q14_title')}</h2>
      <p>{t('faq_q14_body')}</p>
    </InfoPageLayout>
  );
}
