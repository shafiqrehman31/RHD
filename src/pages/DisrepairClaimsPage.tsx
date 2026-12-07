import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Scale } from 'lucide-react';
import {
  IMAGES,
  PROBLEM_ROUTE_BY_ISSUE_ID,
  type PageRoute,
} from '../data/disrepairData';
import { ResilientImage } from '../components/ResilientImage';
import { PropertyDisrepairDiagram } from '../components/PropertyDisrepairDiagram';
import { ClaimCalculator } from '../components/ClaimCalculator';
import { FeeTransparencySection } from '../components/FeeTransparencySection';
import { useSite } from '../context/SiteContext';

interface DisrepairClaimsPageProps {
  initialIssueId?: string | null;
  onNavigate: (page: PageRoute, issueId?: string) => void;
}

export const DisrepairClaimsPage: React.FC<DisrepairClaimsPageProps> = ({
  initialIssueId = null,
  onNavigate,
}) => {
  const { cmsContent, disrepairIssues } = useSite();
  const [selectedId, setSelectedId] = useState<string>(initialIssueId || disrepairIssues[0].id);

  useEffect(() => {
    if (initialIssueId && disrepairIssues.some((i) => i.id === initialIssueId)) {
      setSelectedId(initialIssueId);
    }
  }, [initialIssueId, disrepairIssues]);

  const activeIssue = disrepairIssues.find((i) => i.id === selectedId) ?? disrepairIssues[0];
  const dedicatedRoute = PROBLEM_ROUTE_BY_ISSUE_ID[activeIssue.id] || 'claims';

  return (
    <div>
      <section className="relative overflow-hidden py-12 sm:py-16 bg-[#2E2B8C] text-white">
        <div className="absolute inset-0 pointer-events-none">
          <ResilientImage
            src={IMAGES.ukHomes}
            alt=""
            className="w-full h-full object-cover opacity-20"
          />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-sm font-semibold text-[#A3D64A]">
            {cmsContent.claimsTagline}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold mt-2 max-w-3xl">
            {cmsContent.claimsHeadline}
          </h1>
          <p className="text-base mt-3 max-w-2xl leading-relaxed text-white/85">
            {cmsContent.claimsSubheadline}
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 border-b border-slate-200 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap gap-2 pb-8 border-b border-slate-200" role="tablist" aria-label="Disrepair Categories">
            {disrepairIssues.map((issue) => {
              const active = issue.id === activeIssue.id;
              return (
                <button
                  key={issue.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(issue.id)}
                  className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#2E2B8C] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-[#2E2B8C]/50'
                  }`}
                >
                  {issue.label}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-5">
              <div className="overflow-hidden border border-slate-200 rounded-2xl aspect-[4/3] bg-white">
                <ResilientImage
                  src={activeIssue.image!}
                  alt={activeIssue.imageAlt || activeIssue.label}
                  fallbackTitle={activeIssue.label}
                />
              </div>
              <div className="mt-4 bg-white border border-slate-200 rounded-2xl p-4 flex items-start gap-3">
                <Scale className="w-5 h-5 text-[#2E2B8C] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-slate-600">
                  <span className="font-semibold text-[#2E2B8C] block">Statutory Obligation</span>
                  {activeIssue.legalBasis}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C]">{activeIssue.label}</h2>
                <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                  {activeIssue.detailedGuide}
                </p>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3">
                  Common Qualifying Signs in Your Property
                </h3>
                <ul className="space-y-2.5">
                  {activeIssue.symptoms.map((sym) => (
                    <li key={sym} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-[#679917] shrink-0 mt-0.5" />
                      <span>{sym}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate(dedicatedRoute, activeIssue.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#2E2B8C] border border-[#2E2B8C]/30 hover:bg-[#EEF2FF] rounded-lg transition-colors cursor-pointer"
                >
                  View Dedicated {activeIssue.shortLabel} Page
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('check-eligibility', activeIssue.id)}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
                >
                  Check Eligibility for {activeIssue.shortLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ClaimCalculator
        defaultIssueId={activeIssue.id}
        onStartClaim={(page, id) => onNavigate(page, id)}
      />

      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-sm font-semibold text-[#4F7810]">{cmsContent.claimsDiagramEyebrow}</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
              {cmsContent.claimsDiagramHeadline}
            </h2>
          </div>
          <div className="border border-slate-200 rounded-2xl p-5 sm:p-8 bg-[#F8FAFC]">
            <PropertyDisrepairDiagram />
          </div>
        </div>
      </section>

      <FeeTransparencySection onNavigate={onNavigate} />
    </div>
  );
};
