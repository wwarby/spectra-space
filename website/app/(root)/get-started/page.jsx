import GetStartedPage from '../../components/pages/GetStartedPage/GetStartedPage';
import PageLayout from '../../components/organisms/PageLayout/PageLayout';
import { translations } from '../../../src/i18n';
import { getSeoDescription, getBaseMetadata } from '../../seo-helper';

export async function generateMetadata() {
  const dict = translations.en;
  const canonicalUrl = 'https://spectraspace.app/get-started';
  const title = `${dict.nav_get_started} | SpectraSpace`;
  const description = getSeoDescription(
    dict,
    'get_started_seo_desc'
  );
  
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': 'https://spectraspace.app/get-started',
        'x-default': 'https://spectraspace.app/get-started',
        ...Object.keys(translations).reduce((acc, loc) => {
          if (loc !== 'en') acc[loc] = `https://spectraspace.app/${loc}/get-started`;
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

export default function GetStarted() {
  const dict = translations.en;
  return (
    <PageLayout lang="en" dict={dict}>
      <GetStartedPage dict={dict} />
    </PageLayout>
  );
}
