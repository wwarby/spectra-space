import SupportPage from '../../components/pages/SupportPage/SupportPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/support`;
  const title = `${dict.support_title} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'support_seo_desc'
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/support',
        'x-default': 'https://spectraspace.app/support',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/support`;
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

export default async function Support({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = { ...translations.en, ...(translations[lang] || {}) };
  return (
    <PageLayout lang={lang} dict={dict}>
      <SupportPage dict={dict} />
    </PageLayout>
  );
}
