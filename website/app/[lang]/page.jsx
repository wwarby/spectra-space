import HomePage from '../components/pages/HomePage/HomePage';
import PageLayout from '../components/organisms/PageLayout/PageLayout';
import { translations } from '../../src/i18n';
import { notFound } from 'next/navigation';

const locales = [
  'zh', 'ja', 'de', 'fr', 'ko', 'es', 'it', 'pt', 'ru', 'nl', 'sv', 'ar', 
  'da', 'fi', 'no', 'tr', 'pl', 'th', 'vi', 'id', 'ms', 'el', 'hu', 'cs', 'ro', 
  'uk', 'hr', 'sk', 'ca', 'he', 'hi', 'bg', 'et', 'lv', 'lt', 'sl', 'sr', 'is', 
  'ga', 'sq', 'mk', 'sw', 'cy', 'lb', 'af', 'tl', 'ta', 'te', 'eu', 'gl', 'mt', 
  'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ur'
];

export default async function Page({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  
  if (!locales.includes(lang)) {
    notFound();
  }
  
  const dict = { ...translations.en, ...(translations[lang] || {}) };
  const t = (key) => dict?.[key] || key;
  
  return (
    <PageLayout lang={lang} dict={dict}>
      <HomePage lang={lang} dict={dict} />
    </PageLayout>
  );
}
