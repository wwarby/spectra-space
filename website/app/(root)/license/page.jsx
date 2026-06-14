import LicensePage from '../../components/pages/LicensePage/LicensePage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata() {
  const dict = translations.en;
  const canonicalUrl = 'https://spectraspace.app/license';
  const title = `${dict.nav_license || 'License'} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'license_seo_desc'
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/license',
        'x-default': 'https://spectraspace.app/license',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/license`;
          return acc;
        }, {})
      }
    },
    ...getBaseMetadata({
      title,
      description,
      url: canonicalUrl,
      locale: 'en',
      dict
    })
  };
}

export default function License() {
  const dict = translations.en;
  return (
    <PageLayout lang="en" dict={dict}>
      <LicensePage dict={dict} />
    </PageLayout>
  );
}
