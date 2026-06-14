import GetStartedPage from '../../components/pages/GetStartedPage/GetStartedPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'get-started',
  titleKey: 'nav_get_started',
  descKey: 'get_started_seo_desc',
  fallbackTitle: 'Get Started'
});

export default function GetStarted() {
  const { lang, dict } = getPageProps();
  return (
    <PageLayout lang={lang} dict={dict}>
      <GetStartedPage dict={dict} />
    </PageLayout>
  );
}
