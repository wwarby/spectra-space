import ClientPage from '../ClientPage';
import { translations } from '../../src/i18n';

export async function generateMetadata() {
  const dict = translations.en;
  return {
    title: `${dict.privacy_title} | SpectraSpace`,
    description: `Read the SpectraSpace privacy policy. Learn how we guarantee zero-PII collection, protect your directory contents, and securely handle support requests.`,
    alternates: {
      canonical: 'https://spectraspace.app/privacy',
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

export default function Privacy() {
  return <ClientPage lang="en" tab="privacy" />;
}
