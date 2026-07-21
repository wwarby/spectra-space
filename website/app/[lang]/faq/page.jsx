import FAQPage from '../../components/pages/FAQPage/FAQPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getFAQSchema, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'faq',
  titleKey: 'faq_title',
  descKey: 'faq_subtitle',
  fallbackTitle: 'FAQ'
});

export default async function FAQ({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const faqSchema = getFAQSchema({ dict, lang });
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'faq', pageName: dict.faq_title || 'FAQ' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <FAQPage lang={lang} dict={dict} />
    </PageLayout>
  );
}
