import ClientPage from '../ClientPage';
import { translations } from '../../src/i18n';

export async function generateMetadata() {
  const dict = translations.en;
  return {
    title: `${dict.support_title} | SpectraSpace`,
    description: dict.support_subtitle,
    alternates: {
      canonical: 'https://spectraspace.app/support',
      languages: {
        'en': 'https://spectraspace.app/support',
        'x-default': 'https://spectraspace.app/support',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/support`;
          return acc;
        }, {})
      }
    }
  };
}

export default function Support() {
  return <ClientPage lang="en" tab="support" />;
}
