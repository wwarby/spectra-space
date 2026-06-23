import { Suspense } from 'react';
import ClaimPage from '../../components/pages/ClaimPage/ClaimPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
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
  const breadcrumbSchema = getBreadcrumbSchema({ lang, path: 'claim', pageName: dict.claim_title || 'Claim Your License' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Suspense fallback={null}>
        <ClaimPage dict={dict} />
      </Suspense>
    </PageLayout>
  );
}
