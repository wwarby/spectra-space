import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata() {
  const dict = translations.en;
  const canonicalUrl = 'https://spectraspace.app/get-started';
  const title = `Get Started with SpectraSpace | Disk Space Visualizer`;
  const description = getSeoDescription(
    dict,
    'get_started_seo_desc',
    `Learn how to install SpectraSpace from the Mac App Store and choose between the Free sandboxed scan edition and the Pro subscription.`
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
      locale: 'en'
    })
  };
}

export default function GetStarted() {
  return <ClientPage lang="en" tab="get-started" />;
}
