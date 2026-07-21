import FeaturesPage from '../../components/pages/FeaturesPage/FeaturesPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getSoftwareApplicationSchema, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'features',
  titleKey: 'nav_features',
  descKey: 'features_seo_desc',
  fallbackTitle: 'Features'
});

export default async function Features({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const appSchema = getSoftwareApplicationSchema({ lang, dict });
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'features', pageName: dict.nav_features || 'Features' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <FeaturesPage lang={lang} dict={dict} />
    </PageLayout>
  );
}
