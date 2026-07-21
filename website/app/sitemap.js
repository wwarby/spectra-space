import { translations } from '../src/i18n';
import fs from 'fs';
import path from 'path';

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://spectraspace.app';
  const locales = Object.keys(translations);
  const buildDate = new Date().toISOString().split('T')[0];

  // Dynamically detect all subpages by scanning the app/(root) directory at build time
  let rootDir = path.join(process.cwd(), 'app/(root)');
  if (!fs.existsSync(rootDir)) {
    rootDir = path.join(process.cwd(), 'website/app/(root)');
  }
  // Pages marked noindex should not appear in the sitemap
  const excludeFromSitemap = ['thank-you', 'claim'];
  const subpages = fs.readdirSync(rootDir).filter(file => {
    const fullPath = path.join(rootDir, file);
    return !excludeFromSitemap.includes(file) && fs.statSync(fullPath).isDirectory() && fs.existsSync(path.join(fullPath, 'page.jsx'));
  });

  const routes = ['', ...subpages];
  const sitemapEntries = [];
  const screenshots = [
    `${baseUrl}/screenshots/homepage.png`,
    `${baseUrl}/screenshots/scan_results_column.png`,
    `${baseUrl}/screenshots/scan_results_list.png`,
    `${baseUrl}/screenshots/scan_results_treemap.png`,
    `${baseUrl}/screenshots/scan_results_sunburst.png`,
    `${baseUrl}/screenshots/duplicate_finder.png`
  ];

  // 1. Root-level English routes
  for (const route of routes) {
    const routePath = route ? `/${route}` : '';
    const entry = {
      url: `${baseUrl}${routePath}`,
      lastModified: buildDate,
      changeFrequency: 'weekly',
      priority: route === '' ? 1.0 : 0.8,
    };
    if (route === '' || route === 'features') {
      entry.images = screenshots;
    }
    sitemapEntries.push(entry);
  }

  // 2. Locale-prefixed routes for all 60 languages
  for (const locale of locales) {
    // English is the default at the root URL (/) so we skip the /en prefix to avoid duplicate indexing
    if (locale === 'en') continue;

    for (const route of routes) {
      const routePath = route ? `/${route}` : '';
      const entry = {
        url: `${baseUrl}/${locale}${routePath}`,
        lastModified: buildDate,
        changeFrequency: 'weekly',
        priority: route === '' ? 0.9 : 0.7,
      };
      if (route === '' || route === 'features') {
        entry.images = screenshots;
      }
      sitemapEntries.push(entry);
    }
  }

  return sitemapEntries;
}
