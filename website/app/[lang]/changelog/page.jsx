import ChangelogPage from '../../components/pages/ChangelogPage/ChangelogPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps, getBreadcrumbSchema } from '../../route-helpers';
import rootPkg from '../../../../package.json';

export const generateMetadata = makeGenerateMetadata({
  path: 'changelog',
  titleKey: 'changelog_seo_title',
  descKey: 'changelog_seo_desc',
  fallbackTitle: 'Version History — SpectraSpace'
});

export default async function Changelog({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const breadcrumbSchema = getBreadcrumbSchema({ lang, dict, path: 'changelog', pageName: dict.changelog_title || 'Version History' });

  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ChangelogPage dict={dict} currentVersion={rootPkg.version} />
    </PageLayout>
  );
}
