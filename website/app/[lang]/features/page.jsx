import FeaturesPage from '../../components/pages/FeaturesPage/FeaturesPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'features',
  titleKey: 'nav_features',
  descKey: 'features_seo_desc',
  fallbackTitle: 'Features'
});

export default async function Features({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  return (
    <PageLayout lang={lang} dict={dict}>
      <FeaturesPage dict={dict} />
    </PageLayout>
  );
}
