import React from 'react';
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { IMAGES, type PageRoute } from '../data/disrepairData';
import { ResilientImage } from '../components/ResilientImage';
import { useSite } from '../context/SiteContext';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const { siteConfig, cmsContent } = useSite();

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
            {cmsContent.aboutTagline}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold mt-2 max-w-3xl">
            {cmsContent.aboutHeroHeadline}
          </h1>
          <p className="text-base mt-3 max-w-2xl leading-relaxed text-white/85">
            {cmsContent.aboutHeroSubheadline}
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-sm font-semibold text-[#4F7810]">Our Legal Mission</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C]">
              {cmsContent.aboutHeadline}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {cmsContent.aboutBody}
            </p>
            <div className="pt-2 space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#679917] shrink-0" />
                <span>Specialist focus on Council &amp; Housing Association tenancies</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#679917] shrink-0" />
                <span>Nationwide panel of independent RICS-accredited housing surveyors</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#679917] shrink-0" />
                <span>Head Office: {siteConfig.address}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden border border-slate-200 rounded-2xl aspect-[16/10]">
              <ResilientImage
                src={IMAGES.ukHomes}
                alt="British terraced social housing street protected under UK housing disrepair law"
                fallbackTitle="UK Housing Advocacy"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-[#679917]" />
              <h3 className="text-lg font-bold text-[#2E2B8C]">Zero Upfront Financial Risk</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every qualifying claim is handled under a transparent No Win No Fee agreement so cost never blocks access to justice.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-[#2E2B8C]" />
              <h3 className="text-lg font-bold text-[#2E2B8C]">Repairs Come First</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Our primary objective is always forcing your landlord to complete thorough, permanent repairs—alongside claiming compensation.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-[#679917]" />
              <h3 className="text-lg font-bold text-[#2E2B8C]">Protected Tenancy Rights</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                We explain every protection clearly so you proceed with confidence that your tenancy remains secure.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('check-eligibility')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer"
            >
              Start Free Eligibility Check
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-6 py-3 text-sm font-semibold text-[#2E2B8C] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Contact Our Legal Team
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
