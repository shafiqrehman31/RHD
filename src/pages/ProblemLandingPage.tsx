import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Phone, Scale, ShieldCheck } from 'lucide-react';
import {
  PROBLEM_LANDING_META,
  PROBLEM_ROUTE_BY_ISSUE_ID,
  type PageRoute,
  type ProblemPageRoute,
} from '../data/disrepairData';
import { ClaimEligibilityForm } from '../components/ClaimEligibilityForm';
import { TrustSignalsStrip } from '../components/TrustSignalsStrip';
import { ClaimCalculator } from '../components/ClaimCalculator';
import { FeeTransparencySection } from '../components/FeeTransparencySection';
import { ResilientImage } from '../components/ResilientImage';
import { useSite } from '../context/SiteContext';
import type { ThankYouSummary } from './ThankYouPage';

interface ProblemLandingPageProps {
  route: ProblemPageRoute;
  onNavigate: (page: PageRoute, issueId?: string) => void;
  onLeadSubmitted: (summary: ThankYouSummary) => void;
}

export const ProblemLandingPage: React.FC<ProblemLandingPageProps> = ({
  route,
  onNavigate,
  onLeadSubmitted,
}) => {
  const { siteConfig, disrepairIssues, testimonials } = useSite();
  const meta = PROBLEM_LANDING_META[route];
  const issue = disrepairIssues.find((item) => item.id === meta.issueId) ?? disrepairIssues[0];
  const otherIssues = disrepairIssues.filter((item) => item.id !== issue.id);

  // Match relevant testimonials first
  const keyword = issue.shortLabel.split(' ')[0].toLowerCase();
  const matchingCases = [
    ...testimonials.filter((t) => t.issue.toLowerCase().includes(keyword)),
    ...testimonials.filter((t) => !t.issue.toLowerCase().includes(keyword)),
  ].slice(0, 3);

  return (
    <div>
      {/* Tailored Ad-Group Hero with Speed, Non-Eviction Guarantee & Pre-selected Quiz */}
      <section className="relative bg-[#2E2B8C] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={issue.image!}
            alt={issue.imageAlt || issue.label}
            className="w-full h-full object-cover object-center opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#211E6B] via-[#2E2B8C]/95 to-[#2E2B8C]/85" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-sm font-semibold text-[#A3D64A]">{meta.eyebrow}</p>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.14] tracking-tight">
                {meta.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl">
                {meta.heroSubheadline}
              </p>

              {/* Speed & Safety Above the Fold */}
              <div className="space-y-2.5 text-sm sm:text-base text-white/95 pt-1">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#A3D64A] shrink-0 mt-0.5" />
                  <span className="font-semibold">Free check in 2 minutes — see if you qualify today</span>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#A3D64A] shrink-0 mt-0.5" />
                  <span className="font-semibold">Your landlord cannot evict you for claiming</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#A3D64A] shrink-0 mt-0.5" />
                  <span>Independent RICS surveyor report · No Win No Fee</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2">
                <a
                  href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 text-base font-bold text-white hover:underline tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[#A3D64A]" />
                  {siteConfig.phone}
                </a>
                <span className="text-xs sm:text-sm text-[#A3D64A] font-semibold">
                  Open {siteConfig.hours}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 w-full">
              <ClaimEligibilityForm
                variant="funnel"
                preselectedIssue={issue.id}
                onSubmitted={onLeadSubmitted}
              />
            </div>
          </div>
        </div>
      </section>

      <TrustSignalsStrip onNavigate={onNavigate} />

      {/* Documentary Evidence & Qualifying Signs for This Problem */}
      <section className="py-14 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="overflow-hidden border border-slate-200 rounded-2xl aspect-[4/3] bg-slate-100">
              <ResilientImage
                src={issue.image!}
                alt={issue.imageAlt || issue.label}
                fallbackTitle={issue.label}
              />
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 flex items-start gap-3">
              <Scale className="w-5 h-5 text-[#2E2B8C] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-700">
                <span className="font-bold text-[#2E2B8C] block">Statutory Legal Basis</span>
                {issue.legalBasis}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-sm font-semibold text-[#4F7810]">Qualifying Repair Guide</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
                {issue.label}: Your Legal Rights
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                {issue.detailedGuide}
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 mb-3">
                Common Signs That Qualify For Action
              </h3>
              <ul className="space-y-2.5">
                {issue.symptoms.map((sym) => (
                  <li key={sym} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-[#679917] shrink-0 mt-0.5" />
                    <span>{sym}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('check-eligibility', issue.id)}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
              >
                Start Free {issue.shortLabel} Check
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#2E2B8C] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#679917]" />
                Call {siteConfig.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive "What Could I Claim?" Calculator pre-set for this Problem */}
      <ClaimCalculator
        defaultIssueId={issue.id}
        onStartClaim={(page, id) => onNavigate(page, id)}
      />

      {/* Relevant Verified Case Outcomes */}
      <section className="py-14 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#4F7810]">Real Case Results</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
                Verified Repairs &amp; Compensation Won For Tenants
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('testimonials')}
              className="text-sm font-semibold text-[#2E2B8C] hover:underline cursor-pointer"
            >
              View All Case Results →
            </button>
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-6">
            {matchingCases.map((item) => (
              <article
                key={item.id}
                className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500">{item.landlordContext}</div>
                  <h3 className="text-base font-bold text-[#2E2B8C] mt-2">{item.issue}</h3>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">“{item.quote}”</p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900">{item.name}</span>
                    <span className="font-bold text-[#4F7810] tabular-nums">{item.compensation}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {item.location} · {item.repairOutcome}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FeeTransparencySection onNavigate={(page) => onNavigate(page, issue.id)} />

      {/* Cross-links to the other dedicated Problem Pages */}
      <section className="py-12 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-lg font-bold text-[#2E2B8C] mb-4">
            Other Housing Disrepair Claim Guides
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {otherIssues.map((other) => {
              const targetRoute = PROBLEM_ROUTE_BY_ISSUE_ID[other.id] || 'claims';
              return (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => onNavigate(targetRoute)}
                  className="text-left bg-white border border-slate-200 hover:border-[#2E2B8C]/50 rounded-xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#2E2B8C]">{other.shortLabel}</span>
                  <ArrowRight className="w-4 h-4 text-[#679917] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
