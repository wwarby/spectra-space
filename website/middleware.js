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
  const { pathname, searchParams } = request.nextUrl;
  const hasNoCacheParam = searchParams.has('nocache');
  const hasNoCacheCookie = request.cookies.get('nocache')?.value === '1';
  const hasNoCache = hasNoCacheParam || hasNoCacheCookie;

  let response;

  // 1. Redirect '/en' or '/en/xxx' to canonical root (no '/en') permanently for caching
  if (pathname === '/en') {
    request.nextUrl.pathname = '/';
    response = NextResponse.redirect(request.nextUrl, 308);
  } else if (pathname.startsWith('/en/')) {
    request.nextUrl.pathname = pathname.substring(3);
    response = NextResponse.redirect(request.nextUrl, 308);
  } else {
    // 2. Check if pathname has a non-English locale prefix
    const pathnameHasLocale = locales.some(
      (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
    );

    if (!pathnameHasLocale) {
      // 3. Negotiate root visits based on locale preference
      const locale = getLocale(request);
      if (locale !== 'en') {
        request.nextUrl.pathname = `/${locale}${pathname}`;
        response = NextResponse.redirect(request.nextUrl);
      }
    }
  }

  // If no redirect response was created, continue with the request
  if (!response) {
    response = NextResponse.next();
  }

  // Manage cookie propagation on HTML requests so that sub-resources automatically bypass cache
  const acceptHeader = request.headers.get('accept') || '';
  const isHtml = acceptHeader.includes('text/html');

  if (isHtml) {
    if (hasNoCacheParam) {
      response.cookies.set('nocache', '1', {
        path: '/',
        sameSite: 'lax',
        maxAge: 3600 // Cache-bypassing active for 1 hour of sub-resource loading
      });
    } else if (hasNoCacheCookie) {
      // Clear cookie on standard navigation
      response.cookies.set('nocache', '', {
        path: '/',
        maxAge: 0
      });
    }
  }

  // If ?nocache is present or nocache cookie is active, disable all levels of caching on the response
  if (hasNoCache) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    response.headers.set('CDN-Cache-Control', 'no-store');
    response.headers.set('Vercel-CDN-Cache-Control', 'no-store');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
  }

  return response;
}

export const config = {
  matcher: [
    // Skip heavy static chunk directories and API routes, but match all public pages and root static assets
    '/((?!api|_next/static|_next/image).*)',
  ],
};

