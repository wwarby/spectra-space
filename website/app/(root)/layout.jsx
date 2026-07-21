import { makeLayoutMetadata, getSchemaGraph, getPageProps } from '../route-helpers';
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

export const generateMetadata = makeLayoutMetadata();

export default function RootLayout({ children }) {
  const { lang, dict } = getPageProps();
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
