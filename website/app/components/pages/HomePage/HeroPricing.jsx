"use client";

import { useState, useEffect } from 'react';
import styles from './HomePage.module.css';

export default function HeroPricing({ lang, dict }) {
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

  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
  };

  return (
    <p className={styles['hero-microcopy']}>
      {t('hero_free_note').replace('{price}', price)}
      {' '}
      <a href={getLocalizedLink('pricing')} className={styles['hero-pricing-link']}>
        {t('btn_see_pricing')}
      </a>
    </p>
  );
}
