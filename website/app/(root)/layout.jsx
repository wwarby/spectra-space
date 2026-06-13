import { translations } from '../../src/i18n';
import '../../src/App.css';
import { getSeoDescription, getBaseMetadata } from '../seo-helper';


const locales = [
  'zh', 'ja', 'de', 'fr', 'ko', 'es', 'it', 'pt', 'ru', 'nl', 'sv', 'ar', 
  'da', 'fi', 'no', 'tr', 'pl', 'th', 'vi', 'id', 'ms', 'el', 'hu', 'cs', 'ro', 
  'uk', 'hr', 'sk', 'ca', 'he', 'hi', 'bg', 'et', 'lv', 'lt', 'sl', 'sr', 'is', 
  'ga', 'sq', 'mk', 'sw', 'cy', 'lb', 'af', 'tl', 'ta', 'te', 'eu', 'gl', 'mt', 
  'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ur'
];

export async function generateMetadata() {
  const dict = translations.en;
  
  // Construct alternate links for all locales pointing to the root
  const languages = {
    'en': 'https://spectraspace.app',
    'x-default': 'https://spectraspace.app'
  };
  locales.forEach((loc) => {
    languages[loc] = `https://spectraspace.app/${loc}`;
  });

  const title = `SpectraSpace | Disk Space Visualizer for Mac`;
  const canonicalUrl = 'https://spectraspace.app';
  const description = getSeoDescription(
    dict,
    null,
    `Lightning-fast, beautiful disk space visualizer designed for macOS. Clean storage space and view interactive column folder maps safely.`
  );

  return {
    title,
    description,
    keywords: "disk space, storage, visualizer, mac clean, speed up macOS, folder size",
    metadataBase: new URL('https://spectraspace.app'),
    alternates: {
      canonical: canonicalUrl,
      languages
    },
    ...getBaseMetadata({
      title,
      description,
      url: canonicalUrl,
      locale: 'en'
    })
  };
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2250%22 cy=%2250%22 r=%2240%22 stroke=%22%23c084fc%22 stroke-width=%228%22 fill=%22none%22 stroke-dasharray=%22180 50%22/><circle cx=%2250%22 cy=%2250%22 r=%2225%22 stroke=%22%2338bdf8%22 stroke-width=%228%22 fill=%22none%22 stroke-dasharray=%22100 30%22/></svg>" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
