import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  
  return {
    title: `${dict.nav_get_started || 'Get Started'} | SpectraSpace`,
    description: dict.get_started_seo_desc || `Learn how to scan your Mac storage, locate large folders visually, and manage your Free vs Pro subscription.`,
    alternates: {
      canonical: `https://spectraspace.app/${lang}/get-started`,
      languages: {
        'en': 'https://spectraspace.app/get-started',
        'x-default': 'https://spectraspace.app/get-started',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/get-started`;
          return acc;
        }, {})
      }
    }
  };
}

export default async function GetStarted({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  return <ClientPage lang={lang} tab="get-started" />;
}
