import TermsPage from '../../components/pages/TermsPage/TermsPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'terms',
  titleKey: 'terms_title',
  descKey: 'terms_seo_desc',
  fallbackTitle: 'Terms of Service'
});

export default async function TermsRoute({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  return (
    <PageLayout lang={lang} dict={dict}>
      <TermsPage dict={dict} />
    </PageLayout>
  );
}
