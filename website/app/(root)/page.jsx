import HomePage from '../components/pages/HomePage/HomePage';
import PageLayout from '../components/organisms/PageLayout/PageLayout';
import { translations } from '../../src/i18n';

export default function Home() {
  const dict = translations.en;
  return (
    <PageLayout lang="en" dict={dict}>
      <HomePage lang="en" dict={dict} />
    </PageLayout>
  );
}
