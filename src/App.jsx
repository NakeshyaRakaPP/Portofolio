import HomePage from './HomePage';
import CaseStudyPage from './components/CaseStudy/CaseStudyPage';
import LogoCaseStudyPage from './components/CaseStudy/LogoCaseStudyPage';
import NotFoundPage from './components/CaseStudy/NotFoundPage';

export default function App() {
  const page = document.body.dataset.page || 'home';

  const caseStudyIds = ['relaska', 'bem', 'kamela', 'conspack', 'companion', 'registrasi', 'alur'];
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
