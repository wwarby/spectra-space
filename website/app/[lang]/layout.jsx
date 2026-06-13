import { translations } from '../../src/i18n';
import '../../src/App.css';
import { getSeoDescription } from '../seo-helper';


const locales = [
  'zh', 'ja', 'de', 'fr', 'ko', 'es', 'it', 'pt', 'ru', 'nl', 'sv', 'ar', 
  'da', 'fi', 'no', 'tr', 'pl', 'th', 'vi', 'id', 'ms', 'el', 'hu', 'cs', 'ro', 
  'uk', 'hr', 'sk', 'ca', 'he', 'hi', 'bg', 'et', 'lv', 'lt', 'sl', 'sr', 'is', 
  'ga', 'sq', 'mk', 'sw', 'cy', 'lb', 'af', 'tl', 'ta', 'te', 'eu', 'gl', 'mt', 
  'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ur'
];

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  
  const dict = translations[lang] || translations.en;
  
  // Construct canonical search mapping (hreflang)
  const languages = {
    'en': 'https://spectraspace.app',
    'x-default': 'https://spectraspace.app'
  };
  locales.forEach((loc) => {
    languages[loc] = `https://spectraspace.app/${loc}`;
  });

  const description = getSeoDescription(
    dict,
    'seo_description',
    `Lightning-fast, beautiful disk space visualizer designed for macOS. Clean storage space and view interactive column folder maps safely.`
  );

  return {
    title: `SpectraSpace | ${dict.hero_title.split('.')[0]}`,
    description,
    keywords: "disk space, storage, visualizer, mac clean, speed up macOS, folder size",
    metadataBase: new URL('https://spectraspace.app'),
    alternates: {
      canonical: `https://spectraspace.app/${lang}`,
      languages
    },
    openGraph: {
      title: `SpectraSpace - Disk Space Visualizer`,
      description: dict.hero_subtitle,
      url: `https://spectraspace.app/${lang}`,
      siteName: 'SpectraSpace',
      locale: lang,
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
      title: `SpectraSpace - Disk Space Visualizer`,
      description: dict.hero_subtitle,
      images: ['https://spectraspace.app/logo_square.jpg'],
    }
  };
}

export default async function LocaleLayout({ children, params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;

  return (
    <html lang={lang}>
      <head>
        <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2250%22 cy=%2250%22 r=%2240%22 stroke=%22%23c084fc%22 stroke-width=%228%22 fill=%22none%22 stroke-dasharray=%22180 50%22/><circle cx=%2250%22 cy=%2250%22 r=%2225%22 stroke=%22%2338bdf8%22 stroke-width=%228%22 fill=%22none%22 stroke-dasharray=%22100 30%22/></svg>" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}

