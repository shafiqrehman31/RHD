import React from 'react';
import { Clock, Lock, Phone, ShieldCheck } from 'lucide-react';
import { IMAGES } from '../data/disrepairData';
import { ClaimEligibilityForm } from '../components/ClaimEligibilityForm';
import { ResilientImage } from '../components/ResilientImage';
import { useSite } from '../context/SiteContext';
import type { ThankYouSummary } from './ThankYouPage';

interface EligibilityPageProps {
  preselectedIssue?: string | null;
  onLeadSubmitted: (summary: ThankYouSummary) => void;
}

export const EligibilityPage: React.FC<EligibilityPageProps> = ({
  preselectedIssue = null,
  onLeadSubmitted,
}) => {
  const { siteConfig, cmsContent } = useSite();
  const sraId = (siteConfig.sraNumber || '658942').trim();

  return (
    <section className="relative overflow-hidden py-10 sm:py-16 min-h-[calc(100vh-140px)] bg-[#F4F6FB]">
      <div className="absolute inset-0 pointer-events-none">
        <ResilientImage
          src={IMAGES.ukHomes}
          alt=""
          className="w-full h-full object-cover opacity-[0.07]"
        />
      </div>
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <p className="text-xs sm:text-sm font-semibold text-[#4F7810]">
            Free Check In 2 Minutes · Your Landlord Cannot Evict You For Claiming
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#2E2B8C] mt-2">
            {cmsContent.eligibilityHeadline}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
            {cmsContent.eligibilitySubheadline}
          </p>
        </div>

        <ClaimEligibilityForm
          variant="portal"
          preselectedIssue={preselectedIssue}
          onSubmitted={onLeadSubmitted}
        />

        <div className="mt-8 grid sm:grid-cols-3 gap-4 text-xs sm:text-sm text-slate-600">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#679917] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#2E2B8C]">Free Check In 2 Minutes</div>
              <div className="mt-0.5">Quick 4-step quiz with same-day specialist callback.</div>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#679917] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#2E2B8C]">Zero Eviction Risk</div>
              <div className="mt-0.5">Your landlord cannot lawfully evict you for claiming repairs.</div>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#2E2B8C] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#2E2B8C] tabular-nums">SRA No. {sraId}</div>
              <div className="mt-0.5">No Win No Fee protection. We never notify landlords without consent.</div>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-xs sm:text-sm text-slate-600">
          Prefer to speak directly? Call{' '}
          <a
            href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-1 font-bold text-[#2E2B8C] hover:underline tabular-nums"
          >
            <Phone className="w-3.5 h-3.5 text-[#679917]" />
            {siteConfig.phone}
          </a>{' '}
          ({siteConfig.hours})
        </div>
      </div>
    </section>
  );
};
