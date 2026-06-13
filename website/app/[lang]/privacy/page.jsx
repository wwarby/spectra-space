import ClientPage from '../../ClientPage';
import { translations } from '../../../src/i18n';
import { getSeoDescription } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/privacy`;
  const description = getSeoDescription(
    dict,
    'privacy_seo_desc',
    `Read the SpectraSpace privacy policy. Learn how we guarantee zero-PII collection, protect your directory contents, and securely handle support requests.`
  );
  
  return {
    title: `${dict.privacy_title} | SpectraSpace`,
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
    openGraph: {
      url: canonicalUrl
    }
  };
}

export default async function Privacy({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  return <ClientPage lang={lang} tab="privacy" />;
}
