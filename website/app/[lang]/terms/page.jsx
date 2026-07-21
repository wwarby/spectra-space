import TermsPage from '../../components/pages/TermsPage/TermsPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'terms',
  titleKey: 'terms_title',
  descKey: 'terms_seo_desc',
  fallbackTitle: 'Terms of Service'
});

export default async function TermsRoute({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'terms', pageName: dict.terms_title || 'Terms of Service' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <TermsPage dict={dict} lang={lang} />
    </PageLayout>
  );
}
