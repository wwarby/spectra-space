import { translations } from '../src/i18n';

export function getSeoDescription(dict, pageDescKey, fallbackText) {
  return (pageDescKey ? dict[pageDescKey] : null) || (pageDescKey ? translations.en[pageDescKey] : null) || fallbackText;
}

export function getBaseMetadata({ title, description, url, locale = 'en', dict }) {
  const resolvedDict = dict || translations[locale] || translations.en;
  const allLocales = Object.keys(translations);
  const localeAlternate = allLocales.filter((l) => l !== locale);

  return {
    openGraph: {
      title,
      description,
      url,
      siteName: 'SpectraSpace',
      locale,
      localeAlternate,
      type: 'website',
      images: [
        {
          url: 'https://spectraspace.app/logo_square_240.webp',
          width: 240,
          height: 240,
          alt: resolvedDict.about_description || 'SpectraSpace Disk Space Visualizer',
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://spectraspace.app/logo_square_240.webp'],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    }
  };
}
