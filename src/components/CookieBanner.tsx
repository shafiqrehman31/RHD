import React, { useEffect, useState } from 'react';
import { Cookie, Settings2, X } from 'lucide-react';
import type { PageRoute } from '../data/disrepairData';

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'rhd_cookie_consent';

interface CookieBannerProps {
  onNavigate: (page: PageRoute) => void;
  externalOpen?: boolean;
  onExternalClose?: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  onNavigate,
  externalOpen = false,
  onExternalClose,
}) => {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(saved) as Partial<CookieConsentState>;
        setAnalytics(Boolean(parsed.analytics));
        setMarketing(Boolean(parsed.marketing));
      }
    } catch {
      setVisible(true);
    }
  }, []);

  useEffect(() => {
    if (externalOpen) {
      setShowPreferences(true);
      setVisible(false);
    }
  }, [externalOpen]);

  const savePreferences = (nextAnalytics: boolean, nextMarketing: boolean) => {
    const payload: CookieConsentState = {
      essential: true,
      analytics: nextAnalytics,
      marketing: nextMarketing,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
    setAnalytics(nextAnalytics);
    setMarketing(nextMarketing);
    setVisible(false);
    setShowPreferences(false);
    onExternalClose?.();
  };

  if (!visible && !showPreferences) return null;

  return (
    <>
      {visible && !showPreferences && (
        <div
          role="dialog"
          aria-label="Cookie consent"
          className="fixed bottom-0 inset-x-0 z-50 bg-slate-950 text-white border-t border-slate-800 shadow-2xl"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3 max-w-2xl">
              <Cookie className="w-5 h-5 text-[#A3D64A] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                <span className="font-semibold text-white">We respect your privacy.</span>{' '}
                We use essential cookies to keep our eligibility checker secure and optional analytics cookies to improve our housing disrepair advice. Read our{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('cookie-policy')}
                  className="text-[#A3D64A] underline hover:text-white cursor-pointer"
                >
                  Cookie Policy
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('privacy-policy')}
                  className="text-[#A3D64A] underline hover:text-white cursor-pointer"
                >
                  Privacy Policy
                </button>
                .
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowPreferences(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Preferences
              </button>
              <button
                type="button"
                onClick={() => savePreferences(false, false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => savePreferences(true, true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
              >
                Accept All Cookies
              </button>
            </div>
          </div>
        </div>
      )}

      {showPreferences && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cookie Preferences"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#2E2B8C]">Cookie Consent Preferences</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Manage how cookies are used when you browse and complete claim checks.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close cookie preferences"
                onClick={() => {
                  setShowPreferences(false);
                  onExternalClose?.();
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Strictly Necessary Cookies</div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Required for form submission security, navigation, and session integrity. Always active.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#4F7810] shrink-0">Always On</span>
              </div>

              <label className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Analytics &amp; Performance</div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Helps us understand which housing disrepair guides are most helpful for UK tenants.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#679917] focus:ring-[#679917]"
                />
              </label>

              <label className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Campaign Attribution</div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Measures which tenant outreach campaigns connect people with legal advice.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#679917] focus:ring-[#679917]"
                />
              </label>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowPreferences(false);
                  onExternalClose?.();
                  onNavigate('cookie-policy');
                }}
                className="text-xs font-semibold text-[#2E2B8C] hover:underline cursor-pointer"
              >
                Read Full Cookie Policy
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => savePreferences(false, false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  Essential Only
                </button>
                <button
                  type="button"
                  onClick={() => savePreferences(analytics, marketing)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer"
                >
                  Save Preferences
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
