import { Suspense } from 'react';
import { Key } from 'lucide-react';
import ClaimPage from '../../components/pages/ClaimPage/ClaimPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import InfoPageLayout from '../../components/organisms/InfoPageLayout/InfoPageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'claim',
  titleKey: 'claim_seo_title',
  descKey: 'claim_seo_desc',
  fallbackTitle: 'Claim Your License',
  noindex: true
});

export default async function Claim({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'claim', pageName: dict.claim_title || 'Claim Your License' });
  const t = (key) => dict?.[key] || key;

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <InfoPageLayout
        visual={<Key style={{ color: 'var(--accent-purple || #a855f7)' }} size={48} aria-hidden="true" />}
        title={t('claim_title')}
        subtitle={t('claim_subtitle')}
      >
        <Suspense fallback={
          <div style={{ minHeight: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
            <div style={{ width: '30px', height: '30px', border: '3px solid rgba(168, 85, 247, 0.1)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        }>
          <ClaimPage dict={dict} />
        </Suspense>
      </InfoPageLayout>
    </PageLayout>
  );
}
