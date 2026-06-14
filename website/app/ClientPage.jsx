"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  HardDrive, 
  FolderOpen, 
  Trash2, 
  ShieldCheck, 
  Lock, 
  Send, 
  Languages, 
  CheckCircle, 
  AlertCircle,
  FileText,
  Menu,
  X,
  ShieldAlert
} from 'lucide-react';
import '../src/App.css';


const languageNames = {
  en: "English", zh: "简体中文", ja: "日本語", de: "Deutsch", fr: "Français",
  ko: "한국어", es: "Español", it: "Italiano", pt: "Português", ru: "Русский",
  nl: "Nederlands", sv: "Svenska", ar: "العربية", da: "Dansk", fi: "Suomi",
  no: "Norsk", tr: "Türkçe", pl: "Polski", th: "ไทย", vi: "Tiếng Việt",
  id: "Bahasa Indonesia", ms: "Bahasa Melayu", el: "Ελληνικά", hu: "Magyar",
  cs: "Čeština", ro: "Română", uk: "Українська", hr: "Hrvatski", sk: "Slovenčina",
  ca: "Català", he: "עברית", hi: "हिन्दी", bg: "Български", et: "Eesti",
  lv: "Latviešu", lt: "Lietuvių", sl: "Slovenščina", sr: "Српски", is: "Íslenska",
  ga: "Gaeilge", sq: "Shqip", mk: "Македонски", sw: "Kiswahili", cy: "Cymraeg",
  lb: "Lëtzebuergesch", af: "Afrikaans", tl: "Tagalog", ta: "தமிழ்", te: "తెలుగు",
  eu: "Euskara", gl: "Galego", mt: "Malti", bn: "বাংলা", gu: "ગુજરાતી",
  kn: "ಕನ್ನಡ", ml: "മലയാളം", mr: "மराठी", or: "ଓଡ଼ିଆ", pa: "ਪੰਜਾਬੀ", ur: "اردو"
};

const locales = [
  'en', 'zh', 'ja', 'de', 'fr', 'ko', 'es', 'it', 'pt', 'ru', 'nl', 'sv', 'ar', 
  'da', 'fi', 'no', 'tr', 'pl', 'th', 'vi', 'id', 'ms', 'el', 'hu', 'cs', 'ro', 
  'uk', 'hr', 'sk', 'ca', 'he', 'hi', 'bg', 'et', 'lv', 'lt', 'sl', 'sr', 'is', 
  'ga', 'sq', 'mk', 'sw', 'cy', 'lb', 'af', 'tl', 'ta', 'te', 'eu', 'gl', 'mt', 
  'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ur'
];

export default function ClientPage({ lang = 'en', tab = 'home', dict }) {
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const t = (key) => {
    return dict?.[key] || key;
  };

  const handleLanguageChange = (newLang) => {
    let subpath = '';
    if (tab !== 'home') {
      subpath = `/${tab}`;
    }
    
    const newUrl = newLang === 'en' ? (subpath || '/') : `/${newLang}${subpath}`;
    router.push(newUrl);
  };

  const getLocalizedLink = (targetTab) => {
    let path = targetTab === 'home' ? '' : `/${targetTab}`;
    return lang === 'en' ? (path || '/') : `/${lang}${path}`;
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

      <header className="site-header">
        <div className="nav-container">
          <Link href={getLocalizedLink('home')} className="logo-section">
            <div className="app-logo">
              <div className="ring ring-outer"></div>
              <div className="ring ring-inner"></div>
            </div>
            <span className="logo-text">SpectraSpace</span>
          </Link>

          <nav className="desktop-nav">
            <Link href={getLocalizedLink('home')} className={`nav-link ${tab === 'home' ? 'active' : ''}`}>{t('nav_home')}</Link>
            <Link href={getLocalizedLink('get-started')} className={`nav-link ${tab === 'get-started' ? 'active' : ''}`}>{t('nav_get_started')}</Link>
            <Link href={getLocalizedLink('faq')} className={`nav-link ${tab === 'faq' ? 'active' : ''}`}>{t('nav_faq')}</Link>
            <Link href={getLocalizedLink('support')} className={`nav-link ${tab === 'support' ? 'active' : ''}`}>{t('nav_support')}</Link>
          </nav>

          <div className="header-actions">
            <div className="lang-switcher">
              <Languages size={16} />
              <select 
                value={lang} 
                onChange={(e) => handleLanguageChange(e.target.value)}
                aria-label="Select Language"
              >
                {locales.map((l) => (
                  <option key={l} value={l}>
                    {languageNames[l] || l.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <button 
              className="mobile-menu-toggle" 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="mobile-nav-drawer">
            <Link href={getLocalizedLink('home')} className={`mobile-nav-link ${tab === 'home' ? 'active' : ''}`} onClick={() => setIsMobileMenuOpen(false)}>{t('nav_home')}</Link>
            <Link href={getLocalizedLink('get-started')} className={`mobile-nav-link ${tab === 'get-started' ? 'active' : ''}`} onClick={() => setIsMobileMenuOpen(false)}>{t('nav_get_started')}</Link>
            <Link href={getLocalizedLink('faq')} className={`mobile-nav-link ${tab === 'faq' ? 'active' : ''}`} onClick={() => setIsMobileMenuOpen(false)}>{t('nav_faq')}</Link>
            <Link href={getLocalizedLink('support')} className={`mobile-nav-link ${tab === 'support' ? 'active' : ''}`} onClick={() => setIsMobileMenuOpen(false)}>{t('nav_support')}</Link>
          </div>
        )}
      </header>

      <main className="main-content">
        {tab === 'home' && (
          <>
            <section className="hero-section">
              <div className="hero-content">
                <div className="tagline-badge">{t('tagline_badge')}</div>
                <h1 className="hero-title">{t('hero_title')}</h1>
                <p className="hero-subtitle">{t('hero_subtitle')}</p>
                <div className="hero-actions">
                  <a href="https://apps.apple.com/app/id6779937344" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    <HardDrive size={18} />
                    {t('btn_download')}
                  </a>
                  <Link href={getLocalizedLink('get-started')} className="btn btn-secondary">
                    {t('btn_get_started')}
                  </Link>
                </div>
              </div>

              <div className="hero-visual">
                <div className="visual-dashboard">
                  <div className="dashboard-header">
                    <span className="dot dot-r"></span>
                    <span className="dot dot-y"></span>
                    <span className="dot dot-g"></span>
                    <div className="dashboard-title">SpectraSpace - /Users/demo-user</div>
                  </div>
                  <div className="dashboard-body">
                    <div className="disk-rings">
                      <div className="outer-ring">
                        <div className="slice slice-1"></div>
                        <div className="slice slice-2"></div>
                        <div className="slice slice-3"></div>
                        <div className="inner-ring">
                          <div className="center-hole">
                            <span className="hole-title">512 GB</span>
                            <span className="hole-desc">{t('dash_ssd_total')}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bar-visualizer">
                      <div className="bar-row">
                        <span className="bar-label">{t('dash_media')}</span>
                        <div className="bar-container"><div className="bar-fill fill-media" style={{ width: '68%' }}></div></div>
                        <span className="bar-val">115.6 GB</span>
                      </div>
                      <div className="bar-row">
                        <span className="bar-label">{t('dash_archives')}</span>
                        <div className="bar-container"><div className="bar-fill fill-archives" style={{ width: '45%' }}></div></div>
                        <span className="bar-val">76.2 GB</span>
                      </div>
                      <div className="bar-row">
                        <span className="bar-label">{t('dash_code')}</span>
                        <div className="bar-container"><div className="bar-fill fill-code" style={{ width: '30%' }}></div></div>
                        <span className="bar-val">51.2 GB</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="features-section">
              <div className="section-header">
                <h2>{t('features_title')}</h2>
                <p>{t('features_subtitle')}</p>
              </div>
              <div className="features-grid">
                <div className="feature-card">
                  <FolderOpen className="feat-icon icon-purple" size={32} />
                  <h3>{t('feat_1_title')}</h3>
                  <p>{t('feat_1_desc')}</p>
                </div>
                <div className="feature-card">
                  <Trash2 className="feat-icon icon-red" size={32} />
                  <h3>{t('feat_2_title')}</h3>
                  <p>{t('feat_2_desc')}</p>
                </div>
                <div className="feature-card">
                  <ShieldCheck className="feat-icon icon-green" size={32} />
                  <h3>{t('feat_3_title')}</h3>
                  <p>{t('feat_3_desc')}</p>
                </div>
                <div className="feature-card">
                  <Lock className="feat-icon icon-blue" size={32} />
                  <h3>{t('feat_4_title')}</h3>
                  <p>{t('feat_4_desc')}</p>
                </div>
              </div>
            </section>
          </>
        )}

        {tab === 'support' && (
          <SupportForm t={t} />
        )}

        {tab === 'privacy' && (
          <section className="legal-section">
            <div className="legal-header">
              <ShieldCheck className="legal-icon icon-purple" size={48} />
              <h1>{t('privacy_title')}</h1>
              <span className="last-updated">{t('privacy_last_updated')}</span>
            </div>
            <div className="legal-body glass-panel">
              <h3>{t('privacy_sec_1_title')}</h3>
              <p>{t('privacy_sec_1_body')}</p>

              <h3>{t('privacy_sec_2_title')}</h3>
              <p>{t('privacy_sec_2_body_1')}</p>
              <ul>
                <li>{t('privacy_sec_2_bullet_1')}</li>
                <li>{t('privacy_sec_2_bullet_2')}</li>
                <li>{t('privacy_sec_2_bullet_3')}</li>
              </ul>
              <p>{t('privacy_sec_2_body_2')}</p>

              <h3>{t('privacy_sec_3_title')}</h3>
              <p>{t('privacy_sec_3_body')}</p>
            </div>
          </section>
        )}

        {tab === 'get-started' && (
          <section className="legal-section">
            <div className="legal-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <img 
                src="/logo_square_240.webp" 
                alt="SpectraSpace Logo" 
                width={120} 
                height={120} 
                style={{ width: '120px', height: '120px', borderRadius: '24px', boxShadow: '0 8px 30px rgba(0,0,0,0.5)', border: '1px solid var(--border-light)' }} 
              />
              <h1>{t('get_started_title')}</h1>
              <span className="last-updated">{t('get_started_subtitle')}</span>
            </div>
            <div className="legal-body glass-panel">
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2.5rem' }}>
                <a href="https://apps.apple.com/app/id6779937344" target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 2rem', fontSize: '1rem' }}>
                  <HardDrive size={20} />
                  {t('btn_download')}
                </a>
              </div>

              <h3>{t('gs_step_1_title')}</h3>
              <p>
                {t('gs_step_1_body_prefix') || "SpectraSpace is distributed exclusively through Apple's Mac App Store to ensure absolute sandbox integrity."}{' '}
                <a href="https://apps.apple.com/app/id6779937344" target="_blank" rel="noopener noreferrer" className="inline-app-link">
                  {t('gs_step_1_link_text') || "Visit the Mac App Store download page"}
                </a>
                {t('gs_step_1_body_suffix') || ", click Get, and open the application directly from your Launchpad."}
              </p>

              {/* Step 2: Scan Home Directory */}
              <div className="gs-feature-row">
                <div className="gs-screenshot-frame">
                  <img 
                    src="/gs_feature_03.webp" 
                    alt="SpectraSpace Home Directory Scan View" 
                    width={856}
                    height={902}
                    fetchPriority="high"
                  />
                </div>

                <div className="gs-feature-text-card">
                  <span className="gs-feature-badge">Scan your Home Dir Free</span>
                  <h3>{t('gs_step_2_title')}</h3>
                  <ul className="gs-bullet-list">
                    <li className="gs-bullet-item">{t('gs_step_2_bullet_1')}</li>
                    <li className="gs-bullet-item">{t('gs_step_2_bullet_2')}</li>
                    <li className="gs-bullet-item">{t('gs_step_2_bullet_3')}</li>
                  </ul>
                </div>
              </div>

              {/* Step 3: Column Analysis */}
              <div className="gs-feature-row reverse">
                <div className="gs-feature-text-card">
                  <span className="gs-feature-badge">Visual Inspector</span>
                  <h3>{t('gs_col_analysis_title')}</h3>
                  <ul className="gs-bullet-list">
                    <li className="gs-bullet-item">{t('gs_col_analysis_bullet_1')}</li>
                    <li className="gs-bullet-item">{t('gs_col_analysis_bullet_2')}</li>
                    <li className="gs-bullet-item">{t('gs_col_analysis_bullet_3')}</li>
                  </ul>
                </div>

                <div className="gs-screenshot-frame">
                  <img 
                    src="/gs_feature_01.webp" 
                    alt="SpectraSpace Storage Breakdown View" 
                    width={856}
                    height={902}
                    loading="lazy"
                  />
                </div>
              </div>

              {/* Step 4: Choose Folders / Pro Features */}
              <div className="gs-feature-row">
                <div className="gs-screenshot-frame">
                  <img 
                    src="/gs_feature_02.webp" 
                    alt="SpectraSpace Welcome Scan Mode Selection" 
                    width={856}
                    height={902}
                    loading="lazy"
                  />
                </div>

                <div className="gs-feature-text-card">
                  <span className="gs-feature-badge">Pro Features</span>
                  <h3>{t('gs_step_3_title')}</h3>
                  <ul className="gs-bullet-list">
                    <li className="gs-bullet-item">{t('gs_step_3_bullet_1')}</li>
                    <li className="gs-bullet-item">{t('gs_step_3_bullet_2')}</li>
                    <li className="gs-bullet-item">{t('gs_step_3_bullet_3')}</li>
                  </ul>
                </div>
              </div>

              {/* Safety First Callout */}
              <div className="safety-callout-panel" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.75rem',
                background: 'rgba(10, 10, 18, 0.75)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '20px',
                padding: '1.5rem 2.25rem',
                marginTop: '3.5rem',
                marginBottom: '3.5rem',
                backdropFilter: 'blur(16px) saturate(180%)',
                WebkitBackdropFilter: 'blur(16px) saturate(180%)',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
                textAlign: 'left'
              }}>
                <div style={{
                  background: 'rgba(245, 158, 11, 0.12)',
                  borderRadius: '16px',
                  width: '68px',
                  height: '68px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)'
                }}>
                  <ShieldAlert size={32} color="#f59e0b" />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '700', color: '#fff', marginBottom: '0.35rem', letterSpacing: '-0.3px' }}>
                    {t('safety_first_title')}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.98rem', color: 'rgba(255, 255, 255, 0.7)', lineHeight: '1.55' }}>
                    {t('safety_first_desc')}
                  </p>
                </div>
              </div>

              <div style={{ marginTop: '2.5rem', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', overflow: 'hidden' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <th style={{ padding: '1rem', color: '#fff' }}>{t('table_header_feature')}</th>
                      <th style={{ padding: '1rem', color: '#fff', textAlign: 'center' }}>{t('table_header_free')}</th>
                      <th style={{ padding: '1rem', color: '#fff', textAlign: 'center' }}>{t('table_header_pro')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_visual')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_sandbox')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_bulk')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_protection')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_quicklook')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_i18n')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_specific')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>—</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_whole')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>—</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{t('table_feat_support')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>—</td>
                      <td style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)' }}>✔</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '1rem' }}>{t('table_feat_pricing')}</td>
                      <td style={{ padding: '1rem', textAlign: 'center' }}>
                        <a href="https://apps.apple.com/app/id6779937344" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                          {t('table_price_free')}
                        </a>
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'center' }}>
                        <a href="https://apps.apple.com/app/id6779937344" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--purple)', fontWeight: 'bold' }}>
                          {t('pro_price_localized')}
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '3rem' }}>
                <a href="https://apps.apple.com/app/id6779937344" target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 2rem', fontSize: '1rem' }}>
                  <HardDrive size={20} />
                  {t('btn_get_app_store')}
                </a>
              </div>
            </div>
          </section>
        )}

        {tab === 'terms' && (
          <section className="legal-section">
            <div className="legal-header">
              <FileText className="legal-icon icon-blue" size={48} />
              <h1>{t('terms_title')}</h1>
              <span className="last-updated">{t('terms_last_updated')}</span>
            </div>
            <div className="legal-body glass-panel">
              <h3>{t('terms_sec_1_title')}</h3>
              <p>{t('terms_sec_1_body')}</p>

              <h3>{t('terms_sec_2_title')}</h3>
              <p>{t('terms_sec_2_body')}</p>

              <h3>{t('terms_sec_3_title')}</h3>
              <p>{t('terms_sec_3_body')}</p>

              <h3>{t('terms_sec_4_title')}</h3>
              <p>{t('terms_sec_4_body')}</p>
            </div>
          </section>
        )}

        {tab === 'license' && (
          <section className="legal-section">
            <div className="legal-header">
              <FileText className="legal-icon icon-purple" size={48} />
              <h1>{t('license_title')}</h1>
              <span className="last-updated">{t('license_last_updated')}</span>
            </div>
            <div className="legal-body glass-panel">
              <h3>{t('license_sec_1_title')}</h3>
              <p>{t('license_sec_1_body')}</p>

              <h3>{t('license_sec_2_title')}</h3>
              <p>{t('license_sec_2_body')}</p>

              <h3>{t('license_sec_3_title')}</h3>
              <p>{t('license_sec_3_body')}</p>

              <h3>{t('license_sec_4_title')}</h3>
              <p>{t('license_sec_4_body')}</p>
            </div>
          </section>
        )}

        {tab === 'faq' && (
          <section className="legal-section">
            <div className="legal-header">
              <FileText className="legal-icon icon-blue" size={48} />
              <h1>{t('faq_title')}</h1>
              <span className="last-updated">{t('faq_subtitle')}</span>
            </div>
            <div className="legal-body glass-panel">
              <h3>{t('faq_q1_title')}</h3>
              <p>{t('faq_q1_body')}</p>

              <h3>{t('faq_q2_title')}</h3>
              <p>{t('faq_q2_body')}</p>

              <h3>{t('faq_q3_title')}</h3>
              <p>{t('faq_q3_body')}</p>

              <h3>{t('faq_q4_title')}</h3>
              <p>{t('faq_q4_body')}</p>

              <h3>{t('faq_q5_title')}</h3>
              <p>{t('faq_q5_body')}</p>

              <h3>{t('faq_q6_title')}</h3>
              <p>{t('faq_q6_body')}</p>

              <h3>{t('faq_q7_title')}</h3>
              <p>{t('faq_q7_body')}</p>
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-container">
          <span>{t('footer_text')}</span>
          <div className="footer-links">
            <Link href={getLocalizedLink('privacy')}>{t('nav_privacy')}</Link>
            <Link href={getLocalizedLink('terms')}>{t('nav_terms')}</Link>
            <Link href={getLocalizedLink('license')}>{t('nav_license')}</Link>
            <Link href={getLocalizedLink('faq')}>{t('nav_faq')}</Link>
            <Link href={getLocalizedLink('support')}>{t('nav_support')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SupportForm({ t }) {
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formStatus, setFormStatus] = useState('idle'); // idle | loading | success | error
  const [createdIssue, setCreatedIssue] = useState(null);
  const [attachments, setAttachments] = useState([]); // Array of { name, data (base64) }
  const [isDragging, setIsDragging] = useState(false);

  // Telemetry gathered automatically
  const [telemetry, setTelemetry] = useState({
    os: 'Detecting...',
    userAgent: '',
    language: '',
    screenSize: '',
    arch: 'Detecting...'
  });

  useEffect(() => {
    const userAgent = navigator.userAgent;
    const language = navigator.language;
    const screenSize = `${window.screen.width}x${window.screen.height}`;
    
    let os = 'macOS (Likely)';
    if (userAgent.indexOf('Win') !== -1) os = 'Windows';
    if (userAgent.indexOf('Linux') !== -1) os = 'Linux';
    if (userAgent.indexOf('Android') !== -1) os = 'Android';
    if (userAgent.indexOf('iPhone') !== -1 || userAgent.indexOf('iPad') !== -1) os = 'iOS';

    let arch = 'Unknown';
    if (userAgent.indexOf('Intel') !== -1) arch = 'Intel x86_64';
    if (userAgent.indexOf('Apple') !== -1 || userAgent.indexOf('ARM') !== -1) arch = 'Apple Silicon (ARM64)';

    setTelemetry({
      os, userAgent, language, screenSize, arch
    });
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = (files) => {
    const allowedTypes = ['image/', 'video/', 'text/', 'application/json'];
    Array.from(files).forEach(file => {
      const isAllowed = allowedTypes.some(type => file.type.startsWith(type) || file.name.endsWith('.log'));
      if (!isAllowed) {
        alert(t('attachment_error_type_not_allowed') || "Only image, video, log, and text files are allowed.");
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachments(prev => [
          ...prev,
          { 
            name: file.name, 
            type: file.type || 'text/plain',
            data: event.target.result.split(',')[1] 
          }
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('loading');

    try {
      const response = await fetch('/api/submit-issue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formName,
          email: formEmail,
          subject: formSubject,
          message: formMessage,
          telemetry,
          attachments
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setFormStatus('success');
        setCreatedIssue(data);
        setFormName('');
        setFormEmail('');
        setFormSubject('');
        setFormMessage('');
        setAttachments([]);
      } else {
        setFormStatus('error');
      }
    } catch (err) {
      console.error(err);
      setFormStatus('error');
    }
  };

  return (
    <section className="support-section">
      <div className="support-header">
        <h1>{t('support_title')}</h1>
        <p>{t('support_subtitle')}</p>
      </div>

      <div className="support-grid">
        <div className="support-card glass-panel">
          {formStatus === 'success' ? (
            <div className="status-container success-msg">
              <CheckCircle className="status-icon" size={48} />
              <h2>{t('form_success_title')}</h2>
              <p>{t('form_success')}</p>
              <button className="btn btn-secondary btn-sm" onClick={() => setFormStatus('idle')} style={{ marginTop: '10px' }}>
                {t('form_success_btn')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="support-form">
              <div className="form-group">
                <label htmlFor="name">{t('form_name')}</label>
                <input 
                  type="text" 
                  id="name" 
                  value={formName} 
                  onChange={(e) => setFormName(e.target.value)} 
                  placeholder={t('placeholder_name')}
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">{t('form_email')} *</label>
                <input 
                  type="email" 
                  id="email" 
                  required 
                  value={formEmail} 
                  onChange={(e) => setFormEmail(e.target.value)} 
                  placeholder={t('placeholder_email')}
                />
              </div>
              <div className="form-group">
                <label htmlFor="subject">{t('form_subject')} *</label>
                <input 
                  type="text" 
                  id="subject" 
                  required 
                  value={formSubject} 
                  onChange={(e) => setFormSubject(e.target.value)} 
                  placeholder={t('placeholder_subject')}
                />
              </div>
              <div className="form-group">
                <label htmlFor="message">{t('form_message')} *</label>
                <textarea 
                  id="message" 
                  required 
                  rows={6}
                  value={formMessage} 
                  onChange={(e) => setFormMessage(e.target.value)} 
                  placeholder={t('placeholder_message')}
                />
              </div>

              <div className="form-group">
                <label>{t('form_attachments')}</label>
                <div 
                  className={`drag-drop-zone ${isDragging ? 'dragging' : ''}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('file-input').click()}
                >
                  <FolderOpen size={24} />
                  <span>{t('drag_drop_text')}</span>
                  <input 
                    type="file" 
                    id="file-input" 
                    multiple 
                    accept="image/*,video/*,text/*,.log,.json" 
                    style={{ display: 'none' }} 
                    onChange={handleFileChange}
                  />
                </div>
                
                {attachments.length > 0 && (
                  <div className="attachments-list">
                    {attachments.map((att, idx) => (
                      <div key={idx} className="attachment-item">
                        <span className="attachment-name">{att.name}</span>
                        <button 
                          type="button" 
                          className="remove-att-btn" 
                          onClick={() => removeAttachment(idx)}
                          aria-label="Remove attachment"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {formStatus === 'error' && (
                <div className="status-container error-msg">
                  <AlertCircle className="status-icon" size={20} />
                  <span>{t('form_error')}</span>
                </div>
              )}

              <button 
                type="submit" 
                className="btn btn-primary submit-btn" 
                disabled={formStatus === 'loading'}
              >
                <Send size={16} />
                {formStatus === 'loading' ? t('form_submitting') : t('form_submit')}
              </button>
            </form>
          )}
        </div>

        <div className="telemetry-info-card glass-panel">
          <div className="card-header">
            <ShieldCheck size={24} color="#10b981" />
            <h3>{t('telemetry_title')}</h3>
          </div>
          <p>{t('telemetry_desc')}</p>
          
          <div className="telemetry-grid">
            <div className="telemetry-row">
              <span className="telemetry-label">{t('tel_os')}</span>
              <span className="telemetry-value">{telemetry.os}</span>
            </div>
            <div className="telemetry-row">
              <span className="telemetry-label">{t('tel_arch')}</span>
              <span className="telemetry-value">{telemetry.arch}</span>
            </div>
            <div className="telemetry-row">
              <span className="telemetry-label">{t('tel_locale')}</span>
              <span className="telemetry-value">{telemetry.language}</span>
            </div>
            <div className="telemetry-row">
              <span className="telemetry-label">{t('tel_resolution')}</span>
              <span className="telemetry-value">{telemetry.screenSize}</span>
            </div>
          </div>

          <div className="security-guarantee">
            <Lock size={16} />
            <span><strong>{t('telemetry_guarantee_title')}</strong> {t('telemetry_guarantee_body')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
