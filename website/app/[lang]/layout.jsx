import { makeLayoutMetadata, getSchemaGraph, getPageProps, locales } from '../route-helpers';
import '../globals.css';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/react';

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
    <html lang={lang} className={`${plusJakartaSans.className} ${plusJakartaSans.variable}`}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon-48.png" type="image/png" sizes="48x48" />
        <link rel="icon" href="/icon-96.png" type="image/png" sizes="96x96" />
        <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schemaGraph)
          }}
        />
      </head>
      <body>
        {children}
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
