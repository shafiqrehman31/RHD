import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ISSUE_ID_BY_PROBLEM_ROUTE, type PageRoute, type ProblemPageRoute } from '../data/disrepairData';
import { useSite } from '../context/SiteContext';

interface SiteHeaderProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute, issueId?: string) => void;
}

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'claims', label: 'Disrepair Claims' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'testimonials', label: 'Client Stories' },
  { id: 'about', label: 'About Us' },
];

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  currentPage,
  onNavigate,
}) => {
  const { siteConfig } = useSite();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isProblemPage = currentPage in ISSUE_ID_BY_PROBLEM_ROUTE;

  const handleNav = (page: PageRoute, issueId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(page, issueId);
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 text-slate-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[116px] lg:h-[136px] flex items-center justify-between gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="shrink-0 flex items-center cursor-pointer py-1"
          aria-label={`${siteConfig.websiteName} Home`}
        >
          <img
            src={siteConfig.lightLogoUrl}
            alt={siteConfig.websiteName}
            className="h-[100px] lg:h-[120px] w-auto max-w-[calc(100vw-6.5rem)] sm:max-w-[360px] lg:max-w-[420px] xl:max-w-[450px] object-contain"
          />
        </button>

        <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-sm font-medium text-slate-700">
          {NAV_ITEMS.map((item) => {
            const active =
              currentPage === item.id ||
              (item.id === 'claims' && (isProblemPage || Boolean(ISSUE_ID_BY_PROBLEM_ROUTE[currentPage as ProblemPageRoute])));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'text-[#2E2B8C] border-[#679917] font-semibold'
                    : 'border-transparent hover:text-[#2E2B8C] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('check-eligibility')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Free Claim Check
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((p) => !p)}
            className="lg:hidden p-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5 shadow-lg">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className="block w-full text-left px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('contact')}
            className="block w-full text-left px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
          >
            Contact Us
          </button>
          <button
            type="button"
            onClick={() => handleNav('check-eligibility')}
            className="w-full mt-2 px-4 py-3 text-sm font-semibold text-white bg-[#679917] rounded-lg text-center"
          >
            Start Free Claim Check
          </button>
        </div>
      )}
    </header>
  );
};
