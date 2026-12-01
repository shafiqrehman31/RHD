import { useEffect, useState } from 'react';
import { type PageRoute } from './data/disrepairData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteProvider, useSite } from './context/SiteContext';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { CookieBanner } from './components/CookieBanner';
import { HomePage } from './pages/HomePage';
import { DisrepairClaimsPage } from './pages/DisrepairClaimsPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { TestimonialsPage } from './pages/TestimonialsPage';
import { AboutPage } from './pages/AboutPage';
import { EligibilityPage } from './pages/EligibilityPage';
import { ContactPage } from './pages/ContactPage';
import { LegalPage, type LegalPageId } from './pages/LegalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const VALID_PAGES: PageRoute[] = [
  'home',
  'claims',
  'how-it-works',
  'testimonials',
  'about',
  'check-eligibility',
  'contact',
  'privacy-policy',
  'cookie-policy',
  'terms',
  'complaints',
  'accessibility',
  'admin',
];

const LEGAL_PAGES: LegalPageId[] = [
  'privacy-policy',
  'cookie-policy',
  'terms',
  'complaints',
  'accessibility',
];

function parseHashRoute(): PageRoute {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return 'home';

  const parts = raw.split('/').filter(Boolean);
  const candidate =
    parts[0] === 'mockup-1' || parts[0] === 'mockup-2' || parts[0] === 'mockup-3'
      ? (parts[1] as PageRoute) || 'home'
      : (parts[0] as PageRoute);

  return VALID_PAGES.includes(candidate) ? candidate : 'home';
}

function AppShell() {
  const { siteConfig } = useSite();
  const [currentPage, setCurrentPage] = useState<PageRoute>(parseHashRoute);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [cookieModalOpen, setCookieModalOpen] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPage(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.title =
      currentPage === 'admin'
        ? `Admin Portal | ${siteConfig.websiteName}`
        : `${siteConfig.websiteName} | No Win No Fee Tenant Legal Specialists`;
  }, [currentPage, siteConfig.websiteName]);

  useEffect(() => {
    const iconHref = siteConfig.faviconUrl?.trim() || siteConfig.lightLogoUrl;
    if (!iconHref) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = iconHref;
  }, [siteConfig.faviconUrl, siteConfig.lightLogoUrl]);

  const handleNavigate = (page: PageRoute, issueId?: string) => {
    if (issueId !== undefined) {
      setSelectedIssueId(issueId);
    } else if (page !== 'claims' && page !== 'check-eligibility') {
      setSelectedIssueId(null);
    }
    setCurrentPage(page);
    const targetHash = `#${page}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentPage === 'admin') {
    return <AdminDashboardPage onNavigate={handleNavigate} />;
  }

  const isLegalPage = LEGAL_PAGES.includes(currentPage as LegalPageId);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <SiteHeader currentPage={currentPage} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
        {currentPage === 'claims' && (
          <DisrepairClaimsPage
            initialIssueId={selectedIssueId}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'how-it-works' && (
          <HowItWorksPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'testimonials' && (
          <TestimonialsPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
        {currentPage === 'check-eligibility' && (
          <EligibilityPage preselectedIssue={selectedIssueId} />
        )}
        {currentPage === 'contact' && <ContactPage onNavigate={handleNavigate} />}
        {isLegalPage && (
          <LegalPage
            page={currentPage as LegalPageId}
            onNavigate={handleNavigate}
            onOpenCookiePreferences={() => setCookieModalOpen(true)}
          />
        )}
      </main>

      <SiteFooter
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onOpenCookiePreferences={() => setCookieModalOpen(true)}
      />

      <CookieBanner
        onNavigate={handleNavigate}
        externalOpen={cookieModalOpen}
        onExternalClose={() => setCookieModalOpen(false)}
      />
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <SiteProvider>
        <AppShell />
      </SiteProvider>
    </ErrorBoundary>
  );
}

export default App;
