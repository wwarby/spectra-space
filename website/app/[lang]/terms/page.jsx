import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/terms`;
  const title = `${dict.terms_title} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'terms_seo_desc',
    `Read the SpectraSpace terms of service. Review license grants, warranty disclaimers, governing law, and usage limitations of our macOS application.`
  );
  
  return {
    title,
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
    ...getBaseMetadata({
      title,
      description,
      url: canonicalUrl,
      locale: lang
    })
  };
}

export default async function Terms({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  return <ClientPage lang={lang} tab="terms" />;
}
