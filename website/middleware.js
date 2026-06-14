import { NextResponse } from 'next/server';

// Supported locales excluding the default 'en'
const locales = [
  'zh', 'ja', 'de', 'fr', 'ko', 'es', 'it', 'pt', 'ru', 'nl', 'sv', 'ar', 
  'da', 'fi', 'no', 'tr', 'pl', 'th', 'vi', 'id', 'ms', 'el', 'hu', 'cs', 'ro', 
  'uk', 'hr', 'sk', 'ca', 'he', 'hi', 'bg', 'et', 'lv', 'lt', 'sl', 'sr', 'is', 
  'ga', 'sq', 'mk', 'sw', 'cy', 'lb', 'af', 'tl', 'ta', 'te', 'eu', 'gl', 'mt', 
  'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ur'
];

function getLocale(request) {
  const acceptLanguage = request.headers.get('accept-language');
  if (!acceptLanguage) return 'en';

  const preferenceList = acceptLanguage
    .split(',')
    .map(lang => {
      const parts = lang.split(';q=');
      return {
        code: parts[0].trim().split('-')[0].toLowerCase(),
        weight: parts[1] ? parseFloat(parts[1]) : 1.0
      };
    })
    .sort((a, b) => b.weight - a.weight);

  for (const preference of preferenceList) {
    if (locales.includes(preference.code)) {
      return preference.code;
    }
    if (preference.code === 'en') {
      return 'en';
    }
  }

  return 'en';
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // 1. Redirect '/en' or '/en/xxx' to canonical root (no '/en') permanently for caching
  if (pathname === '/en') {
    request.nextUrl.pathname = '/';
    return NextResponse.redirect(request.nextUrl, 308);
  }
  if (pathname.startsWith('/en/')) {
    request.nextUrl.pathname = pathname.substring(3);
    return NextResponse.redirect(request.nextUrl, 308);
  }

  // 2. Check if pathname has a non-English locale prefix
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) return;

  // 3. Negotiate root visits based on locale preference
  const locale = getLocale(request);
  if (locale !== 'en') {
    request.nextUrl.pathname = `/${locale}${pathname}`;
    return NextResponse.redirect(request.nextUrl);
  }
}

export const config = {
  matcher: [
    // Skip all internal paths (_next), API routes, and static files in the root folder with extensions
    '/((?!api|_next/static|_next/image|[^/]+\\.[^/]+$).*)',
  ],
};

