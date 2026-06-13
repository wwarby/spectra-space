import ClientPage from '../ClientPage';
import { translations } from '../../src/i18n';

export async function generateMetadata() {
  const dict = translations.en;
  return {
    title: `Get Started with SpectraSpace | Disk Space Visualizer`,
    description: `Learn how to install SpectraSpace from the Mac App Store and choose between the Free sandboxed scan edition and the Pro subscription.`,
    alternates: {
      canonical: 'https://spectraspace.app/get-started',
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

export default function GetStarted() {
  return <ClientPage lang="en" tab="get-started" />;
}
