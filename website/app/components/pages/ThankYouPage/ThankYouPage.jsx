import React from 'react';
import { CheckCircle } from 'lucide-react';
import InfoPageLayout from '../../organisms/InfoPageLayout/InfoPageLayout';
import Button from '../../atoms/Button/Button';

export default function ThankYouPage({ dict }) {
  const t = (key) => dict?.[key] || key;

  return (
    <InfoPageLayout
      visual={<CheckCircle style={{ color: '#22c55e' }} size={48} aria-hidden="true" />}
      title={t('thank_you_title')}
      subtitle={t('thank_you_body')}
    >
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        <p style={{ fontSize: '1.1rem', marginBottom: '24px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
          {t('thank_you_instructions')}
        </p>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap', marginTop: '30px' }}>
          <Button 
            href="https://github.com/wwarby/spectra-space/releases" 
            target="_blank"
            rel="noopener noreferrer"
            variant="primary" 
            size="lg"
          >
            {t('btn_download_free') || "Download Free"}
          </Button>
          <Button 
            href="/" 
            variant="secondary" 
            size="lg"
          >
            {t('btn_back_home') || "Back to Home"}
          </Button>
        </div>
      </div>
    </InfoPageLayout>
  );
}
