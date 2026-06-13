"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
  X
} from 'lucide-react';
import { translations } from '../../src/i18n';
import '../../src/App.css';

const languageNames = {
  en: "English",
  zh: "简体中文",
  ja: "日本語",
  de: "Deutsch",
  fr: "Français",
  ko: "한국어",
  es: "Español",
  it: "Italiano",
  pt: "Português",
  ru: "Русский",
  nl: "Nederlands",
  sv: "Svenska",
  ar: "العربية",
  da: "Dansk",
  fi: "Suomi",
  no: "Norsk",
  tr: "Türkçe",
  pl: "Polski",
  th: "ไทย",
  vi: "Tiếng Việt",
  id: "Bahasa Indonesia",
  ms: "Bahasa Melayu",
  el: "Ελληνικά",
  hu: "Magyar",
  cs: "Čeština",
  ro: "Română",
  uk: "Українська",
  hr: "Hrvatski",
  sk: "Slovenčina",
  ca: "Català",
  he: "עברית",
  hi: "हिन्दी",
  bg: "Български",
  et: "Eesti",
  lv: "Latviešu",
  lt: "Lietuvių",
  sl: "Slovenščina",
  sr: "Српски",
  is: "Íslenska",
  ga: "Gaeilge",
  sq: "Shqip",
  mk: "Македонски",
  sw: "Kiswahili",
  cy: "Cymraeg",
  lb: "Lëtzebuergesch",
  af: "Afrikaans",
  tl: "Tagalog",
  ta: "தமிழ்",
  te: "తెలుగు",
  eu: "Euskara",
  gl: "Galego",
  mt: "Malti",
  bn: "বাংলা",
  gu: "ગુજરાતી",
  kn: "ಕನ್ನಡ",
  ml: "മലയാളം",
  mr: "मराठी",
  or: "ଓଡ଼ିଆ",
  pa: "ਪੰਜਾਬੀ",
  ur: "اردو"
};

export default function Page() {
  const router = useRouter();
  const params = useParams();
  const lang = params.lang || 'en';

  const [activeTab, setActiveTab] = useState('home'); // home | support | privacy | terms
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Support Form State
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formStatus, setFormStatus] = useState('idle'); // idle | loading | success | error
  const [createdIssue, setCreatedIssue] = useState(null);

  // Telemetry gathered automatically
  const [telemetry, setTelemetry] = useState({
    os: 'Detecting...',
    userAgent: '',
    language: '',
    screenSize: '',
    arch: 'Detecting...'
  });

  useEffect(() => {
    // Gather telemetry specs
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
      os,
      userAgent,
      language,
      screenSize,
      arch
    });
  }, []);

  const t = (key) => {
    return translations[lang][key] || translations.en[key] || key;
  };

  const handleLanguageChange = (newLang) => {
    window.location.href = `/${newLang}`;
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
          telemetry
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setFormStatus('success');
        setCreatedIssue(data);
        // Clear form
        setFormName('');
        setFormEmail('');
        setFormSubject('');
        setFormMessage('');
      } else {
        setFormStatus('error');
      }
    } catch (err) {
      console.error(err);
      setFormStatus('error');
    }
  };

  const navigateTo = (tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-container">
      {/* Background glow effects */}
      <div className="glow glow-1"></div>
      <div className="glow glow-2"></div>
      <div className="glow glow-3"></div>

      {/* Header / Nav */}
      <header className="site-header">
        <div className="nav-container">
          <div className="logo-section" onClick={() => navigateTo('home')}>
            <div className="app-logo">
              <div className="ring ring-outer"></div>
              <div className="ring ring-inner"></div>
            </div>
            <span className="logo-text">SpectraSpace</span>
          </div>

          <nav className="desktop-nav">
            <button className={`nav-link ${activeTab === 'home' ? 'active' : ''}`} onClick={() => navigateTo('home')}>{t('nav_home')}</button>
            <button className={`nav-link ${activeTab === 'support' ? 'active' : ''}`} onClick={() => navigateTo('support')}>{t('nav_support')}</button>
            <button className={`nav-link ${activeTab === 'privacy' ? 'active' : ''}`} onClick={() => navigateTo('privacy')}>{t('nav_privacy')}</button>
            <button className={`nav-link ${activeTab === 'terms' ? 'active' : ''}`} onClick={() => navigateTo('terms')}>{t('nav_terms')}</button>
          </nav>

          <div className="header-actions">
            {/* Language Switcher */}
            <div className="lang-switcher">
              <Languages size={16} />
              <select value={lang} onChange={(e) => handleLanguageChange(e.target.value)}>
                {Object.keys(translations).map((l) => (
                  <option key={l} value={l}>
                    {languageNames[l] || l.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <button className="mobile-menu-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="mobile-nav-drawer">
            <button className={`mobile-nav-link ${activeTab === 'home' ? 'active' : ''}`} onClick={() => navigateTo('home')}>{t('nav_home')}</button>
            <button className={`mobile-nav-link ${activeTab === 'support' ? 'active' : ''}`} onClick={() => navigateTo('support')}>{t('nav_support')}</button>
            <button className={`mobile-nav-link ${activeTab === 'privacy' ? 'active' : ''}`} onClick={() => navigateTo('privacy')}>{t('nav_privacy')}</button>
            <button className={`mobile-nav-link ${activeTab === 'terms' ? 'active' : ''}`} onClick={() => navigateTo('terms')}>{t('nav_terms')}</button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        {activeTab === 'home' && (
          <>
            {/* Hero Section */}
            <section className="hero-section">
              <div className="hero-content">
                <div className="tagline-badge">Now available for macOS 15+</div>
                <h1 className="hero-title">{t('hero_title')}</h1>
                <p className="hero-subtitle">{t('hero_subtitle')}</p>
                <div className="hero-actions">
                  <a href="https://github.com/wwarby/spectra-space/releases" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    <HardDrive size={18} />
                    {t('btn_download')}
                  </a>
                  <button className="btn btn-secondary" onClick={() => navigateTo('support')}>
                    {t('btn_get_started')}
                  </button>
                </div>
              </div>

              {/* Dynamic Interactive App Visualization Mock */}
              <div className="hero-visual">
                <div className="visual-dashboard">
                  <div className="dashboard-header">
                    <span className="dot dot-r"></span>
                    <span className="dot dot-y"></span>
                    <span className="dot dot-g"></span>
                    <div className="dashboard-title">SpectraSpace - /Users/demo-user</div>
                  </div>
                  <div className="dashboard-body">
                    {/* Visual Disk Map */}
                    <div className="disk-rings">
                      <div className="outer-ring">
                        <div className="slice slice-1"></div>
                        <div className="slice slice-2"></div>
                        <div className="slice slice-3"></div>
                        <div className="inner-ring">
                          <div className="center-hole">
                            <span className="hole-title">512 GB</span>
                            <span className="hole-desc">SSD Total</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Visual columns */}
                    <div className="bar-visualizer">
                      <div className="bar-row">
                        <span className="bar-label">Media</span>
                        <div className="bar-container"><div className="bar-fill fill-media" style={{ width: '68%' }}></div></div>
                        <span className="bar-val">115.6 GB</span>
                      </div>
                      <div className="bar-row">
                        <span className="bar-label">Archives</span>
                        <div className="bar-container"><div className="bar-fill fill-archives" style={{ width: '45%' }}></div></div>
                        <span className="bar-val">76.2 GB</span>
                      </div>
                      <div className="bar-row">
                        <span className="bar-label">Code</span>
                        <div className="bar-container"><div className="bar-fill fill-code" style={{ width: '30%' }}></div></div>
                        <span className="bar-val">51.2 GB</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Features Grid */}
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

        {activeTab === 'support' && (
          <section className="support-section">
            <div className="support-header">
              <h1>{t('support_title')}</h1>
              <p>{t('support_subtitle')}</p>
            </div>

            <div className="support-grid">
              {/* Support Form Card */}
              <div className="support-card glass-panel">
                {formStatus === 'success' ? (
                  <div className="status-container success-msg">
                    <CheckCircle className="status-icon" size={48} />
                    <h2>Submission Successful!</h2>
                    <p>{t('form_success').replace('{num}', createdIssue?.issueNumber || '')}</p>
                    {createdIssue?.issueUrl && (
                      <a href={createdIssue.issueUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                        View Issue on GitHub
                      </a>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => setFormStatus('idle')} style={{ marginTop: '10px' }}>
                      Submit Another Request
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
                        placeholder="John Doe"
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
                        placeholder="john@example.com"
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
                        placeholder="How can we help?"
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
                        placeholder="Tell us what went wrong or suggest a feature request..."
                      />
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

              {/* Telemetry Detail Info Card */}
              <div className="telemetry-info-card glass-panel">
                <div className="card-header">
                  <ShieldCheck size={24} color="#10b981" />
                  <h3>{t('telemetry_title')}</h3>
                </div>
                <p>{t('telemetry_desc')}</p>
                
                <div className="telemetry-grid">
                  <div className="telemetry-row">
                    <span className="telemetry-label">OS:</span>
                    <span className="telemetry-value">{telemetry.os}</span>
                  </div>
                  <div className="telemetry-row">
                    <span className="telemetry-label">Architecture:</span>
                    <span className="telemetry-value">{telemetry.arch}</span>
                  </div>
                  <div className="telemetry-row">
                    <span className="telemetry-label">Locale:</span>
                    <span className="telemetry-value">{telemetry.language}</span>
                  </div>
                  <div className="telemetry-row">
                    <span className="telemetry-label">Resolution:</span>
                    <span className="telemetry-value">{telemetry.screenSize}</span>
                  </div>
                </div>

                <div className="security-guarantee">
                  <Lock size={16} />
                  <span><strong>Zero PII Guarantee:</strong> No file paths, usernames, file contents, or personal account details are captured. Only basic system version parameters are sent to help resolve environment-specific crashes.</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'privacy' && (
          <section className="legal-section">
            <div className="legal-header">
              <ShieldCheck className="legal-icon icon-purple" size={48} />
              <h1>{t('privacy_title')}</h1>
              <span className="last-updated">{t('privacy_last_updated')}</span>
            </div>
            <div className="legal-body glass-panel">
              <h3>1. Telemetry and Sentry Usage</h3>
              <p>SpectraSpace uses Sentry, an open-source application monitoring platform, to capture error logs, performance metrics, and stability reports. We collect this data strictly to find bugs, fix crashes, and optimize scanning speed.</p>

              <h3>2. Verified Zero-PII Collection</h3>
              <p>We believe your directories and files are your personal domain. Our telemetry payload is strictly anonymized. We explicitly verify and guarantee that the following information <strong>is never collected, stored, or transmitted</strong>:</p>
              <ul>
                <li>Usernames, directories, file paths, or file contents.</li>
                <li>Email addresses, phone numbers, or account names.</li>
                <li>IP addresses (IP masking is enabled at the Sentry configuration layer).</li>
              </ul>
              <p>The only data transmitted includes anonymous system metadata (macOS version, CPU architecture, screen resolution) and overall operational counters (e.g. scan duration, number of files scanned, and count of deleted nodes).</p>

              <h3>3. Support Tickets</h3>
              <p>When you fill out our Support form, the details you enter (Name, Email, and message context) along with basic system metadata are proxy-submitted to our private GitHub repository issue queue. We only use this information to reply to your inquiry. We do not sell or share your contact details.</p>
            </div>
          </section>
        )}

        {activeTab === 'terms' && (
          <section className="legal-section">
            <div className="legal-header">
              <FileText className="legal-icon icon-blue" size={48} />
              <h1>{t('terms_title')}</h1>
              <span className="last-updated">{t('terms_last_updated')}</span>
            </div>
            <div className="legal-body glass-panel">
              <h3>1. Acceptance of Terms</h3>
              <p>By downloading or using SpectraSpace, you agree to comply with and be bound by these Terms of Use. If you do not agree, do not download or use the application.</p>

              <h3>2. License Grant</h3>
              <p>SpectraSpace grants you a personal, non-transferable, non-exclusive license to use the software on macOS devices that you own or control. The free version permits Home Directory scans. The Pro version permits specific folder and whole hard drive scans under a paid lifetime license or subscription model.</p>

              <h3>3. Disclaimer of Warranty</h3>
              <p>The software is provided "AS IS", without warranty of any kind. Reclaiming storage space moves files to the macOS Trash directory. While we design the application to protect user directories, SpectraSpace is not responsible for accidental data loss or deletions resulting from user action.</p>

              <h3>4. Governing Law</h3>
              <p>These terms shall be governed by and construed in accordance with the laws of the United Kingdom, without regard to conflicts of law principles.</p>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-container">
          <span>{t('footer_text')}</span>
          <div className="footer-links">
            <button onClick={() => navigateTo('privacy')}>{t('nav_privacy')}</button>
            <button onClick={() => navigateTo('terms')}>{t('nav_terms')}</button>
            <button onClick={() => navigateTo('support')}>{t('nav_support')}</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
