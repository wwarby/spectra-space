import FeaturesPage from '../../components/pages/FeaturesPage/FeaturesPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'features',
  titleKey: 'nav_features',
  descKey: 'features_seo_desc',
  fallbackTitle: 'Features'
});

export default function Features() {
  const { lang, dict } = getPageProps();
  return (
    <PageLayout lang={lang} dict={dict}>
      <FeaturesPage dict={dict} />
    </PageLayout>
  );
}
