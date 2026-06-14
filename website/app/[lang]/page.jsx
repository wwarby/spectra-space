import HomePage from '../components/pages/HomePage/HomePage';
import PageLayout from '../components/organisms/PageLayout/PageLayout';
import { getPageProps, locales } from '../route-helpers';
import { notFound } from 'next/navigation';

export default async function Page({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  
  if (!locales.includes(lang)) {
    notFound();
  }
  
  const { dict } = getPageProps(resolvedParams);
  
  return (
    <PageLayout lang={lang} dict={dict}>
      <HomePage lang={lang} dict={dict} />
    </PageLayout>
  );
}
