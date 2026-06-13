import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';
import { getSeoDescription } from '../../seo-helper';

export async function generateMetadata() {
  const dict = translations.en;
  const canonicalUrl = 'https://spectraspace.app/terms';
  const description = getSeoDescription(
    dict,
    'terms_seo_desc',
    `Read the SpectraSpace terms of service. Review license grants, warranty disclaimers, governing law, and usage limitations of our macOS application.`
  );
  
  return {
    title: `${dict.terms_title} | SpectraSpace`,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/terms',
        'x-default': 'https://spectraspace.app/terms',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/terms`;
          return acc;
        }, {})
      }
    },
    openGraph: {
      url: canonicalUrl
    }
  };
}

export default function Terms() {
  return <ClientPage lang="en" tab="terms" />;
}
