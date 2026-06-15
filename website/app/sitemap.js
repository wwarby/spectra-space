import { translations } from '../src/i18n';
import fs from 'fs';
import path from 'path';

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://spectraspace.app';
  const locales = Object.keys(translations);

  // Dynamically detect all subpages by scanning the app/(root) directory at build time
  let rootDir = path.join(process.cwd(), 'app/(root)');
  if (!fs.existsSync(rootDir)) {
    rootDir = path.join(process.cwd(), 'website/app/(root)');
  }
  const subpages = fs.readdirSync(rootDir).filter(file => {
    const fullPath = path.join(rootDir, file);
    return fs.statSync(fullPath).isDirectory() && fs.existsSync(path.join(fullPath, 'page.jsx'));
  });

  const routes = ['', ...subpages];
  const sitemapEntries = [];

  // 1. Root-level English routes
  for (const route of routes) {
    const routePath = route ? `/${route}` : '';
    sitemapEntries.push({
      url: `${baseUrl}${routePath}`,
      lastModified: new Date().toISOString(),
      changeFrequency: 'weekly',
      priority: route === '' ? 1.0 : 0.8,
    });
  }

  // 2. Locale-prefixed routes for all 60 languages
  for (const locale of locales) {
    // English is the default at the root URL (/) so we skip the /en prefix to avoid duplicate indexing
    if (locale === 'en') continue;

    for (const route of routes) {
      const routePath = route ? `/${route}` : '';
      sitemapEntries.push({
        url: `${baseUrl}/${locale}${routePath}`,
        lastModified: new Date().toISOString(),
        changeFrequency: 'weekly',
        priority: route === '' ? 0.9 : 0.7,
      });
    }
  }

  return sitemapEntries;
}
