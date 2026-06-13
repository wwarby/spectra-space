import { translations } from '../src/i18n';

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://spectraspace.app';
  const locales = Object.keys(translations);
  const tabs = ['', 'get-started', 'support', 'privacy', 'terms'];

  const sitemapEntries = [];

  // 1. Root-level English routes
  for (const tab of tabs) {
    const route = tab ? `/${tab}` : '';
    sitemapEntries.push({
      url: `${baseUrl}${route}`,
      lastModified: new Date().toISOString(),
      changeFrequency: 'weekly',
      priority: tab === '' ? 1.0 : 0.8,
    });
  }

  // 2. Locale-prefixed routes for all 60 languages
  for (const locale of locales) {
    // English is the default at the root URL (/) so we skip the /en prefix to avoid duplicate indexing
    if (locale === 'en') continue;

    for (const tab of tabs) {
      const route = tab ? `/${tab}` : '';
      sitemapEntries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date().toISOString(),
        changeFrequency: 'weekly',
        priority: tab === '' ? 0.9 : 0.7,
      });
    }
  }

  return sitemapEntries;
}
