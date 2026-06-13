export function getSeoDescription(dict, pageDescKey, fallbackText) {
  let desc = (pageDescKey ? dict[pageDescKey] : null) || fallbackText;
  
  if (desc.length < 110 && dict.hero_subtitle) {
    desc = `${desc} ${dict.hero_subtitle}`.trim();
  }
  
  if (desc.length > 160) {
    desc = desc.substring(0, 157) + '...';
  }
  
  return desc;
}

export function getBaseMetadata({ title, description, url, locale = 'en' }) {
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
          url: 'https://spectraspace.app/logo_square.jpg',
          width: 512,
          height: 512,
          alt: 'SpectraSpace Disk Space Visualizer',
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://spectraspace.app/logo_square.jpg'],
    }
  };
}
