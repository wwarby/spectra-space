import ClientPage from '../ClientPage';
import { translations } from '../../src/i18n';

export default function Home() {
  return <ClientPage lang="en" tab="home" dict={translations.en} />;
}
