import { NextResponse } from 'next/server';

const locales = [
  'en', 'zh', 'ja', 'de', 'fr', 'ko', 'es', 'it', 'pt', 'ru', 'nl', 'sv', 'ar', 
  'da', 'fi', 'no', 'tr', 'pl', 'th', 'vi', 'id', 'ms', 'el', 'hu', 'cs', 'ro', 
  'uk', 'hr', 'sk', 'ca', 'he', 'hi', 'bg', 'et', 'lv', 'lt', 'sl', 'sr', 'is', 
  'ga', 'sq', 'mk', 'sw', 'cy', 'lb', 'af', 'tl', 'ta', 'te', 'eu', 'gl', 'mt', 
  'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ur'
];

function getLocale(request) {
  const acceptLanguage = request.headers.get('accept-language');
  if (!acceptLanguage) return 'en';

  // Basic header parser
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
  }

  return 'en';
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // Check if pathname has a supported locale prefix
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) return;

  // Redirect if there is no locale
  const locale = getLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname}`;
  
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: [
    // Skip all internal paths (_next), public assets, favicon etc.
    '/((?!api|_next/static|_next/image|favicon.svg|icons.svg|assets).*)',
  ],
};
