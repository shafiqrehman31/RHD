import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Phone, ShieldCheck, Star } from 'lucide-react';
import {
  IMAGES,
  LEGAL_PROCESS_STEPS,
  PROBLEM_ROUTE_BY_ISSUE_ID,
  type PageRoute,
} from '../data/disrepairData';
import { ClaimEligibilityForm } from '../components/ClaimEligibilityForm';
import { TrustSignalsStrip } from '../components/TrustSignalsStrip';
import { ClaimCalculator } from '../components/ClaimCalculator';
import { FeeTransparencySection } from '../components/FeeTransparencySection';
import { ResilientImage } from '../components/ResilientImage';
import { useSite } from '../context/SiteContext';
import type { ThankYouSummary } from './ThankYouPage';

interface HomePageProps {
  onNavigate: (page: PageRoute, issueId?: string) => void;
  onLeadSubmitted: (summary: ThankYouSummary) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onLeadSubmitted }) => {
  const { siteConfig, cmsContent, disrepairIssues, testimonials } = useSite();
  const photoIssues = disrepairIssues.slice(0, 3);
  const additionalIssues = disrepairIssues.slice(3);
  const featuredTestimonials = testimonials.slice(0, 3);

  return (
    <div>
      {/* Hero Section with Speed & Non-Eviction Guarantees Above the Fold + Short Quiz */}
      <section className="relative bg-[#2E2B8C] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={IMAGES.heroSolicitor}
            alt="Housing disrepair solicitor and surveyor reviewing property documents with a UK tenant"
            className="w-full h-full object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#211E6B] via-[#2E2B8C]/92 to-[#2E2B8C]/80" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-sm font-semibold text-[#A3D64A]">
                {cmsContent.heroTagline}
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.14] tracking-tight">
                {cmsContent.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl">
                {cmsContent.heroSubheadline}
              </p>

              {/* Priority Speed & Safety Assurances Above the Fold */}
              <div className="space-y-2.5 text-sm sm:text-base text-white pt-1">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#A3D64A] shrink-0 mt-0.5" />
                  <span className="font-semibold">Free check in 2 minutes · Immediate case evaluation</span>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#A3D64A] shrink-0 mt-0.5" />
                  <span className="font-semibold">Your landlord cannot evict you for claiming</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#A3D64A] shrink-0 mt-0.5" />
                  <span>Independent RICS surveyor report arranged at £0 upfront cost</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-3">
                <div>
                  <a
                    href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 text-base font-bold text-white hover:underline tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#A3D64A]" />
                    Free Advice Line: {siteConfig.phone}
                  </a>
                  <div className="text-xs text-[#A3D64A] font-medium mt-0.5">
                    Open {siteConfig.hours}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-[#A3D64A] transition-colors cursor-pointer"
                >
                  How Section 11 &amp; Fees Work
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 w-full">
              <ClaimEligibilityForm variant="funnel" onSubmitted={onLeadSubmitted} />
            </div>
          </div>
        </div>
      </section>

      {/* Regulatory & Verified Trust Signals Strip (SRA, Google/Trustpilot, Outcomes, Hours) */}
      <TrustSignalsStrip onNavigate={onNavigate} />

      {/* Dedicated Problem-Type Landing Page Cards */}
      <section className="py-14 sm:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#4F7810]">{cmsContent.homeClaimsEyebrow}</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
                {cmsContent.homeClaimsHeadline}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
                {cmsContent.homeClaimsSubheadline}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('claims')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E2B8C] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              View all claim guides
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-6">
            {photoIssues.map((issue) => {
              const targetPage = PROBLEM_ROUTE_BY_ISSUE_ID[issue.id] || 'claims';
              return (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => onNavigate(targetPage, issue.id)}
                  className="group text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#2E2B8C]/50 transition-all cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <ResilientImage
                      src={issue.image!}
                      alt={issue.imageAlt || issue.label}
                      fallbackTitle={issue.label}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-[#2E2B8C] group-hover:text-[#4F7810] transition-colors">
                        {issue.label}
                      </h3>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{issue.summary}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E2B8C]">
                      Open {issue.shortLabel} claims page
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid md:grid-cols-2 gap-6">
            {additionalIssues.map((issue) => {
              const targetPage = PROBLEM_ROUTE_BY_ISSUE_ID[issue.id] || 'claims';
              return (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => onNavigate(targetPage, issue.id)}
                  className="text-left bg-white border border-slate-200 rounded-2xl p-6 hover:border-[#2E2B8C]/50 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="text-lg font-bold text-[#2E2B8C]">{issue.label}</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{issue.summary}</p>
                    <p className="text-xs font-medium text-[#4F7810] mt-2">{issue.legalBasis}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[#2E2B8C] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive "What Could I Claim?" Compensation Calculator */}
      <ClaimCalculator onStartClaim={(page, issueId) => onNavigate(page, issueId)} />

      {/* Independent Surveyor & 4-Step Process Spotlight */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                <ResilientImage
                  src={IMAGES.surveyorInspection}
                  alt="Independent RICS surveyor testing wall moisture levels during a UK housing disrepair inspection"
                  fallbackTitle="Independent RICS Surveyor Report"
                />
              </div>
              <div className="mt-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                <strong className="text-[#2E2B8C]">Independent Evidence Matters:</strong>{' '}
                {cmsContent.surveyorNote}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-sm font-semibold text-[#4F7810]">{cmsContent.homeProcessEyebrow}</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
                  {cmsContent.homeProcessHeadline}
                </h2>
              </div>

              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {LEGAL_PROCESS_STEPS.map((step) => (
                  <div key={step.number} className="py-4 flex items-start gap-4">
                    <span className="text-base font-bold text-[#679917] tabular-nums shrink-0 pt-0.5">
                      {step.number}.
                    </span>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-[#2E2B8C] text-base">{step.title}</h3>
                        <span className="text-xs font-medium text-slate-500">{step.timeframe}</span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('check-eligibility')}
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
                >
                  Free Check In 2 Minutes
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="px-5 py-3 text-sm font-semibold text-[#2E2B8C] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  Read Full Section 11 Guide
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Case Results & Google / Trustpilot Reviews */}
      <section className="relative py-14 sm:py-20 bg-[#F8FAFC] border-t border-slate-200 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <ResilientImage
            src={IMAGES.ukHomes}
            alt=""
            className="w-full h-full object-cover opacity-[0.06]"
          />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#4F7810]">{cmsContent.homeTestimonialsEyebrow}</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
                {cmsContent.homeTestimonialsHeadline}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <div className="flex text-[#679917]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <span className="tabular-nums">4.9/5 Google &amp; Trustpilot</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('testimonials')}
                className="text-sm font-semibold text-[#2E2B8C] hover:underline cursor-pointer"
              >
                All Case Results →
              </button>
            </div>
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-6">
            {featuredTestimonials.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500">{item.landlordContext}</div>
                  <h3 className="text-base font-bold text-[#2E2B8C] mt-2">{item.issue}</h3>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">“{item.quote}”</p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 space-y-1.5">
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

      {/* Transparent No Win No Fee, Success Fee & ATE Insurance Section */}
      <FeeTransparencySection onNavigate={onNavigate} />

      {/* UK Tenants Advocacy Banner */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-12 gap-8 items-center bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden">
            <div className="lg:col-span-6 p-6 sm:p-10 space-y-4">
              <p className="text-sm font-semibold text-[#4F7810]">{cmsContent.homeAdvocacyEyebrow}</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C]">
                {cmsContent.aboutHeadline}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {cmsContent.aboutBody}
              </p>
              <ul className="space-y-2 text-sm text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#679917] shrink-0" />
                  Your landlord cannot evict you for claiming
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#679917] shrink-0" />
                  Open {siteConfig.hours} on {siteConfig.phone}
                </li>
              </ul>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('check-eligibility')}
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
                >
                  Free Check In 2 Minutes
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="px-5 py-3 text-sm font-semibold text-[#2E2B8C] border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  Request Legal Callback
                </button>
              </div>
            </div>
            <div className="lg:col-span-6 h-64 sm:h-80 lg:h-full">
              <ResilientImage
                src={IMAGES.ukHomes}
                alt="Traditional British red-brick terraced council and housing association properties"
                fallbackTitle="UK Council & Housing Association Properties"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
