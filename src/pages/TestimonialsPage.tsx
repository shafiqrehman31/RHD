import React, { useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { IMAGES, type PageRoute } from '../data/disrepairData';
import { ResilientImage } from '../components/ResilientImage';
import { useSite } from '../context/SiteContext';

interface TestimonialsPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const TestimonialsPage: React.FC<TestimonialsPageProps> = ({ onNavigate }) => {
  const { siteConfig, cmsContent, testimonials } = useSite();
  const [filter, setFilter] = useState<'all' | 'council' | 'housing_association'>('all');

  const filtered =
    filter === 'all'
      ? testimonials
      : testimonials.filter((item) => item.landlordType === filter);

  return (
    <div>
      <section className="py-12 sm:py-16 bg-[#2E2B8C] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-sm font-semibold text-[#A3D64A]">
              {cmsContent.testimonialsTagline}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold">
              {cmsContent.testimonialsHeadline}
            </h1>
            <p className="text-base leading-relaxed max-w-2xl text-white/85">
              {cmsContent.testimonialsSubheadline}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="overflow-hidden border border-white/15 rounded-2xl aspect-[16/9]">
              <ResilientImage
                src={IMAGES.heroSolicitor}
                alt={`${siteConfig.websiteName} legal specialist reviewing case outcome with tenant`}
                fallbackTitle="Client Consultation"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-slate-200">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'all' ? 'bg-white text-[#2E2B8C] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Tenants ({testimonials.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('council')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'council' ? 'bg-white text-[#2E2B8C] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Council Tenants
              </button>
              <button
                type="button"
                onClick={() => setFilter('housing_association')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'housing_association' ? 'bg-white text-[#2E2B8C] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Housing Association
              </button>
            </div>

            <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <div className="flex text-[#679917]">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <span>4.9/5 Verified Tenant Feedback</span>
            </div>
          </div>

          <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <article key={item.id} className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <span className="text-xs font-medium text-slate-500">{item.location}</span>
                    <span className="text-sm font-bold text-[#4F7810] tabular-nums">{item.compensation}</span>
                  </div>
                  <h2 className="text-base font-bold text-[#2E2B8C] mt-4">{item.issue}</h2>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">“{item.quote}”</p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 space-y-1 text-xs text-slate-500">
                  <div className="font-semibold text-slate-900 text-sm">{item.name}</div>
                  <div>{item.landlordContext}</div>
                  <div className="text-[#4F7810] font-medium pt-0.5">{item.repairOutcome}</div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-12 bg-[#2E2B8C] text-white rounded-2xl p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold">
                {cmsContent.testimonialsCtaHeadline}
              </h3>
              <p className="text-sm text-white/80 mt-1">
                {cmsContent.testimonialsCtaSubheadline}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('check-eligibility')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Check Eligibility Free
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
