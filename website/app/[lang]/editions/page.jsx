import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function Editions({ params }) {
  const resolvedParams = await params;
  const lang = resolvedParams?.lang;
  redirect(lang === 'en' ? '/pricing' : `/${lang}/pricing`);
}
