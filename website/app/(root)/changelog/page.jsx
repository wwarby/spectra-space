import ChangelogPage from '../../components/pages/ChangelogPage/ChangelogPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'changelog',
  titleKey: 'changelog_seo_title',
  descKey: 'changelog_seo_desc',
  fallbackTitle: 'Version History — SpectraSpace'
});

export default function Changelog() {
  const { lang, dict } = getPageProps();
  const breadcrumbSchema = getBreadcrumbSchema({ lang, path: 'changelog', pageName: dict.changelog_title || 'Version History' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ChangelogPage dict={dict} />
    </PageLayout>
  );
}
