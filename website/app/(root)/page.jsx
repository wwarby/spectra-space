import HomePage from '../components/pages/HomePage/HomePage';
import PageLayout from '../components/organisms/PageLayout/PageLayout';
import { getPageProps, getSoftwareApplicationSchema } from '../route-helpers';

export default function Home() {
  const { lang, dict } = getPageProps();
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
