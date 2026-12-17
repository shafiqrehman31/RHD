import React from 'react';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { type PageRoute } from '../data/disrepairData';
import { useSite } from '../context/SiteContext';

interface SiteFooterProps {
  currentPage?: PageRoute;
  onNavigate: (page: PageRoute, issueId?: string) => void;
  onOpenCookiePreferences: () => void;
}

const FacebookIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
    <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.5V21h3.3z" />
  </svg>
);

const InstagramIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);

const LinkedInIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
    <path d="M6.5 8.5a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5zM5 10h3v9.5H5V10zm5 0h2.9v1.3h.1c.4-.8 1.4-1.6 2.9-1.6 3.1 0 3.6 2 3.6 4.7v5.1h-3v-4.5c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4v4.6H10V10z" />
  </svg>
);

const XIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
    <path d="M18.244 3H21l-6.56 7.5L22 21h-5.956l-4.665-6.1L6.04 21H3.28l7.016-8.02L3 3h6.107l4.217 5.57L18.244 3zm-1.044 16.2h1.527L7.977 4.71H6.34l10.86 14.49z" />
  </svg>
);

export const SiteFooter: React.FC<SiteFooterProps> = ({
  currentPage,
  onNavigate,
  onOpenCookiePreferences,
}) => {
  const { siteConfig } = useSite();
  const sraId = (siteConfig.sraNumber || '658942').trim();
  const showMobileStickyCta = currentPage !== 'check-eligibility' && currentPage !== 'thank-you';

  const socials = [
    { label: 'Facebook', url: siteConfig.socialFacebook, Icon: FacebookIcon },
    { label: 'Instagram', url: siteConfig.socialInstagram, Icon: InstagramIcon },
    { label: 'LinkedIn', url: siteConfig.socialLinkedin, Icon: LinkedInIcon },
    { label: 'X (Twitter)', url: siteConfig.socialTwitter, Icon: XIcon },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  return (
    <footer className={`bg-[#2E2B8C] text-white pt-14 ${showMobileStickyCta ? 'pb-24 sm:pb-10' : 'pb-10'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/15">
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer inline-block max-w-full text-left"
              aria-label={`${siteConfig.websiteName} Home`}
            >
              <img
                src={siteConfig.darkLogoUrl}
                alt={siteConfig.websiteName}
                className="h-[125px] sm:h-[120px] lg:h-[145px] w-auto max-w-full sm:max-w-[350px] lg:max-w-[420px] object-contain"
              />
            </button>
            <p className="text-sm text-white/80 leading-relaxed">
              Specialist UK housing disrepair solicitors helping council and housing association tenants force essential repairs and claim No Win No Fee compensation under Section 11 of the Landlord and Tenant Act 1985.
            </p>

            {socials.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {socials.map(({ label, url, Icon }) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-[#679917] text-white flex items-center justify-center transition-colors"
                  >
                    <Icon />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Disrepair Claims</h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <button type="button" onClick={() => onNavigate('damp-and-mould', 'damp_mould')} className="hover:underline cursor-pointer text-left">
                  Damp &amp; Black Mould
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('leaks-and-water-damage', 'active_leaks')} className="hover:underline cursor-pointer text-left">
                  Active Leaks &amp; Water Damage
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('broken-heating', 'broken_heating')} className="hover:underline cursor-pointer text-left">
                  Broken Heating &amp; Boilers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('faulty-electrics', 'faulty_electrics')} className="hover:underline cursor-pointer text-left">
                  Faulty Electrics &amp; Wiring
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('structural-damage', 'structural_damage')} className="hover:underline cursor-pointer text-left">
                  Structural Damage
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Legal &amp; Info</h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <button type="button" onClick={() => onNavigate('how-it-works')} className="hover:underline cursor-pointer text-left">
                  How It Works
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('testimonials')} className="hover:underline cursor-pointer text-left">
                  Client Stories
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:underline cursor-pointer text-left">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('privacy-policy')} className="hover:underline cursor-pointer text-left">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('cookie-policy')} className="hover:underline cursor-pointer text-left">
                  Cookie Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('terms')} className="hover:underline cursor-pointer text-left">
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('complaints')} className="hover:underline cursor-pointer text-left">
                  Complaints Procedure
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('accessibility')} className="hover:underline cursor-pointer text-left">
                  Accessibility Statement
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Manchester Head Office</h3>
            <div className="space-y-2.5 text-sm text-white/85">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#A3D64A] shrink-0 mt-0.5" />
                <span>{siteConfig.address}</span>
              </div>
              <a href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`} className="flex items-center gap-2 hover:underline">
                <Phone className="w-4 h-4 text-[#A3D64A] shrink-0" />
                <span className="tabular-nums font-semibold">{siteConfig.phone}</span>
              </a>
              <a href={`mailto:${siteConfig.email}`} className="flex items-center gap-2 hover:underline break-all">
                <Mail className="w-4 h-4 text-[#A3D64A] shrink-0" />
                <span>{siteConfig.email}</span>
              </a>
              <p className="text-xs font-semibold text-[#A3D64A]">{siteConfig.hours}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('check-eligibility')}
              className="mt-2 inline-flex items-center justify-center px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
            >
              Free Check In 2 Minutes
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-white/70">
          <p className="tabular-nums">
            © {new Date().getFullYear()} {siteConfig.websiteName}. SRA Regulated Panel · SRA No. {sraId}. Registered Office: {siteConfig.address}.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenCookiePreferences}
              className="hover:text-white underline cursor-pointer"
            >
              Cookie Settings
            </button>
          </div>
        </div>
      </div>

      {showMobileStickyCta && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.12)]">
          <button
            type="button"
            onClick={() => onNavigate('check-eligibility')}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-base font-semibold text-white bg-[#679917] hover:bg-[#568212] active:bg-[#4F7810] rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            <span>Free Claim Check</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </footer>
  );
};
