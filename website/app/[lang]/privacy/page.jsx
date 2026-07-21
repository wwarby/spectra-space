import PrivacyPage from '../../components/pages/PrivacyPage/PrivacyPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'privacy',
  titleKey: 'privacy_title',
  descKey: 'privacy_seo_desc',
  fallbackTitle: 'Privacy Policy'
});

export default async function PrivacyRoute({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'privacy', pageName: dict.privacy_title || 'Privacy Policy' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <PrivacyPage dict={dict} />
    </PageLayout>
  );
}
