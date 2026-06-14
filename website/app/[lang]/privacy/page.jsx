import PrivacyPage from '../../components/pages/PrivacyPage/PrivacyPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = translations[lang] || translations.en;
  const canonicalUrl = `https://spectraspace.app/${lang}/privacy`;
  const title = `${dict.privacy_title} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'privacy_seo_desc'
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/privacy',
        'x-default': 'https://spectraspace.app/privacy',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/privacy`;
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

export default async function Privacy({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = { ...translations.en, ...(translations[lang] || {}) };
  return (
    <PageLayout lang={lang} dict={dict}>
      <PrivacyPage dict={dict} />
    </PageLayout>
  );
}
