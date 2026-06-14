import FAQPage from '../../components/pages/FAQPage/FAQPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata() {
  const dict = translations.en;
  const canonicalUrl = 'https://spectraspace.app/faq';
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
      locale: 'en',
      dict
    })
  };
}

export default function FAQ() {
  const dict = translations.en;
  return (
    <PageLayout lang="en" dict={dict}>
      <FAQPage dict={dict} />
    </PageLayout>
  );
}
