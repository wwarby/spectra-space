import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata() {
  const dict = translations.en;
  const canonicalUrl = 'https://spectraspace.app/support';
  const title = `${dict.support_title} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'support_seo_desc',
    `Contact SpectraSpace support. Submit feature requests, bug reports, and get assistance with disk space visualizer parameters.`
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/support',
        'x-default': 'https://spectraspace.app/support',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/support`;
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

export default function Support() {
  return <ClientPage lang="en" tab="support" />;
}
