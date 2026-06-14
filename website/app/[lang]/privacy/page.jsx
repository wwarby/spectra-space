import PrivacyPage from '../../components/pages/PrivacyPage/PrivacyPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'privacy',
  titleKey: 'privacy_title',
  descKey: 'privacy_seo_desc',
  fallbackTitle: 'Privacy Policy'
});

export default async function PrivacyRoute({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  return (
    <PageLayout lang={lang} dict={dict}>
      <PrivacyPage dict={dict} />
    </PageLayout>
  );
}
