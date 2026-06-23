"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Key, Copy, Check } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Button from '../../atoms/Button/Button';
import ErrorMessage from '../../atoms/ErrorMessage/ErrorMessage';
import { DMG_DOWNLOAD_URL } from '../../../constants';

export default function ClaimPage({ dict }) {
  const t = (key) => dict?.[key] || key;
  const searchParams = useSearchParams();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState(null);
  const [hasCode, setHasCode] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (!successData) return;
    try {
      await navigator.clipboard.writeText(successData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  }, [successData]);

  // Use a ref to ensure we only auto-submit once when searchParams is loaded
  const hasAutoSubmitted = useRef(false);

  const verifyTransaction = useCallback(async (txnId) => {
    if (!txnId.trim()) {
      setHasCode(false);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessData(null);

    try {
      const res = await fetch('/api/claim-license', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transactionId: txnId.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || dict?.['claim_error_failed'] || 'claim_error_failed');
      } else {
        setSuccessData(data.licenseKey);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(dict?.['claim_error_network'] || 'claim_error_network');
    } finally {
      setSubmitting(false);
    }
  }, [dict]);

  // Pre-fill transaction ID from URL query parameter and auto-verify
  useEffect(() => {
    const txn = searchParams.get('txn');
    if (txn) {
      if (!hasAutoSubmitted.current) {
        hasAutoSubmitted.current = true;
        verifyTransaction(txn);
      }
    } else {
      setHasCode(false);
    }
  }, [searchParams, verifyTransaction]);

  return (
    <InfoPageLayout
      visual={<Key style={{ color: 'var(--accent-purple || #a855f7)' }} size={48} aria-hidden="true" />}
      title={t('claim_title')}
      subtitle={t('claim_subtitle')}
    >
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px 0' }}>
        
        {!hasCode ? (
          /* Case 1: No claim code found in the URL */
          <div style={{
            background: 'rgba(255, 255, 255, 0.01)',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            borderRadius: '16px',
            padding: '32px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            boxShadow: '0 4px 30px rgba(0, 0, 0, 0.2)',
            backdropFilter: 'blur(5px)',
            textAlign: 'left'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
              {t('claim_instructions_title')}
            </h3>
            
            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.6' }}>
              {t('claim_instructions_subtitle')}
            </p>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                <div style={{
                  background: 'rgba(168, 85, 247, 0.1)',
                  color: '#a855f7',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700',
                  fontSize: '0.9rem',
                  flexShrink: 0
                }}>1</div>
                <div>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', margin: 0, lineHeight: '1.5' }}>
                    {t('claim_instructions_step_1')}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                <div style={{
                  background: 'rgba(168, 85, 247, 0.1)',
                  color: '#a855f7',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700',
                  fontSize: '0.9rem',
                  flexShrink: 0
                }}>2</div>
                <div>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', margin: 0, lineHeight: '1.5' }}>
                    {t('claim_instructions_step_2')}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                <div style={{
                  background: 'rgba(168, 85, 247, 0.1)',
                  color: '#a855f7',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700',
                  fontSize: '0.9rem',
                  flexShrink: 0
                }}>3</div>
                <div>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', margin: 0, lineHeight: '1.5' }}>
                    {t('claim_instructions_step_3')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : submitting ? (
          /* Case 2: Verification in progress */
          <div style={{
            background: 'rgba(255, 255, 255, 0.01)',
            border: '1px solid rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            padding: '40px 20px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid rgba(168, 85, 247, 0.1)',
              borderTopColor: 'var(--accent-purple || #a855f7)',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700' }}>
              {t('claim_validating_purchase')}
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>
              {t('claim_validating_purchase_sub')}
            </p>
          </div>
        ) : successData ? (
          /* Case 3: Verification Succeeded */
          <div style={{
            background: 'rgba(34, 197, 94, 0.05)',
            border: '1px solid rgba(34, 197, 94, 0.2)',
            borderRadius: '12px',
            padding: '24px',
            textAlign: 'center'
          }}>
            <h3 style={{ color: '#22c55e', fontSize: '1.25rem', fontWeight: '700', marginBottom: '10px' }}>
              {t('claim_success_title')}
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              {t('claim_success_body')}
            </p>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'rgba(0, 0, 0, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '8px',
              padding: '12px 16px',
              fontSize: '1.1rem',
              fontFamily: 'monospace',
              fontWeight: 'bold',
              color: 'var(--text-primary)',
              letterSpacing: '1px',
              marginBottom: '24px'
            }}>
              <span style={{ userSelect: 'all', wordBreak: 'break-all' }}>
                {successData}
              </span>
              <button
                onClick={handleCopy}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: copied ? '#22c55e' : 'var(--text-secondary)',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.8rem',
                  fontFamily: 'inherit',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                  marginLeft: '12px',
                  userSelect: 'none',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  backgroundColor: 'rgba(255, 255, 255, 0.02)'
                }}
                aria-label={copied ? t('btn_copied') : t('btn_copy')}
                title={copied ? t('btn_copied') : t('btn_copy')}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {copied ? t('btn_copied') : t('btn_copy')}
                </span>
              </button>
            </div>
            
            {/* Step-by-step instructions to switch to unsandboxed direct download version */}
            <div style={{
              textAlign: 'left',
              background: 'rgba(255, 255, 255, 0.01)',
              border: '1px solid rgba(255, 255, 255, 0.03)',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '24px'
            }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>
                {t('claim_success_instructions_title')}
              </h4>
              <ol style={{
                margin: 0,
                paddingLeft: '20px',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                lineHeight: '1.4'
              }}>
                <li>{t('claim_success_step_1')}</li>
                <li>{t('claim_success_step_2')}</li>
                <li>{t('claim_success_step_3')}</li>
              </ol>
            </div>

            <Button 
              href={DMG_DOWNLOAD_URL} 
              variant="primary" 
              size="md"
            >
              {t('btn_download_direct_edition')}
            </Button>
          </div>
        ) : (
          /* Case 4: Verification Failed */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <ErrorMessage message={errorMsg} />
            <div style={{
              background: 'rgba(255, 255, 255, 0.01)',
              border: '1px solid rgba(255, 255, 255, 0.03)',
              borderRadius: '12px',
              padding: '20px',
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              lineHeight: '1.5'
            }}>
              {t('claim_retry_in_app')}
            </div>
          </div>
        )}
      </div>
    </InfoPageLayout>
  );
}
