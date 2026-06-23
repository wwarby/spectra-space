"use client";

import React, { useState, useEffect } from 'react';
import { Shield, Sparkles, HardDrive, ShoppingBag, ArrowRight } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Button from '../../atoms/Button/Button';
import MacAppStoreButton from '../../atoms/MacAppStoreButton/MacAppStoreButton';

export default function EditionsPage({ lang = 'en', dict }) {
  const t = (key) => dict?.[key] || key;
  const [price, setPrice] = useState(dict?.['pro_price_localized'] || '$9.99');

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

  return (
    <InfoPageLayout
      visual={<Sparkles style={{ color: 'var(--accent-purple || #a855f7)' }} size={48} aria-hidden="true" />}
      title={t('editions_title')}
      subtitle={t('editions_subtitle')}
    >
      {/* Side-by-side Comparison cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '24px',
        margin: '40px 0'
      }}>
        {/* App Store Edition Card */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          borderRadius: '16px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '8px', color: 'var(--text-primary)' }}>
            {t('editions_card_store_title')}
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '20px', flex: 1 }}>
            {t('editions_card_store_desc')}
          </p>
          <ul style={{
            listStyle: 'none',
            padding: 0,
            margin: '0 0 24px 0',
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <li>✅ {t('editions_card_store_feat_1')}</li>
            <li>⚠️ {t('editions_card_store_feat_2')}</li>
            <li>⚠️ {t('editions_card_store_feat_3')}</li>
            <li>⚠️ {t('editions_card_store_feat_4')}</li>
            <li>✅ {t('editions_card_store_feat_5')}</li>
          </ul>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <MacAppStoreButton lang={lang} height={40} dict={dict} />
          </div>
        </div>

        {/* Direct Download Edition Card */}
        <div style={{
          background: 'rgba(168, 85, 247, 0.03)',
          border: '1px solid rgba(168, 85, 247, 0.2)',
          borderRadius: '16px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 10px 30px rgba(168, 85, 247, 0.05)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
              {t('editions_card_direct_title')}
            </h3>
            <span style={{
              background: 'var(--accent-purple)',
              color: 'white',
              fontSize: '0.75rem',
              fontWeight: '600',
              padding: '2px 8px',
              borderRadius: '10px'
            }}>
              {t('editions_card_direct_recommended')}
            </span>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '20px', flex: 1 }}>
            {t('editions_card_direct_desc')}
          </p>
          <ul style={{
            listStyle: 'none',
            padding: 0,
            margin: '0 0 24px 0',
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <li>🚀 {t('editions_card_direct_feat_1')}</li>
            <li>✅ {t('editions_card_direct_feat_2')}</li>
            <li>✅ {t('editions_card_direct_feat_3')}</li>
            <li>✅ {t('editions_card_direct_feat_4')}</li>
            <li>✅ {t('editions_card_direct_feat_5')}</li>
          </ul>
          <Button href="https://store.spectraspace.app" variant="primary" size="md">
            {t('btn_buy_direct').replace('{price}', price)}
          </Button>
        </div>
      </div>

      {/* Why Choose Direct section */}
      <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginTop: '50px', marginBottom: '24px', textAlign: 'center' }}>
        {t('editions_why_direct_title')}
      </h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '24px',
        marginBottom: '40px'
      }}>
        {/* Benefit 1 */}
        <div>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px' }}>
            <HardDrive size={18} style={{ color: 'var(--accent-purple)' }} />
            {t('editions_benefit_access')}
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
            {t('editions_benefit_access_desc')}
          </p>
        </div>
        {/* Benefit 2 */}
        <div>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px' }}>
            <Sparkles size={18} style={{ color: 'var(--accent-purple)' }} />
            {t('editions_benefit_drives')}
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
            {t('editions_benefit_drives_desc')}
          </p>
        </div>
        {/* Benefit 3 */}
        <div>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px' }}>
            <Shield size={18} style={{ color: 'var(--accent-purple)' }} />
            {t('editions_benefit_deletion')}
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
            {t('editions_benefit_deletion_desc')}
          </p>
        </div>
        {/* Benefit 4 */}
        <div>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px' }}>
            <ShoppingBag size={18} style={{ color: 'var(--accent-purple)' }} />
            {t('editions_benefit_refund')}
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
            {t('editions_benefit_refund_desc')}
          </p>
        </div>
      </div>

      {/* Migration / Claim banner */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        borderRadius: '16px',
        padding: '24px',
        textAlign: 'center',
        marginTop: '50px'
      }}>
        <h4 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '8px' }}>
          {t('editions_already_purchased')}
        </h4>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '12px', maxWidth: '600px', margin: '0 auto 12px auto', lineHeight: '1.5' }}>
          {t('editions_claim_desc')}
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px', maxWidth: '600px', margin: '0 auto 20px auto', lineHeight: '1.5' }}>
          {t('editions_claim_how')}
        </p>
        <Button href="/claim" variant="secondary" size="md">
          {t('editions_claim_btn')}
          <ArrowRight size={16} style={{ marginLeft: '6px' }} />
        </Button>
      </div>
    </InfoPageLayout>
  );
}
