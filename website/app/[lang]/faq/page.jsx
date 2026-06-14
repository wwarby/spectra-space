import FAQPage from '../../components/pages/FAQPage/FAQPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'faq',
  titleKey: 'faq_title',
  descKey: 'faq_subtitle',
  fallbackTitle: 'FAQ'
});

export default async function FAQ({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  return (
    <PageLayout lang={lang} dict={dict}>
      <FAQPage dict={dict} />
    </PageLayout>
  );
}
