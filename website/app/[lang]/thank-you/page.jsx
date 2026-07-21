import ThankYouPage from '../../components/pages/ThankYouPage/ThankYouPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'thank-you',
  titleKey: 'thank_you_seo_title',
  descKey: 'thank_you_seo_desc',
  fallbackTitle: 'Thank You'
});

export default async function ThankYou({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'thank-you', pageName: dict.thank_you_title || 'Thank You' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ThankYouPage dict={dict} />
    </PageLayout>
  );
}
