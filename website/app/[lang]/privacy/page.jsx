import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  
  return {
    title: `${dict.privacy_title} | SpectraSpace`,
    description: dict.privacy_last_updated,
    alternates: {
      canonical: `https://spectraspace.app/${lang}/privacy`,
      languages: {
        'en': 'https://spectraspace.app/privacy',
        'x-default': 'https://spectraspace.app/privacy',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/privacy`;
          return acc;
        }, {})
      }
    }
  };
}

export default async function Privacy({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  return <ClientPage lang={lang} tab="privacy" />;
}
