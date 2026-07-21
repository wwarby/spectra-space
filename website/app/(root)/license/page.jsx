import LicensePage from '../../components/pages/LicensePage/LicensePage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'license',
  titleKey: 'nav_license',
  descKey: 'license_seo_desc',
  fallbackTitle: 'License'
});

export default function License() {
  const { lang, dict } = getPageProps();
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'license', pageName: dict.nav_license || 'License' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <LicensePage dict={dict} />
    </PageLayout>
  );
}
