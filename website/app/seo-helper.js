import { translations } from '../src/i18n';

export function getSeoDescription(dict, pageDescKey, fallbackText) {
  return (pageDescKey ? dict[pageDescKey] : null) || (pageDescKey ? translations.en[pageDescKey] : null) || fallbackText;
}

export function getOpenGraphLocale(lang) {
  const overrides = {
    en: 'en_US',
    ja: 'ja_JP',
    zh: 'zh_CN',
    ko: 'ko_KR',
    da: 'da_DK',
    sv: 'sv_SE',
    no: 'nb_NO',
    el: 'el_GR',
    he: 'he_IL',
    hi: 'hi_IN',
    uk: 'uk_UA',
    cs: 'cs_CZ',
    ca: 'ca_ES',
    ga: 'ga_IE',
    et: 'et_EE',
    sq: 'sq_AL',
    sr: 'sr_RS',
    sl: 'sl_SI',
    sk: 'sk_SK',
    ms: 'ms_MY',
    id: 'id_ID',
    vi: 'vi_VN',
    af: 'af_ZA',
    ur: 'ur_PK',
    th: 'th_TH',
    lv: 'lv_LV',
    lt: 'lt_LT',
    hr: 'hr_HR',
    hu: 'hu_HU',
    bg: 'bg_BG',
    ro: 'ro_RO',
    mt: 'mt_MT',
    is: 'is_IS',
    fi: 'fi_FI',
    tr: 'tr_TR',
    ar: 'ar_SA',
    pt: 'pt_PT',
    gl: 'gl_ES',
    eu: 'eu_ES',
    te: 'te_IN',
    ta: 'ta_IN',
    ml: 'ml_IN',
    kn: 'kn_IN',
    mr: 'mr_IN',
    gu: 'gu_IN',
    pa: 'pa_IN',
    bn: 'bn_IN',
    or: 'or_IN',
    lb: 'lb_LU',
    cy: 'cy_GB',
    tl: 'tl_PH',
    sw: 'sw_KE',
  };
  return overrides[lang] || `${lang}_${lang.toUpperCase()}`;
}

export function getBaseMetadata({ title, description, url, locale = 'en', dict }) {
  const resolvedDict = dict || translations[locale] || translations.en;
  const allLocales = Object.keys(translations);
  const alternateLocale = allLocales.filter((l) => l !== locale).map(getOpenGraphLocale);
  const ogLocale = getOpenGraphLocale(locale);

  return {
    applicationName: 'SpectraSpace',
    openGraph: {
      title,
      description,
      url,
      siteName: 'SpectraSpace',
      locale: ogLocale,
      alternateLocale,
      type: 'website',
      images: [
        {
          url: 'https://spectraspace.app/screenshots/homepage.png',
          width: 1200,
          height: 800,
          alt: resolvedDict.og_image_alt || 'SpectraSpace - Blazing Fast Disk Space Visualizer for macOS',
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://spectraspace.app/screenshots/homepage.png'],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: [
        { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
        { url: '/icon-96.png', sizes: '96x96', type: 'image/png' },
        { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { url: '/favicon.ico', rel: 'shortcut icon' },
      ],
      apple: '/apple-touch-icon.png',
    }
  };
}
