import HomePage from '../components/pages/HomePage/HomePage';
import PageLayout from '../components/organisms/PageLayout/PageLayout';
import { getPageProps } from '../route-helpers';

export default function Home() {
  const { lang, dict } = getPageProps();
  return (
    <PageLayout lang={lang} dict={dict}>
      <HomePage lang={lang} dict={dict} />
    </PageLayout>
  );
}
