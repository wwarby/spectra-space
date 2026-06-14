"use client";

import Header from './components/organisms/Header/Header';
import Footer from './components/organisms/Footer/Footer';
import HomePage from './components/pages/HomePage/HomePage';
import GetStartedPage from './components/pages/GetStartedPage/GetStartedPage';
import FAQPage from './components/pages/FAQPage/FAQPage';
import SupportPage from './components/pages/SupportPage/SupportPage';
import PrivacyPage from './components/pages/PrivacyPage/PrivacyPage';
import TermsPage from './components/pages/TermsPage/TermsPage';
import LicensePage from './components/pages/LicensePage/LicensePage';

import '../src/App.css';

export default function ClientPage({ lang = 'en', tab = 'home', dict }) {
  const t = (key) => {
    return dict?.[key] || key;
  };

  // Generate page-specific JSON-LD schema dynamically
  const langPrefix = lang === 'en' ? '' : `/${lang}`;
  const pageUrl = `https://spectraspace.app${langPrefix}${tab === 'home' ? '' : `/${tab}`}`;
  
  let pageName = 'SpectraSpace';
  let pageDescKey = 'hero_subtitle';
  if (tab === 'get-started') {
    pageName = t('nav_get_started') || 'Get Started';
    pageDescKey = 'get_started_seo_desc';
  } else if (tab === 'support') {
    pageName = t('nav_support') || 'Support';
    pageDescKey = 'support_seo_desc';
  } else if (tab === 'privacy') {
    pageName = t('nav_privacy') || 'Privacy Policy';
    pageDescKey = 'privacy_seo_desc';
  } else if (tab === 'terms') {
    pageName = t('nav_terms') || 'Terms of Use';
    pageDescKey = 'terms_seo_desc';
  } else if (tab === 'license') {
    pageName = t('nav_license') || 'License Agreement';
    pageDescKey = 'license_seo_desc';
  } else if (tab === 'faq') {
    pageName = t('nav_faq') || 'FAQ';
    pageDescKey = 'faq_subtitle';
  }

  let pageDescription = dict?.[pageDescKey] || '';
  if (pageDescription.length < 110 && dict?.hero_subtitle) {
    pageDescription = `${pageDescription} ${dict.hero_subtitle}`.trim();
  }
  if (pageDescription.length > 160) {
    pageDescription = pageDescription.substring(0, 157) + '...';
  }

  const breadcrumbItems = [
    {
      "@type": "ListItem",
      "position": 1,
      "name": t('nav_home') || "Home",
      "item": `https://spectraspace.app${langPrefix}/`
    }
  ];

  if (tab !== 'home') {
    breadcrumbItems.push({
      "@type": "ListItem",
      "position": 2,
      "name": pageName,
      "item": pageUrl
    });
  }

  const pageGraph = [
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      "url": pageUrl,
      "name": tab === 'home' ? `SpectraSpace | ${t('hero_title')?.split('.')[0]}` : `${pageName} | SpectraSpace`,
      "description": pageDescription,
      "inLanguage": lang,
      "isPartOf": {
        "@id": "https://spectraspace.app/#website"
      },
      "about": {
        "@id": "https://spectraspace.app/#software"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      "itemListElement": breadcrumbItems
    }
  ];

  if (tab === 'faq') {
    pageGraph.push({
      "@type": "FAQPage",
      "@id": `${pageUrl}#faqpage`,
      "url": pageUrl,
      "name": t('faq_title') || "Frequently Asked Questions",
      "description": t('faq_subtitle') || "Have a question about SpectraSpace? Find answers here.",
      "isPartOf": {
        "@id": "https://spectraspace.app/#website"
      },
      "inLanguage": lang,
      "mainEntity": [
        {
          "@type": "Question",
          "name": t('faq_q1_title'),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": t('faq_q1_body')
          }
        },
        {
          "@type": "Question",
          "name": t('faq_q2_title'),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": t('faq_q2_body')
          }
        },
        {
          "@type": "Question",
          "name": t('faq_q3_title'),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": t('faq_q3_body')
          }
        },
        {
          "@type": "Question",
          "name": t('faq_q4_title'),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": t('faq_q4_body')
          }
        },
        {
          "@type": "Question",
          "name": t('faq_q5_title'),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": t('faq_q5_body')
          }
        },
        {
          "@type": "Question",
          "name": t('faq_q6_title'),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": t('faq_q6_body')
          }
        },
        {
          "@type": "Question",
          "name": t('faq_q7_title'),
          "acceptedAnswer": {
            "@type": "Answer",
            "text": t('faq_q7_body')
          }
        }
      ]
    });
  }

  const pageSchemaJson = {
    "@context": "https://schema.org",
    "@graph": pageGraph
  };

  return (
    <div className="app-container">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(pageSchemaJson)
        }}
      />
      <div className="glow glow-1"></div>
      <div className="glow glow-2"></div>
      <div className="glow glow-3"></div>

      <Header lang={lang} tab={tab} t={t} />

      <main className="main-content">
        {tab === 'home' && <HomePage lang={lang} t={t} />}
        {tab === 'get-started' && <GetStartedPage t={t} />}
        {tab === 'faq' && <FAQPage t={t} />}
        {tab === 'support' && <SupportPage t={t} />}
        {tab === 'privacy' && <PrivacyPage t={t} />}
        {tab === 'terms' && <TermsPage t={t} />}
        {tab === 'license' && <LicensePage t={t} />}
      </main>

      <Footer lang={lang} t={t} />
    </div>
  );
}
