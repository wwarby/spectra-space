import SupportPage from '../../components/pages/SupportPage/SupportPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'support',
  titleKey: 'support_title',
  descKey: 'support_seo_desc',
  fallbackTitle: 'Support'
});

export default function Support() {
  const { lang, dict } = getPageProps();
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'support', pageName: dict.support_title || 'Support' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <SupportPage dict={dict} />
    </PageLayout>
  );
}
