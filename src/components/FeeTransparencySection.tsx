import React from 'react';
import { ArrowRight, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { type PageRoute } from '../data/disrepairData';
import { useSite } from '../context/SiteContext';

interface FeeTransparencySectionProps {
  onNavigate: (page: PageRoute) => void;
}

export const FeeTransparencySection: React.FC<FeeTransparencySectionProps> = ({ onNavigate }) => {
  const { siteConfig } = useSite();
  const sraId = (siteConfig.sraNumber || '658942').trim();

  return (
    <section className="py-14 sm:py-20 bg-white border-t border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-[#4F7810]">
            Transparent Conditional Fee Agreement · SRA Regulated Panel (No. {sraId})
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
            How Our No Win No Fee &amp; Cost Protection Works
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
            No hidden charges, no upfront survey bills, and full transparency before you sign. Below is exactly how legal fees, After The Event (ATE) insurance, and compensation deductions work.
          </p>
        </div>

        <div className="mt-8 grid lg:grid-cols-3 gap-6">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide text-[#4F7810]">
              01 · Zero Upfront Payment
            </div>
            <h3 className="text-lg font-bold text-[#2E2B8C]">
              £0 To Start · £0 If Unsuccessful
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              You pay nothing upfront for your 2-minute eligibility assessment, legal advice, RICS housing surveyor inspection, or formal Pre-Action notice. If your claim does not succeed, you pay £0—provided you co-operate honestly with your solicitor.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide text-[#4F7810]">
              02 · Clear Success Fee Cap
            </div>
            <h3 className="text-lg font-bold text-[#2E2B8C]">
              Capped 25%–35% Deduction On Win
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              When your claim succeeds, your landlord pays the majority of base legal costs. An agreed success fee—capped between <strong className="text-slate-900">25% and 35% (inclusive of VAT)</strong> depending on settlement stage—is deducted only from your compensation.
            </p>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-200 tabular-nums">
              Example: On a £4,000 award at a 25% cap, you keep £3,000 compensation plus 100% of landlord-funded repairs.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide text-[#4F7810]">
              03 · ATE Legal Expenses Insurance
            </div>
            <h3 className="text-lg font-bold text-[#2E2B8C]">
              Protected Against Landlord Costs
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              If your claim requires court proceedings, an After The Event (ATE) legal expenses policy protects you from paying the landlord’s legal fees if the case loses. <strong className="text-slate-900">There is £0 ATE cost if you lose</strong>; if you win, the policy premium is deducted transparently from your settlement.
            </p>
          </div>
        </div>

        <div className="mt-8 bg-[#2E2B8C] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A3D64A]">
              <ShieldCheck className="w-4 h-4" />
              <span>14-Day Cooling-Off Period · Full Fee Breakdown In Writing</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold">
              What is taken from your compensation is confirmed before you sign
            </h3>
            <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs sm:text-sm text-white/85 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#A3D64A] shrink-0" />
                No deduction from repair work value
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#A3D64A] shrink-0" />
                No win, no fee protection
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('check-eligibility')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Free Check In 2 Minutes
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
