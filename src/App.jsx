import HomePage from './HomePage';
import CaseStudyPage from './components/CaseStudy/CaseStudyPage';
import LogoCaseStudyPage from './components/CaseStudy/LogoCaseStudyPage';
import NotFoundPage from './components/CaseStudy/NotFoundPage';
import { LanguageProvider } from './i18n/LanguageContext';

export default function App() {
  return (
    <LanguageProvider>
      <PageRouter />
    </LanguageProvider>
  );
}

function PageRouter() {
  const page = document.body.dataset.page || 'home';

  const caseStudyIds = ['relaska', 'bem', 'kamela', 'conspack', 'companion', 'registrasi', 'alur', 'khitanan'];
  if (caseStudyIds.includes(page)) return <CaseStudyPage studyId={page} />;

  if (page.startsWith('logo-')) {
    return (
      <LogoCaseStudyPage
        studyId={page.replace('logo-', '')}
      />
    );
  }

  if (page === '404') return <NotFoundPage />;
  return <HomePage />;
}
