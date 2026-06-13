import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';
import { getSeoDescription } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/get-started`;
  const description = getSeoDescription(
    dict,
    'get_started_seo_desc',
    `Learn how to scan your Mac storage, locate large folders visually, and manage your Free vs Pro subscription.`
  );
  
  return {
    title: `${dict.nav_get_started || 'Get Started'} | SpectraSpace`,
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
    openGraph: {
      url: canonicalUrl
    }
  };
}

export default async function GetStarted({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  return <ClientPage lang={lang} tab="get-started" />;
}
