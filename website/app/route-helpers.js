import { translations } from '../src/i18n';
import { getSeoDescription, getBaseMetadata } from './seo-helper';
import { locales } from './locales';
import rootPkg from '../../package.json';

export { locales };

export function makeGenerateMetadata({ path, titleKey, descKey, fallbackTitle }) {
  return async function generateMetadata({ params } = {}) {
    const resolvedParams = await params;
    const lang = resolvedParams?.lang || 'en';
    const dict = translations[lang] || translations.en;
    
    const canonicalPath = path ? `/${path}` : '';
    const canonicalUrl = lang === 'en' 
      ? `https://spectraspace.app${canonicalPath}`
      : `https://spectraspace.app/${lang}${canonicalPath}`;
      
    const titleVal = dict[titleKey] || fallbackTitle || '';
    const title = `${titleVal} | SpectraSpace`;
    
    const description = getSeoDescription(dict, descKey);
    
    // Construct alternate links for all locales
    const languages = {
      'en': `https://spectraspace.app${canonicalPath}`,
      'x-default': `https://spectraspace.app${canonicalPath}`
    };
    locales.forEach((loc) => {
      languages[loc] = `https://spectraspace.app/${loc}${canonicalPath}`;
    });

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
  };
}

export function getPageProps(params) {
  const lang = params?.lang || 'en';
  const dict = { ...translations.en, ...(translations[lang] || {}) };
  return { lang, dict };
}

export function makeLayoutMetadata() {
  return async function generateMetadata({ params } = {}) {
    const resolvedParams = await params;
    const lang = resolvedParams?.lang || 'en';
    const dict = translations[lang] || translations.en;
    
    // Construct alternate links for all locales pointing to the root
    const languages = {
      'en': 'https://spectraspace.app',
      'x-default': 'https://spectraspace.app'
    };
    locales.forEach((loc) => {
      languages[loc] = `https://spectraspace.app/${loc}`;
    });

    const title = `${dict.hero_title.split('.')[0]} | SpectraSpace`;
    const canonicalUrl = lang === 'en' ? 'https://spectraspace.app' : `https://spectraspace.app/${lang}`;
    const description = getSeoDescription(dict, 'hero_subtitle');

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
  };
}

export function getSchemaGraph({ lang, dict }) {
  const siteUrl = lang === 'en' ? 'https://spectraspace.app' : `https://spectraspace.app/${lang}`;
  const siteId = `${siteUrl}#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        "url": siteUrl,
        "name": "SpectraSpace",
        "alternateName": ["Spectra Space", "spectraspace.app"],
        "publisher": {
          "@id": "https://spectraspace.app/#organization"
        },
        "inLanguage": lang
      },
      {
        "@type": "Organization",
        "@id": "https://spectraspace.app/#organization",
        "name": "SpectraSpace",
        "url": "https://spectraspace.app",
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
          "url": lang === 'en' ? "https://spectraspace.app/support" : `https://spectraspace.app/${lang}/support`
        },
        "sameAs": [
          "https://apps.apple.com/app/id6779937344"
        ]
      }
    ]
  };
}

export function getSoftwareApplicationSchema({ lang, dict }) {
  const description = getSeoDescription(dict, 'hero_subtitle');
  const allLanguages = ['en', ...locales];
  
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": "https://spectraspace.app/#software",
    "name": "SpectraSpace",
    "operatingSystem": "macOS 12.0 or later",
    "applicationCategory": "UtilitiesApplication",
    "downloadUrl": "https://apps.apple.com/app/id6779937344",
    "softwareVersion": rootPkg.version,
    "description": description,
    "inLanguage": allLanguages,
    "applicationSuite": "SpectraSpace",
    "screenshot": [
      {
        "@type": "ImageObject",
        "url": "https://spectraspace.app/screenshots/homepage.png",
        "width": 1200,
        "height": 800,
        "caption": dict.slide_welcome_alt || "SpectraSpace welcome screen showing home directory scan and dashboard summary"
      },
      {
        "@type": "ImageObject",
        "url": "https://spectraspace.app/screenshots/scan_results_column.png",
        "width": 1200,
        "height": 800,
        "caption": dict.slide_columns_alt || "SpectraSpace macOS app column layout displaying files and directories sorted by size"
      },
      {
        "@type": "ImageObject",
        "url": "https://spectraspace.app/screenshots/scan_results_list.png",
        "width": 1200,
        "height": 800,
        "caption": dict.slide_list_alt || "SpectraSpace macOS app tree list view showing nested folders and file sizes"
      },
      {
        "@type": "ImageObject",
        "url": "https://spectraspace.app/screenshots/scan_results_treemap.png",
        "width": 1200,
        "height": 800,
        "caption": dict.slide_treemap_alt || "SpectraSpace macOS app hierarchical treemap showing disk storage as nested rectangles"
      },
      {
        "@type": "ImageObject",
        "url": "https://spectraspace.app/screenshots/scan_results_sunburst.png",
        "width": 1200,
        "height": 800,
        "caption": dict.slide_sunburst_alt || "SpectraSpace macOS app concentric sunburst chart representing disk sectors and sizes"
      },
      {
        "@type": "ImageObject",
        "url": "https://spectraspace.app/screenshots/duplicate_finder.png",
        "width": 1200,
        "height": 800,
        "caption": dict.slide_duplicates_alt || "SpectraSpace macOS app duplicate finder interface showing duplicate groups"
      }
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
  };
}

export function getBreadcrumbSchema({ lang, path, pageName }) {
  const base = "https://spectraspace.app";
  const homeUrl = lang === 'en' ? `${base}` : `${base}/${lang}`;
  const targetUrl = lang === 'en' ? `${base}/${path}` : `${base}/${lang}/${path}`;

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${targetUrl}#breadcrumb`,
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": homeUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": pageName,
        "item": targetUrl
      }
    ]
  };
}

export function getFAQSchema({ dict, lang }) {
  const faqUrl = lang === 'en' ? "https://spectraspace.app/faq" : `https://spectraspace.app/${lang}/faq`;
  const questions = [];
  
  for (let i = 1; i <= 10; i++) {
    const q = dict[`faq_q_${i}`];
    const a = dict[`faq_a_${i}`];
    if (q && a) {
      questions.push({
        "@type": "Question",
        "name": q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": a
        }
      });
    }
  }

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${faqUrl}#faq`,
    "mainEntity": questions
  };
}
