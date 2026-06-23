"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Key } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Button from '../../atoms/Button/Button';

export default function ClaimPage({ dict }) {
  const t = (key) => dict?.[key] || key;
  const searchParams = useSearchParams();

  const [transactionId, setTransactionId] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState(null);
  const [autoFilled, setAutoFilled] = useState(false);

  // Pre-fill transaction ID from URL query parameter
  useEffect(() => {
    const txn = searchParams.get('txn');
    if (txn) {
      setTransactionId(txn);
      setAutoFilled(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!transactionId.trim() || !email.trim()) return;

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
          transactionId: transactionId.trim(),
          email: email.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to claim license key.');
      } else {
        setSuccessData(data.licenseKey);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('An unexpected network error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <InfoPageLayout
      visual={<Key style={{ color: 'var(--accent-purple || #a855f7)' }} size={48} aria-hidden="true" />}
      title={t('claim_title')}
      subtitle={t('claim_subtitle')}
    >
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px 0' }}>
        
        {/* Auto-filled explanation or manual instructions */}
        <div style={{
          background: autoFilled ? 'rgba(34, 197, 94, 0.05)' : 'rgba(255, 255, 255, 0.01)',
          border: `1px solid ${autoFilled ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.03)'}`,
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '30px'
        }}>
          {autoFilled ? (
            <>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '8px', color: '#22c55e' }}>
                {t('claim_auto_title')}
              </h3>
              <p style={{
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
                lineHeight: '1.4',
                margin: 0
              }}>
                {t('claim_auto_body')}
              </p>
            </>
          ) : (
            <>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '12px' }}>
                {t('claim_manual_title')}
              </h3>
              <ol style={{
                margin: 0,
                paddingLeft: '20px',
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                lineHeight: '1.4'
              }}>
                <li>{t('claim_step_1')}</li>
                <li>{t('claim_step_2')}</li>
                <li>{t('claim_step_3')}</li>
              </ol>
            </>
          )}
        </div>

        {/* Claim Form */}
        {successData ? (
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
              background: 'rgba(0, 0, 0, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '8px',
              padding: '12px',
              fontSize: '1.1rem',
              fontFamily: 'monospace',
              fontWeight: 'bold',
              color: 'var(--text-primary)',
              letterSpacing: '1px',
              marginBottom: '20px',
              userSelect: 'all'
            }}>
              {successData}
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              {t('claim_success_instructions')}
            </p>
            <Button 
              href="https://github.com/wwarby/spectra-space/releases" 
              target="_blank"
              rel="noopener noreferrer"
              variant="primary" 
              size="md"
            >
              {t('btn_download_free') || "Download DMG"}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            borderRadius: '12px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
             <div style={{ display: autoFilled ? 'none' : 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="transactionId" style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                {t('claim_field_code_label')}
              </label>
              <input
                id="transactionId"
                type="text"
                required
                autoComplete="off"
                data-1pass-ignore="true"
                spellCheck="false"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                readOnly={autoFilled}
                placeholder="e.g. SSMC-3V6FXZKP3L5-A3F8"
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  background: autoFilled ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.2)',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  opacity: autoFilled ? 0.7 : 1
                }}
              />
              {autoFilled && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {t('claim_auto_prefilled')}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="email" style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                {t('claim_field_email_label')}
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="off"
                data-1pass-ignore="true"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  background: 'rgba(0, 0, 0, 0.2)',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem'
                }}
              />
            </div>

            {errorMsg && (
              <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '4px' }}>
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !transactionId.trim() || !email.trim()}
              style={{
                background: 'linear-gradient(135deg, var(--accent-indigo), var(--accent-purple))',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: (submitting || !transactionId.trim() || !email.trim()) ? 'not-allowed' : 'pointer',
                opacity: (submitting || !transactionId.trim() || !email.trim()) ? 0.6 : 1,
                marginTop: '8px'
              }}
            >
              {submitting ? t('claim_verifying') : t('claim_submit')}
            </button>
          </form>
        )}
      </div>
    </InfoPageLayout>
  );
}
