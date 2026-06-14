import GetStartedPage from '../../components/pages/GetStartedPage/GetStartedPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'get-started',
  titleKey: 'nav_get_started',
  descKey: 'get_started_seo_desc',
  fallbackTitle: 'Get Started'
});

export default async function GetStarted({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  return (
    <PageLayout lang={lang} dict={dict}>
      <GetStartedPage dict={dict} />
    </PageLayout>
  );
}
