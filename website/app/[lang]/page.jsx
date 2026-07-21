import HomePage from '../components/pages/HomePage/HomePage';
import PageLayout from '../components/organisms/PageLayout/PageLayout';
import { getPageProps, locales, getSoftwareApplicationSchema, makeGenerateMetadata } from '../route-helpers';
import { notFound } from 'next/navigation';

export const generateMetadata = makeGenerateMetadata({
  path: '',
  titleKey: 'home_seo_title',
  descKey: 'hero_subtitle',
  fallbackTitle: 'Blazing Fast Disk Space Visualizer for macOS',
});

export default async function Page({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  
  if (!locales.includes(lang)) {
    notFound();
  }
  
  const { dict } = getPageProps(resolvedParams);
  const appSchema = getSoftwareApplicationSchema({ lang, dict });
  
  return (
    <PageLayout lang={lang} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }}
      />
      <HomePage lang={lang} dict={dict} />
    </PageLayout>
  );
}
