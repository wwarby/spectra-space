import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata() {
  const dict = translations.en;
  const canonicalUrl = 'https://spectraspace.app/privacy';
  const title = `${dict.privacy_title} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'privacy_seo_desc',
    `Read the SpectraSpace privacy policy. Learn how we guarantee zero-PII collection, protect your directory contents, and securely handle support requests.`
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/privacy',
        'x-default': 'https://spectraspace.app/privacy',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/privacy`;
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

export default function Privacy() {
  return <ClientPage lang="en" tab="privacy" />;
}
