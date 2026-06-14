import FAQPage from '../../components/pages/FAQPage/FAQPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/faq`;
  const title = `${dict.faq_title} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'faq_subtitle'
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/faq',
        'x-default': 'https://spectraspace.app/faq',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/faq`;
          return acc;
        }, {})
      }
    },
    ...getBaseMetadata({
      title,
      description,
      url: canonicalUrl,
      locale: lang,
      dict
    })
  };
}

export default async function FAQ({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = { ...translations.en, ...(translations[lang] || {}) };
  return (
    <PageLayout lang={lang} dict={dict}>
      <FAQPage dict={dict} />
    </PageLayout>
  );
}
