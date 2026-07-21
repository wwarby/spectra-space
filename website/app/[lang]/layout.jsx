import { makeLayoutMetadata, getSchemaGraph, getPageProps, locales } from '../route-helpers';
import '../globals.css';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/react';
import { DevErrorBoundary } from '../../src/utils/devErrorOverlay';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const generateMetadata = makeLayoutMetadata();

export default async function LocaleLayout({ children, params }) {
  const resolvedParams = await params;
  const { lang, dict } = getPageProps(resolvedParams);
  const schemaGraph = getSchemaGraph({ lang, dict });

  return (
    <html lang={lang} className={`${plusJakartaSans.className} ${plusJakartaSans.variable}`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schemaGraph)
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <DevErrorBoundary>
          {children}
        </DevErrorBoundary>
        {process.env.VERCEL === '1' && (
          <>
            <SpeedInsights />
            <Analytics />
          </>
        )}
      </body>
    </html>
  );
}
