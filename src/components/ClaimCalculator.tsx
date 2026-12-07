import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calculator, Check, ShieldCheck } from 'lucide-react';
import {
  PROBLEM_LANDING_META,
  type PageRoute,
  type ProblemPageRoute,
} from '../data/disrepairData';
import { useSite } from '../context/SiteContext';

interface ClaimCalculatorProps {
  defaultIssueId?: string;
  onStartClaim: (page: PageRoute, issueId?: string) => void;
}

const DURATION_OPTIONS = [
  { id: '6m', label: '3 – 6 months', months: 5 },
  { id: '12m', label: '6 – 12 months', months: 9 },
  { id: '24m', label: '1 – 2 years', months: 18 },
  { id: '36m', label: 'Over 2 years', months: 30 },
];

export const ClaimCalculator: React.FC<ClaimCalculatorProps> = ({
  defaultIssueId = 'damp_mould',
  onStartClaim,
}) => {
  const { disrepairIssues } = useSite();
  const [selectedIssues, setSelectedIssues] = useState<string[]>([defaultIssueId]);
  const [monthlyRent, setMonthlyRent] = useState<number>(650);
  const [durationId, setDurationId] = useState<string>('12m');
  const [multipleRooms, setMultipleRooms] = useState<boolean>(true);
  const [damagedBelongings, setDamagedBelongings] = useState<boolean>(true);
  const [healthImpact, setHealthImpact] = useState<boolean>(false);

  useEffect(() => {
    setSelectedIssues([defaultIssueId]);
  }, [defaultIssueId]);

  const toggleIssue = (id: string) => {
    setSelectedIssues((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const estimate = useMemo(() => {
    const dur = DURATION_OPTIONS.find((d) => d.id === durationId) ?? DURATION_OPTIONS[1];
    const metas = Object.values(PROBLEM_LANDING_META);

    // Base rent diminution factor based on primary + secondary disrepair types
    let lowRate = 0.22;
    let highRate = 0.38;
    let belongingsBase = 500;

    const matchingMetas = metas.filter((m) => selectedIssues.includes(m.issueId));
    if (matchingMetas.length > 0) {
      lowRate = Math.max(...matchingMetas.map((m) => m.diminutionLow));
      highRate = Math.max(...matchingMetas.map((m) => m.diminutionHigh));
      belongingsBase = Math.max(...matchingMetas.map((m) => m.typicalBelongingsAllowance));
    }

    const extraIssuesBoost = Math.min(0.1, (selectedIssues.length - 1) * 0.04);
    const roomsBoost = multipleRooms ? 0.06 : 0;
    const effectiveLow = Math.min(0.45, lowRate + extraIssuesBoost * 0.6 + (multipleRooms ? 0.03 : 0));
    const effectiveHigh = Math.min(0.55, highRate + extraIssuesBoost + roomsBoost);

    const rentInconvenienceLow = monthlyRent * dur.months * effectiveLow;
    const rentInconvenienceHigh = monthlyRent * dur.months * effectiveHigh;

    const specialLow = damagedBelongings ? belongingsBase * 0.65 : 0;
    const specialHigh = damagedBelongings ? belongingsBase * 1.4 : 0;

    const healthLow = healthImpact ? 450 : 0;
    const healthHigh = healthImpact ? 1200 : 0;

    const rawLow = Math.max(950, Math.round((rentInconvenienceLow + specialLow + healthLow) / 50) * 50);
    const rawHigh = Math.max(rawLow + 750, Math.round((rentInconvenienceHigh + specialHigh + healthHigh) / 50) * 50);

    return {
      low: rawLow,
      high: rawHigh,
      months: dur.months,
      abatementLowPct: Math.round(effectiveLow * 100),
      abatementHighPct: Math.round(effectiveHigh * 100),
    };
  }, [selectedIssues, monthlyRent, durationId, multipleRooms, damagedBelongings, healthImpact]);

  const primaryIssue = selectedIssues[0] || defaultIssueId;

  return (
    <section
      id="claim-calculator"
      aria-label="What could I claim compensation calculator"
      className="py-14 sm:py-20 bg-[#F8FAFC] border-t border-b border-slate-200"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-8">
          <p className="text-sm font-semibold text-[#4F7810]">
            Instant Section 11 Estimate · Rent Diminution Guide
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
            What Could I Claim? Compensation Calculator
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            Housing disrepair compensation is typically calculated as a percentage reduction of your rent during the period repairs were delayed, plus damaged belongings.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#2E2B8C] mb-2.5">
                1. Which repair problems affect your home?
              </label>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {disrepairIssues.map((issue) => {
                  const active = selectedIssues.includes(issue.id);
                  return (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => toggleIssue(issue.id)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#679917] bg-[#679917]/10 text-[#2E2B8C] font-semibold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="truncate">{issue.shortLabel}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#679917] text-white' : 'border border-slate-300'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label htmlFor="calc-monthly-rent" className="text-xs sm:text-sm font-bold text-[#2E2B8C]">
                  2. Approximate monthly rent
                </label>
                <span className="text-base font-bold text-[#2E2B8C] tabular-nums">
                  £{monthlyRent}/month <span className="text-xs font-normal text-slate-500">(~£{Math.round((monthlyRent * 12) / 52)}/wk)</span>
                </span>
              </div>
              <input
                id="calc-monthly-rent"
                type="range"
                min={300}
                max={1800}
                step={25}
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="w-full accent-[#679917] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-500 tabular-nums mt-1">
                <span>£300/mo</span>
                <span>£900/mo</span>
                <span>£1,800/mo</span>
              </div>
            </div>

            <div>
              <span className="block text-xs sm:text-sm font-bold text-[#2E2B8C] mb-2.5">
                3. How long has the disrepair gone unresolved after reporting?
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DURATION_OPTIONS.map((opt) => {
                  const active = durationId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDurationId(opt.id)}
                      className={`px-3 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2E2B8C] text-white border-[#2E2B8C]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-[#2E2B8C]/40'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs sm:text-sm font-bold text-[#2E2B8C] mb-2.5">
                4. Additional impact factors
              </span>
              <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={multipleRooms}
                    onChange={(e) => setMultipleRooms(e.target.checked)}
                    className="rounded border-slate-300 text-[#679917] focus:ring-[#679917]"
                  />
                  <span className="font-medium text-slate-700">2+ rooms affected</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={damagedBelongings}
                    onChange={(e) => setDamagedBelongings(e.target.checked)}
                    className="rounded border-slate-300 text-[#679917] focus:ring-[#679917]"
                  />
                  <span className="font-medium text-slate-700">Damaged belongings</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={healthImpact}
                    onChange={(e) => setHealthImpact(e.target.checked)}
                    className="rounded border-slate-300 text-[#679917] focus:ring-[#679917]"
                  />
                  <span className="font-medium text-slate-700">Health / asthma impact</span>
                </label>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#2E2B8C] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A3D64A]">
                <Calculator className="w-4 h-4" />
                <span>Estimated Claim Value</span>
              </div>

              <div>
                <div className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight">
                  £{estimate.low.toLocaleString()} – £{estimate.high.toLocaleString()}
                </div>
                <p className="text-xs sm:text-sm text-white/80 mt-1.5">
                  Plus a legally binding court or pre-action order forcing your landlord to complete all repairs at £0 cost to you.
                </p>
              </div>

              <div className="pt-4 border-t border-white/15 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-white/75">Typical Rent Abatement Band</span>
                  <span className="font-semibold tabular-nums">
                    {estimate.abatementLowPct}% – {estimate.abatementHighPct}% of rent
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-white/75">Landlord-Funded Repairs</span>
                  <span className="font-semibold text-[#A3D64A]">Included (£0 upfront)</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-white/75">Tenancy Eviction Protection</span>
                  <span className="font-semibold">Protected under law</span>
                </div>
              </div>
            </div>

            <div className="pt-6 space-y-3">
              <button
                type="button"
                onClick={() => onStartClaim('check-eligibility' as ProblemPageRoute | PageRoute, primaryIssue)}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-xl transition-colors cursor-pointer"
              >
                <span>Check Eligibility In 2 Minutes</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-[11px] text-white/70 leading-relaxed flex items-start gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#A3D64A] shrink-0 mt-0.5" />
                <span>
                  Illustrative estimate only. Final awards depend on RICS surveyor findings, rent history, and tenancy duration.
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
