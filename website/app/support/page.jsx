import ClientPage from '../ClientPage';
import { translations } from '../../src/i18n';

export async function generateMetadata() {
  const dict = translations.en;
  return {
    title: `${dict.support_title} | SpectraSpace`,
    description: `Contact SpectraSpace support. Submit feature requests, bug reports, and get assistance with disk space visualizer parameters.`,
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
