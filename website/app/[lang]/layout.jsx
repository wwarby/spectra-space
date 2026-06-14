import { translations } from '../../src/i18n';
import '../../src/App.css';
import { getSeoDescription, getBaseMetadata } from '../seo-helper';
import { Plus_Jakarta_Sans } from 'next/font/google';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});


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
    'hero_subtitle'
  );

  const title = `SpectraSpace | ${dict.hero_title.split('.')[0]}`;
  const canonicalUrl = `https://spectraspace.app/${lang}`;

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
      locale: lang,
      dict
    })
  };
}

export default async function LocaleLayout({ children, params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;

  return (
    <html lang={lang} className={plusJakartaSans.variable}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "SpectraSpace",
              "alternateName": ["Spectra Space"],
              "url": "https://spectraspace.app/"
            })
          }}
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}

