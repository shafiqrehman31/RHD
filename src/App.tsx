import { useEffect, useState } from 'react';
import {
  ISSUE_ID_BY_PROBLEM_ROUTE,
  PROBLEM_LANDING_META,
  type PageRoute,
  type ProblemPageRoute,
} from './data/disrepairData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteProvider, useSite } from './context/SiteContext';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { CookieBanner } from './components/CookieBanner';
import { HomePage } from './pages/HomePage';
import { DisrepairClaimsPage } from './pages/DisrepairClaimsPage';
import { ProblemLandingPage } from './pages/ProblemLandingPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { TestimonialsPage } from './pages/TestimonialsPage';
import { AboutPage } from './pages/AboutPage';
import { EligibilityPage } from './pages/EligibilityPage';
import { ContactPage } from './pages/ContactPage';
import { ThankYouPage, type ThankYouSummary } from './pages/ThankYouPage';
import { LegalPage, type LegalPageId } from './pages/LegalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const VALID_PAGES: PageRoute[] = [
  'home',
  'claims',
  'damp-and-mould',
  'leaks-and-water-damage',
  'broken-heating',
  'faulty-electrics',
  'structural-damage',
  'how-it-works',
  'testimonials',
  'about',
  'check-eligibility',
  'contact',
  'thank-you',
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

const ROUTE_TO_PATH: Record<PageRoute, string> = {
  home: '/',
  claims: '/disrepair-claims',
  'damp-and-mould': '/damp-and-mould',
  'leaks-and-water-damage': '/leaks-and-water-damage',
  'broken-heating': '/broken-heating',
  'faulty-electrics': '/faulty-electrics',
  'structural-damage': '/structural-damage',
  'how-it-works': '/how-it-works',
  testimonials: '/client-stories',
  about: '/about',
  'check-eligibility': '/check-eligibility',
  contact: '/contact',
  'thank-you': '/thank-you',
  'privacy-policy': '/privacy-policy',
  'cookie-policy': '/cookie-policy',
  terms: '/terms',
  complaints: '/complaints',
  accessibility: '/accessibility',
  admin: '/#admin',
};

function parseRouteFromLocation(): PageRoute {
  // Priority 1: Hash routes (#admin, legacy #claims, etc.)
  const rawHash = window.location.hash.replace(/^#/, '');
  if (rawHash) {
    const hashParts = rawHash.split('/').filter(Boolean);
    const hashCandidate =
      hashParts[0] === 'mockup-1' || hashParts[0] === 'mockup-2' || hashParts[0] === 'mockup-3'
        ? hashParts[1] || 'home'
        : hashParts[0];
    if (hashCandidate === 'disrepair-claims') return 'claims';
    if (hashCandidate === 'client-stories') return 'testimonials';
    if (VALID_PAGES.includes(hashCandidate as PageRoute)) {
      return hashCandidate as PageRoute;
    }
  }

  // Priority 2: Clean browser pathnames (/thank-you, /damp-and-mould, etc.)
  const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleanPath) return 'home';
  if (cleanPath === 'disrepair-claims' || cleanPath === 'claims') return 'claims';
  if (cleanPath === 'client-stories' || cleanPath === 'testimonials') return 'testimonials';
  if (VALID_PAGES.includes(cleanPath as PageRoute)) {
    return cleanPath as PageRoute;
  }

  return 'home';
}

function AppShell() {
  const { siteConfig } = useSite();
  const [currentPage, setCurrentPage] = useState<PageRoute>(parseRouteFromLocation);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [lastSubmission, setLastSubmission] = useState<ThankYouSummary | null>(null);
  const [cookieModalOpen, setCookieModalOpen] = useState(false);

  useEffect(() => {
    const syncRoute = () => {
      setCurrentPage(parseRouteFromLocation());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  useEffect(() => {
    const problemMeta = PROBLEM_LANDING_META[currentPage as ProblemPageRoute];
    if (currentPage === 'admin') {
      document.title = `Admin Portal | ${siteConfig.websiteName}`;
    } else if (currentPage === 'thank-you') {
      document.title = `Thank You — Assessment Received | ${siteConfig.websiteName}`;
    } else if (problemMeta) {
      document.title = problemMeta.seoTitle;
      const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (desc) desc.content = problemMeta.seoDescription;
    } else {
      document.title = `${siteConfig.websiteName} | No Win No Fee Tenant Legal Specialists`;
    }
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

    const targetUrl = ROUTE_TO_PATH[page] || '/';
    const currentFull = `${window.location.pathname}${window.location.hash}`;
    if (currentFull !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLeadSubmitted = (summary: ThankYouSummary) => {
    setLastSubmission(summary);
    handleNavigate('thank-you');
  };

  if (currentPage === 'admin') {
    return <AdminDashboardPage onNavigate={handleNavigate} />;
  }

  const isLegalPage = LEGAL_PAGES.includes(currentPage as LegalPageId);
  const isProblemPage = currentPage in ISSUE_ID_BY_PROBLEM_ROUTE;

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <SiteHeader currentPage={currentPage} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage onNavigate={handleNavigate} onLeadSubmitted={handleLeadSubmitted} />
        )}
        {currentPage === 'claims' && (
          <DisrepairClaimsPage
            initialIssueId={selectedIssueId}
            onNavigate={handleNavigate}
          />
        )}
        {isProblemPage && (
          <ProblemLandingPage
            route={currentPage as ProblemPageRoute}
            onNavigate={handleNavigate}
            onLeadSubmitted={handleLeadSubmitted}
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
          <EligibilityPage
            preselectedIssue={selectedIssueId}
            onLeadSubmitted={handleLeadSubmitted}
          />
        )}
        {currentPage === 'contact' && (
          <ContactPage onNavigate={handleNavigate} onLeadSubmitted={handleLeadSubmitted} />
        )}
        {currentPage === 'thank-you' && (
          <ThankYouPage submission={lastSubmission} onNavigate={handleNavigate} />
        )}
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
