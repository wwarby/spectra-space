import { translations } from '../src/i18n';

export function getSeoDescription(dict, pageDescKey, fallbackText) {
  let desc = (pageDescKey ? dict[pageDescKey] : null) || (pageDescKey ? translations.en[pageDescKey] : null) || fallbackText;
  
  if (desc && desc.length < 110 && dict.hero_subtitle) {
    desc = `${desc} ${dict.hero_subtitle}`.trim();
  }
  
  if (desc && desc.length > 160) {
    desc = desc.substring(0, 157) + '...';
  }
  
  return desc;
}

export function getBaseMetadata({ title, description, url, locale = 'en', dict }) {
  const resolvedDict = dict || translations[locale] || translations.en;
  return {
    openGraph: {
      title,
      description,
      url,
      siteName: 'SpectraSpace',
      locale,
      type: 'website',
      images: [
        {
          url: 'https://spectraspace.app/logo_square_240.webp?v=3',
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
      images: ['https://spectraspace.app/logo_square_240.webp?v=3'],
    }
  };
}
