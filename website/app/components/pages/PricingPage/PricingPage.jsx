"use client";

import React, { useState, useEffect } from 'react';
import { Check, Minus, ArrowRight, Shield, Zap, Key } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Button from '../../atoms/Button/Button';
import MacAppStoreButton from '../../atoms/MacAppStoreButton/MacAppStoreButton';
import { DMG_DOWNLOAD_URL, STORE_URL } from '../../../constants';
import styles from './PricingPage.module.css';

export default function PricingPage({ lang = 'en', dict }) {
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

  // ── Feature comparison table data ────────────────────────────────────
  // Columns: [asFree, asPro, directFree, directPro]
  // Values: true = ✔, false = —, string = custom label
  const tableGroups = [
    {
      label: t('table_group_core'),
      rows: [
        { name: t('table_feat_visual'),          cols: [true, true, true, true] },
        { name: t('table_feat_bulk'),             cols: [true, true, true, true] },
        { name: t('table_feat_quicklook'),        cols: [true, true, true, true] },
        { name: t('table_feat_protection'),       cols: [true, true, true, true] },
        { name: t('table_feat_i18n'),             cols: [true, true, true, true] },
      ]
    },
    {
      label: t('table_group_pro'),
      rows: [
        { name: t('table_feat_visualizers'),      cols: [false, true, false, true] },
        { name: t('table_feat_duplicate'),        cols: [false, true, false, true] },
        { name: t('table_feat_support'),          cols: [false, true, false, true] },
      ]
    },
    {
      label: t('table_group_locations'),
      rows: [
        { name: t('table_feat_sandbox'),          cols: [true, true, true, true] },
        { name: t('table_feat_specific'),         cols: [false, true, false, true] },
        { name: t('table_feat_whole'),            cols: [false, true, false, true] },
        { name: t('table_feat_external_seamless'), cols: [false, t('table_cell_with_prompts'), false, t('table_cell_seamless')] },
      ]
    },
    {
      label: t('table_group_advantages'),
      rows: [
        { name: t('table_feat_no_sandbox'),       cols: [false, false, true, true] },
        { name: t('table_feat_no_prompts'),       cols: [false, false, true, true] },
        { name: t('table_feat_delete_anywhere'),  cols: [false, t('table_cell_limited'), false, true] },
        { name: t('table_feat_licence_key'),      cols: [false, false, false, true] },
        { name: t('table_feat_refund'),           cols: [false, t('table_cell_via_apple'), false, true] },
      ]
    },
    {
      label: t('table_group_upgrades'),
      rows: [
        { name: t('table_feat_lifetime_upgrades'), cols: [true, true, true, true] },
      ]
    }
  ];

  const renderCell = (val) => {
    if (val === true) return <span className={styles['cell-check']} aria-label={t("aria_included")}><Check size={16} /></span>;
    if (val === false) return <span className={styles['cell-minus']} aria-label={t("aria_not_included")}><Minus size={14} /></span>;
    return <span className={styles['cell-label']}>{val}</span>;
  };

  return (
    <InfoPageLayout
      visual={<Zap style={{ color: 'var(--accent-purple)' }} size={48} aria-hidden="true" />}
      title={t('pricing_page_title')}
      subtitle={t('pricing_page_subtitle')}
      hideFrameOnMobile={true}
    >

      {/* ── Trust badges ── */}
      <div className={styles['trust-row']}>
        <span className={styles['trust-badge']}><Check size={14} /> {t('pricing_trust_same_price').replace('{price}', price)}</span>
        <span className={styles['trust-badge']}><Check size={14} /> {t('pricing_trust_upgrades')}</span>
        <span className={styles['trust-badge']}><Check size={14} /> {t('pricing_trust_no_sub')}</span>
      </div>

      {/* ── Four edition cards ── */}
      <div className={styles['cards-grid']}>

        {/* Card 1: App Store Free */}
        <div className={styles['edition-card']}>
          <div className={styles['card-badge-row']}>
            <span className={styles['price-badge']}>{t('table_price_free')}</span>
          </div>
          <h2 className={styles['card-title']}>{t('pricing_card_as_free_title')}</h2>
          <p className={styles['card-body']}>{t('pricing_card_as_free_body')}</p>
          <div className={styles['card-cta']}>
            <MacAppStoreButton lang={lang} height={44} dict={dict} />
          </div>
        </div>

        {/* Card 2: App Store Pro */}
        <div className={styles['edition-card']}>
          <div className={styles['card-badge-row']}>
            <span className={styles['price-badge']}>{price} {t('terms_sec_2_title') ? '' : t('pricing_one_time')}</span>
            <span className={styles['iap-badge']}>{t('table_cell_unlock_in_app')}</span>
          </div>
          <h2 className={styles['card-title']}>{t('pricing_card_as_pro_title')}</h2>
          <p className={styles['card-body']}>{t('pricing_card_as_pro_body')}</p>
          <p className={styles['card-note']}>{t('pricing_card_as_pro_note')}</p>
          <div className={styles['card-cta']}>
            <MacAppStoreButton lang={lang} height={44} dict={dict} />
          </div>
        </div>

        {/* Card 3: Direct Free */}
        <div className={styles['edition-card']}>
          <div className={styles['card-badge-row']}>
            <span className={styles['price-badge']}>{t('table_price_free')}</span>
          </div>
          <h2 className={styles['card-title']}>{t('pricing_card_direct_free_title')}</h2>
          <p className={styles['card-body']}>{t('pricing_card_direct_free_body')}</p>
          <div className={styles['card-cta']}>
            <Button href={DMG_DOWNLOAD_URL} variant="direct" size="md" target="_blank" rel="noopener noreferrer">
              {t('btn_download_dmg')}
            </Button>
          </div>
        </div>

        {/* Card 4: Direct Pro — Recommended */}
        <div className={`${styles['edition-card']} ${styles['edition-card--featured']}`}>
          <div className={styles['card-badge-row']}>
            <span className={styles['price-badge']}>{price}</span>
            <span className={styles['recommended-badge']}>{t('pricing_recommended_badge')}</span>
          </div>
          <h2 className={styles['card-title']}>{t('pricing_card_direct_pro_title')}</h2>
          <p className={styles['card-body']}>{t('pricing_card_direct_pro_body')}</p>
          <div className={styles['card-cta']}>
            <Button href={STORE_URL} variant="primary" size="md" target="_blank" rel="noopener noreferrer nofollow">
              {t('btn_buy_direct').replace('{price}', price)}
            </Button>
          </div>
        </div>

      </div>

      {/* Desktop View: 4-Column Table */}
      <div className={styles['desktop-table-container']}>
        <div className={styles['table-wrapper']}>
          <table className={styles['comparison-table']}>
            <thead>
              <tr>
                <th className={styles['col-feature']}>{t('table_header_feature')}</th>
                <th className={styles['col-edition']}>{t('table_header_as_free')}</th>
                <th className={styles['col-edition']}>{t('table_header_as_pro')}</th>
                <th className={styles['col-edition']}>{t('table_header_direct_free')}</th>
                <th className={`${styles['col-edition']} ${styles['col-featured']}`}>{t('table_header_direct_pro')} ⭐</th>
              </tr>
            </thead>
            <tbody>
              {tableGroups.map((group) => (
                <React.Fragment key={group.label}>
                  <tr className={styles['group-header-row']}>
                    <td colSpan={5} className={styles['group-label']}>{group.label}</td>
                  </tr>
                  {group.rows.map((row, idx) => (
                    <tr key={idx} className={styles['table-row']}>
                      <td className={styles['feat-name']}>{row.name}</td>
                      {row.cols.map((val, ci) => (
                        <td key={ci} className={`${styles['feat-cell']} ${ci === 3 ? styles['cell-featured'] : ''}`}>
                          {renderCell(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
              {/* Pricing row */}
              <tr className={styles['pricing-row']}>
                <td className={styles['feat-name']}>{t('table_feat_pricing')}</td>
                <td className={styles['feat-cell']}>{t('table_price_free')}</td>
                <td className={styles['feat-cell']}>{price}</td>
                <td className={styles['feat-cell']}>{t('table_price_free')}</td>
                <td className={`${styles['feat-cell']} ${styles['cell-featured']}`}>{price}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile View: Two 2-Column Tables */}
      <div className={styles['mobile-tables-container']}>
        {/* Table 1: Free vs Pro */}
        <div className={styles['mobile-table-card']}>
          <h3 className={styles['mobile-table-heading']}>{t('table_group_core')} & {t('table_group_pro')}</h3>
          <div className={styles['table-wrapper']}>
            <table className={styles['comparison-table']}>
              <thead>
                <tr>
                  <th className={styles['col-feature']}>{t('table_header_feature')}</th>
                  <th className={styles['col-edition']}>{t('table_price_free')}</th>
                  <th className={`${styles['col-edition']} ${styles['col-featured']}`}>{t('table_header_pro')} ⭐</th>
                </tr>
              </thead>
              <tbody>
                {tableGroups.filter((_, gIdx) => gIdx !== 3).map((group) => (
                  <React.Fragment key={group.label}>
                    <tr className={styles['group-header-row']}>
                      <td colSpan={3} className={styles['group-label']}>{group.label}</td>
                    </tr>
                    {group.rows.map((row, idx) => (
                      <tr key={idx} className={styles['table-row']}>
                        <td className={styles['feat-name']}>{row.name}</td>
                        <td className={styles['feat-cell']}>{renderCell(row.cols[0])}</td>
                        <td className={`${styles['feat-cell']} ${styles['cell-featured']}`}>{renderCell(row.cols[1])}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
                <tr className={styles['pricing-row']}>
                  <td className={styles['feat-name']}>{t('table_feat_pricing')}</td>
                  <td className={styles['feat-cell']}>{t('table_price_free')}</td>
                  <td className={`${styles['feat-cell']} ${styles['cell-featured']}`}>{price}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: App Store vs Direct Purchase */}
        {tableGroups[3] && (
          <div className={styles['mobile-table-card']}>
            <h3 className={styles['mobile-table-heading']}>{t('table_group_advantages')}</h3>
            <div className={styles['table-wrapper']}>
              <table className={styles['comparison-table']}>
                <thead>
                  <tr>
                    <th className={styles['col-feature']}>{t('table_header_feature')}</th>
                    <th className={styles['col-edition']}>{t('table_header_app_store')}</th>
                    <th className={`${styles['col-edition']} ${styles['col-featured']}`}>{t('table_header_direct')} ⭐</th>
                  </tr>
                </thead>
                <tbody>
                  {tableGroups[3].rows.map((row, idx) => (
                    <tr key={`adv-${idx}`} className={styles['table-row']}>
                      <td className={styles['feat-name']}>{row.name}</td>
                      <td className={styles['feat-cell']}>{renderCell(row.cols[1])}</td>
                      <td className={`${styles['feat-cell']} ${styles['cell-featured']}`}>{renderCell(row.cols[3])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── Which edition? ── */}
      <h2 className={styles['section-title']}>{t('pricing_choose_title')}</h2>
      <div className={styles['choose-grid']}>
        <div className={styles['choose-card']}>
          <div className={styles['choose-header']}>
            <span className={styles['choose-icon']}><Shield size={20} /></span>
            <h3>{t('pricing_choose_store_title')}</h3>
          </div>
          <p>{t('pricing_choose_store_body')}</p>
          <div className={styles['choose-cta']}>
            <MacAppStoreButton lang={lang} height={44} dict={dict} />
          </div>
        </div>
        <div className={`${styles['choose-card']} ${styles['choose-card--featured']}`}>
          <div className={styles['choose-header']}>
            <span className={styles['choose-icon']}><Zap size={20} /></span>
            <h3>{t('pricing_choose_direct_title')}</h3>
          </div>
          <p>{t('pricing_choose_direct_body')}</p>
          <div className={styles['choose-cta']}>
            <Button href={STORE_URL} variant="primary" size="md" target="_blank" rel="noopener noreferrer nofollow">
              {t('btn_buy_direct').replace('{price}', price)}
            </Button>
          </div>
        </div>
      </div>
      <p className={styles['choose-summary']}>{t('pricing_choose_summary').replace('{price}', price)}</p>

      {/* ── Claim banner ── */}
      <div className={styles['claim-banner']}>
        <div className={styles['claim-header']}>
          <Key size={20} className={styles['claim-icon']} aria-hidden="true" />
          <h3>{t('pricing_claim_title')}</h3>
        </div>
        <p className={styles['claim-body']}>{t('pricing_claim_body')}</p>
        <div className={styles['claim-cta']}>
          <Button href="/claim" variant="secondary" size="md">
            {t('pricing_claim_btn')}
            <ArrowRight size={16} style={{ marginLeft: '6px' }} />
          </Button>
        </div>
      </div>

    </InfoPageLayout>
  );
}
