import LicensePage from '../../components/pages/LicensePage/LicensePage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'license',
  titleKey: 'nav_license',
  descKey: 'license_seo_desc',
  fallbackTitle: 'License'
});

export default async function LicenseRoute({ params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  return (
    <PageLayout lang={lang} dict={dict}>
      <LicensePage dict={dict} />
    </PageLayout>
  );
}
