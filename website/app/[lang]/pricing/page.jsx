import PricingPage from '../../components/pages/PricingPage/PricingPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'pricing',
  titleKey: 'pricing_seo_title',
  descKey: 'pricing_seo_desc',
  fallbackTitle: 'Pricing — SpectraSpace'
});

export default async function Pricing({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const breadcrumbSchema = getBreadcrumbSchema({ lang, path: 'pricing', pageName: dict.pricing_page_title || 'Get SpectraSpace' });

  return (
    <PageLayout lang={lang} dict={dict} noNav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <PricingPage lang={lang} dict={dict} />
    </PageLayout>
  );
}
