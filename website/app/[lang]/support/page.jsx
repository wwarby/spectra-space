import SupportPage from '../../components/pages/SupportPage/SupportPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'support',
  titleKey: 'support_title',
  descKey: 'support_seo_desc',
  fallbackTitle: 'Support'
});

export default async function SupportRoute({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  return (
    <PageLayout lang={lang} dict={dict}>
      <SupportPage dict={dict} />
    </PageLayout>
  );
}
