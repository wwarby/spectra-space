import GetStartedPage from '../../components/pages/GetStartedPage/GetStartedPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/get-started`;
  const title = `${dict.nav_get_started} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'get_started_seo_desc'
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/get-started',
        'x-default': 'https://spectraspace.app/get-started',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/get-started`;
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

export default async function GetStarted({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = { ...translations.en, ...(translations[lang] || {}) };
  return (
    <PageLayout lang={lang} dict={dict}>
      <GetStartedPage dict={dict} />
    </PageLayout>
  );
}
