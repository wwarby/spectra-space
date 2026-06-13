import ClientPage from '../ClientPage';
import { translations } from '../../src/i18n';

export async function generateMetadata() {
  const dict = translations.en;
  return {
    title: `${dict.terms_title} | SpectraSpace`,
    description: dict.terms_last_updated,
    alternates: {
      canonical: 'https://spectraspace.app/terms',
      languages: {
        'en': 'https://spectraspace.app/terms',
        'x-default': 'https://spectraspace.app/terms',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/terms`;
          return acc;
        }, {})
      }
    }
  };
}

export default function Terms() {
  return <ClientPage lang="en" tab="terms" />;
}
