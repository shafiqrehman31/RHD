import React from 'react';
import { ArrowLeft, Cookie, FileText, Scale, ShieldCheck } from 'lucide-react';
import type { PageRoute } from '../data/disrepairData';
import { useSite } from '../context/SiteContext';

export type LegalPageId =
  | 'privacy-policy'
  | 'cookie-policy'
  | 'terms'
  | 'complaints'
  | 'accessibility';

interface LegalPageProps {
  page: LegalPageId;
  onNavigate: (page: PageRoute) => void;
  onOpenCookiePreferences: () => void;
}

const LEGAL_TABS: { id: LegalPageId; label: string }[] = [
  { id: 'privacy-policy', label: 'Privacy Policy' },
  { id: 'cookie-policy', label: 'Cookie Policy' },
  { id: 'terms', label: 'Terms & Conditions' },
  { id: 'complaints', label: 'Complaints Procedure' },
  { id: 'accessibility', label: 'Accessibility Statement' },
];

export const LegalPage: React.FC<LegalPageProps> = ({
  page,
  onNavigate,
  onOpenCookiePreferences,
}) => {
  const { siteConfig } = useSite();

  const titles: Record<LegalPageId, { title: string; subtitle: string }> = {
    'privacy-policy': {
      title: 'Privacy Policy & UK GDPR Notice',
      subtitle: 'How we collect, protect, and process your housing disrepair claim information.',
    },
    'cookie-policy': {
      title: 'Cookie Policy',
      subtitle: 'Information on essential security cookies and optional analytics preferences.',
    },
    terms: {
      title: 'Website Terms & Conditions',
      subtitle: 'Terms governing use of our online eligibility assessment and legal enquiry service.',
    },
    complaints: {
      title: 'Complaints Handling Procedure',
      subtitle: 'Our formal commitment to resolving client service concerns promptly and fairly.',
    },
    accessibility: {
      title: 'Website Accessibility Statement',
      subtitle: 'Our dedication to ensuring clear digital access for all UK social housing tenants.',
    },
  };

  const currentMeta = titles[page];

  return (
    <div>
      <section className="bg-[#2E2B8C] text-white py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#A3D64A] hover:text-white mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <h1 className="text-3xl sm:text-4xl font-bold">{currentMeta.title}</h1>
          <p className="text-sm sm:text-base text-white/80 mt-2 max-w-2xl">
            {currentMeta.subtitle}
          </p>
        </div>
      </section>

      <section className="bg-[#F8FAFC] border-b border-slate-200 py-4">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-wrap gap-2">
          {LEGAL_TABS.map((tab) => {
            const active = tab.id === page;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2E2B8C] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#2E2B8C]/40'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8 text-sm sm:text-base text-slate-700 leading-relaxed">
          <div className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs sm:text-sm text-slate-600 flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="text-[#2E2B8C]">{siteConfig.websiteName}</strong> · {siteConfig.address}
            </div>
            <div>Last reviewed: January 2025</div>
          </div>

          {page === 'privacy-policy' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#679917]" />
                  1. Data Controller &amp; Contact Details
                </h2>
                <p>
                  {siteConfig.websiteName} (“we”, “us”, “our”) acts as the Data Controller for personal data submitted through {siteConfig.websiteUrl}. Our head office is located at {siteConfig.address}. For any data protection enquiries or Subject Access Requests, please contact our Data Protection Officer at{' '}
                  <a href={`mailto:${siteConfig.email}`} className="text-[#2E2B8C] font-semibold underline">
                    {siteConfig.email}
                  </a>{' '}
                  or call {siteConfig.phone}.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">2. Information We Collect</h2>
                <p>
                  When you complete our 60-second housing disrepair eligibility checker or request a consultation callback, we collect your name, telephone number, email address, property postcode, landlord category (Local Council, Housing Association, or Private Landlord), reported disrepair issues, reporting timeline, and optional notes describing property conditions.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">3. Legal Basis &amp; Purpose of Processing</h2>
                <p>
                  Under UK GDPR Article 6(1)(b) and 6(1)(f), we process your enquiry strictly to assess preliminary Section 11 Landlord and Tenant Act 1985 claim eligibility, send an instant written reference confirmation to your email address, arrange an optional callback, and instruct an independent RICS housing surveyor upon your explicit instruction. We never contact your landlord without your signed consent.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">4. Data Retention &amp; Security</h2>
                <p>
                  Enquiry records are stored using encrypted cloud infrastructure with strict role-based administrative access controls. Unconverted enquiries are reviewed and purged after 24 months unless you instruct us to represent your housing disrepair claim, in which case legal files are retained for 6 years in accordance with professional regulatory rules.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">5. Your UK GDPR Rights</h2>
                <p>
                  You have the right to request access, rectification, erasure, or restriction of your personal data, and the right to lodge a complaint with the Information Commissioner’s Office (ICO) at ico.org.uk.
                </p>
              </div>
            </div>
          )}

          {page === 'cookie-policy' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2 flex items-center gap-2">
                  <Cookie className="w-5 h-5 text-[#679917]" />
                  1. How We Use Cookies
                </h2>
                <p>
                  Cookies are small text files placed on your device to ensure secure navigation, remember your consent choices, and help us evaluate the clarity of our tenant guidance pages.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F8FAFC] text-[#2E2B8C] border-b border-slate-200">
                    <tr>
                      <th className="p-3.5 font-semibold">Category</th>
                      <th className="p-3.5 font-semibold">Purpose</th>
                      <th className="p-3.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="p-3.5 font-semibold">Strictly Necessary</td>
                      <td className="p-3.5">Preserves cookie consent choices and protects claim form submissions.</td>
                      <td className="p-3.5 font-semibold text-[#4F7810]">Always Active</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-semibold">Analytics &amp; Performance</td>
                      <td className="p-3.5">Measures page load speed and guide readability in aggregate.</td>
                      <td className="p-3.5 text-slate-600">Optional</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-semibold">Campaign Attribution</td>
                      <td className="p-3.5">Tracks whether public tenant outreach ads connect eligible tenants.</td>
                      <td className="p-3.5 text-slate-600">Optional</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <button
                  type="button"
                  onClick={onOpenCookiePreferences}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
                >
                  Update My Cookie Preferences
                </button>
              </div>
            </div>
          )}

          {page === 'terms' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2 flex items-center gap-2">
                  <Scale className="w-5 h-5 text-[#679917]" />
                  1. General Information &amp; No Win No Fee Basis
                </h2>
                <p>
                  Content published on {siteConfig.websiteUrl} is provided for general legal guidance for council, housing association, and qualifying residential tenants in England and Wales. Completing an online eligibility assessment does not create a formal solicitor-client retainer until written Conditional Fee Agreement (No Win No Fee) documentation is reviewed and signed by you.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">2. Eligibility &amp; Landlord Notice</h2>
                <p>
                  Claims under Section 11 of the Landlord and Tenant Act 1985 and the Homes (Fitness for Human Habitation) Act 2018 normally require that your landlord received prior notice of the disrepair and failed to complete effective repairs within a reasonable period. All claims are subject to conflict checks and independent surveyor verification.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">3. Governing Law</h2>
                <p>
                  These terms are governed by and construed in accordance with the laws of England and Wales, and any disputes shall be subject to the exclusive jurisdiction of the courts of England and Wales.
                </p>
              </div>
            </div>
          )}

          {page === 'complaints' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#679917]" />
                  1. Our Commitment to Client Care
                </h2>
                <p>
                  {siteConfig.websiteName} is committed to delivering transparent, responsive legal support to tenants facing housing disrepair. If at any stage you are dissatisfied with our communication, advice, or handling of your enquiry, please raise it promptly so we can put things right.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">2. How to Submit a Complaint</h2>
                <p>
                  Write to the Client Care Partner at <strong>{siteConfig.address}</strong>, email{' '}
                  <a href={`mailto:${siteConfig.email}`} className="text-[#2E2B8C] font-semibold underline">
                    {siteConfig.email}
                  </a>
                  , or call {siteConfig.phone}. We will acknowledge your complaint in writing within 3 working days and issue a full written investigation response within 8 weeks.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">3. Escalation to the Legal Ombudsman</h2>
                <p>
                  If you remain dissatisfied after receiving our final written response (or after 8 weeks), eligible complainants may refer the matter to the Legal Ombudsman (PO Box 6167, Slough, SL1 0EH · legalombudsman.org.uk) within 6 months of our final response.
                </p>
              </div>
            </div>
          )}

          {page === 'accessibility' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">1. Accessibility Standard</h2>
                <p>
                  We strive to ensure {siteConfig.websiteName} conforms to Web Content Accessibility Guidelines (WCAG) 2.1 Level AA so every tenant—including those using screen readers, keyboard navigation, or mobile magnification—can complete an eligibility assessment independently.
                </p>
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mb-2">2. Alternative Formats &amp; Telephone Support</h2>
                <p>
                  If you experience any difficulty using our online claim checker or reading legal documentation, please call our Manchester team on <strong className="tabular-nums">{siteConfig.phone}</strong> ({siteConfig.hours}) or email{' '}
                  <a href={`mailto:${siteConfig.email}`} className="text-[#2E2B8C] font-semibold underline">
                    {siteConfig.email}
                  </a>{' '}
                  and an advisor will complete your assessment with you by phone.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
