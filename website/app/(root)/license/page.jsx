import LicensePage from '../../components/pages/LicensePage/LicensePage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { makeGenerateMetadata, getPageProps } from '../../route-helpers';

export const generateMetadata = makeGenerateMetadata({
  path: 'license',
  titleKey: 'nav_license',
  descKey: 'license_seo_desc',
  fallbackTitle: 'License'
});

export default function License() {
  const { lang, dict } = getPageProps();
  return (
    <PageLayout lang={lang} dict={dict}>
      <LicensePage dict={dict} />
    </PageLayout>
  );
}
