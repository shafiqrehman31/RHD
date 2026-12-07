import React, { useState } from 'react';
import { ArrowRight, ChevronDown, FileCheck2, Gavel, ShieldCheck } from 'lucide-react';
import { IMAGES, LEGAL_PROCESS_STEPS, type PageRoute } from '../data/disrepairData';
import { ResilientImage } from '../components/ResilientImage';
import { FeeTransparencySection } from '../components/FeeTransparencySection';
import { useSite } from '../context/SiteContext';

interface HowItWorksPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({ onNavigate }) => {
  const { cmsContent, faqs } = useSite();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div>
      <section className="relative overflow-hidden py-12 sm:py-16 bg-[#2E2B8C] text-white">
        <div className="absolute inset-0 pointer-events-none">
          <ResilientImage
            src={IMAGES.surveyorInspection}
            alt=""
            className="w-full h-full object-cover opacity-20"
          />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-sm font-semibold text-[#A3D64A]">
            {cmsContent.howItWorksTagline}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold mt-2 max-w-3xl">
            {cmsContent.howItWorksHeadline}
          </h1>
          <p className="text-base mt-3 max-w-2xl leading-relaxed text-white/85">
            {cmsContent.howItWorksSubheadline}
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-slate-200 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {LEGAL_PROCESS_STEPS.map((step) => (
              <div key={step.number} className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#4F7810]">
                    <span className="text-xl font-bold tabular-nums">{step.number}.</span>
                    <span>{step.timeframe}</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#2E2B8C] mt-3">{step.title}</h2>
                  <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="overflow-hidden border border-slate-200 rounded-2xl aspect-[4/3]">
              <ResilientImage
                src={IMAGES.surveyorInspection}
                alt="Independent RICS surveyor using a damp moisture meter inside a tenant property"
                fallbackTitle="RICS Housing Inspection"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <p className="text-sm font-semibold text-[#4F7810]">Stage 02 In Detail</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C]">
              {cmsContent.howItWorksSurveyorHeadline}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {cmsContent.surveyorNote}
            </p>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 border border-slate-200 rounded-2xl bg-[#F8FAFC]">
                <div className="font-bold text-[#2E2B8C] text-sm">Schedule of Works</div>
                <p className="text-xs text-slate-600 mt-1">
                  Itemises every repair required to make your home safe and dry.
                </p>
              </div>
              <div className="p-4 border border-slate-200 rounded-2xl bg-[#F8FAFC]">
                <div className="font-bold text-[#2E2B8C] text-sm">£0 Surveyor Fee</div>
                <p className="text-xs text-slate-600 mt-1">
                  Covered under your No Win No Fee arrangement with no upfront cost.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-slate-200 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <Gavel className="w-6 h-6 text-[#2E2B8C]" />
            <h3 className="text-lg font-bold text-[#2E2B8C]">Section 11 Act 1985</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Requires landlords to keep structure, exterior, heating, water, and sanitation in proper repair.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <FileCheck2 className="w-6 h-6 text-[#679917]" />
            <h3 className="text-lg font-bold text-[#2E2B8C]">Fitness for Habitation 2018</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Empowers tenants when severe damp, black mould, or hazards make a property unsafe.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#2E2B8C]" />
            <h3 className="text-lg font-bold text-[#2E2B8C]">Awaab’s Law &amp; No Win No Fee</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Strict deadlines for hazardous mould backed by zero-upfront-cost legal representation.
            </p>
          </div>
        </div>
      </section>

      <FeeTransparencySection onNavigate={onNavigate} />

      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] text-center">
            {cmsContent.howItWorksFaqHeadline}
          </h2>
          <div className="mt-8 space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.id} className="border border-slate-200 rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-sm sm:text-base text-slate-900">
                      {faq.question}
                    </span>
                    <ChevronDown className={`w-5 h-5 text-[#2E2B8C] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-3 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => onNavigate('check-eligibility')}
              className="inline-flex items-center gap-2 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
            >
              Free Check In 2 Minutes
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
