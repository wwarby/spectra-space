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

  const dict = translations[lang] || translations.en;
  const description = getSeoDescription(dict, 'hero_subtitle');
  const allLanguages = ['en', ...locales];

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://spectraspace.app/#website",
        "url": "https://spectraspace.app/",
        "name": "SpectraSpace",
        "alternateName": ["Spectra Space"],
        "publisher": {
          "@id": "https://spectraspace.app/#organization"
        },
        "inLanguage": lang
      },
      {
        "@type": "Organization",
        "@id": "https://spectraspace.app/#organization",
        "name": "SpectraSpace",
        "url": "https://spectraspace.app/",
        "logo": {
          "@type": "ImageObject",
          "url": "https://spectraspace.app/icon-512.png",
          "width": 512,
          "height": 512,
          "caption": "SpectraSpace Logo"
        },
        "contactPoint": {
          "@type": "ContactPoint",
          "contactType": "customer support",
          "email": "support@spectraspace.app",
          "url": `https://spectraspace.app/${lang}/support`
        },
        "sameAs": [
          "https://apps.apple.com/app/id6779937344"
        ]
      },
      {
        "@type": "WebPage",
        "@id": `https://spectraspace.app/${lang}#webpage`,
        "url": `https://spectraspace.app/${lang}`,
        "name": `SpectraSpace | ${dict.hero_title.split('.')[0]}`,
        "description": description,
        "inLanguage": lang,
        "isPartOf": {
          "@id": "https://spectraspace.app/#website"
        },
        "about": {
          "@id": "https://spectraspace.app/#software"
        }
      },
      {
        "@type": "SoftwareApplication",
        "@id": "https://spectraspace.app/#software",
        "name": "SpectraSpace",
        "operatingSystem": "macOS 12.0 or later",
        "applicationCategory": "UtilitiesApplication",
        "downloadUrl": "https://apps.apple.com/app/id6779937344",
        "softwareVersion": "0.1.7",
        "description": description,
        "inLanguage": allLanguages,
        "applicationSuite": "SpectraSpace",
        "screenshot": [
          "https://spectraspace.app/gs_feature_01.webp",
          "https://spectraspace.app/gs_feature_02.webp",
          "https://spectraspace.app/gs_feature_03.webp",
          "https://spectraspace.app/screenshot_01.webp",
          "https://spectraspace.app/screenshot_02.webp"
        ],
        "featureList": [
          `${dict.feat_1_title}: ${dict.feat_1_desc}`,
          `${dict.feat_2_title}: ${dict.feat_2_desc}`,
          `${dict.feat_3_title}: ${dict.feat_3_desc}`,
          `${dict.feat_4_title}: ${dict.feat_4_desc}`
        ],
        "offers": {
          "@type": "AggregateOffer",
          "priceCurrency": "USD",
          "lowPrice": "0.00",
          "highPrice": "4.99",
          "offerCount": "2",
          "offers": [
            {
              "@type": "Offer",
              "price": "0.00",
              "priceCurrency": "USD",
              "name": dict.table_price_free || "Free Edition",
              "category": "Free",
              "description": dict.license_sec_2_body ? dict.license_sec_2_body.split('.')[0] : "Scan Home Directory under Sandbox model",
              "url": "https://apps.apple.com/app/id6779937344"
            },
            {
              "@type": "Offer",
              "price": "4.99",
              "priceCurrency": "USD",
              "name": dict.table_header_pro || "Pro Subscription",
              "category": "Paid",
              "description": dict.license_sec_2_body ? dict.license_sec_2_body.split('.')[1]?.trim() || "Unlock custom folders and entire disks scanning" : "Unlock custom folders and entire disks scanning",
              "url": "https://apps.apple.com/app/id6779937344",
              "priceSpecification": {
                "@type": "UnitPriceSpecification",
                "price": "4.99",
                "priceCurrency": "USD",
                "referenceQuantity": {
                  "@type": "QuantitativeValue",
                  "value": "1",
                  "unitCode": "ANN"
                }
              }
            }
          ]
        },
        "publisher": {
          "@id": "https://spectraspace.app/#organization"
        }
      }
    ]
  };

  return (
    <html lang={lang} className={plusJakartaSans.variable}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schemaGraph)
          }}
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}

