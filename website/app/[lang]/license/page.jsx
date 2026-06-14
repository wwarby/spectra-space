import LicensePage from '../../components/pages/LicensePage/LicensePage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/license`;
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
      locale: lang,
      dict
    })
  };
}

export default async function LicenseRoute({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = { ...translations.en, ...(translations[lang] || {}) };
  return (
    <PageLayout lang={lang} dict={dict}>
      <LicensePage dict={dict} />
    </PageLayout>
  );
}
