import React from 'react';
import { Award, Clock, Phone, Scale, Star } from 'lucide-react';
import { type PageRoute } from '../data/disrepairData';
import { useSite } from '../context/SiteContext';

interface TrustSignalsStripProps {
  onNavigate?: (page: PageRoute) => void;
}

export const TrustSignalsStrip: React.FC<TrustSignalsStripProps> = ({ onNavigate }) => {
  const { siteConfig, testimonials } = useSite();
  const sraId = (siteConfig.sraNumber || '658942').trim();
  const topOutcome = testimonials[0];

  return (
    <section
      aria-label="Regulatory credentials and verified tenant trust signals"
      className="bg-white border-b border-slate-200"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 grid sm:grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="pt-2 sm:pt-0 sm:pr-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#2E2B8C]/8 text-[#2E2B8C] flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#2E2B8C] tabular-nums">
              SRA Regulated Panel · No. {sraId}
            </div>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Solicitors Regulation Authority authorised UK housing litigation specialists.
            </p>
          </div>
        </div>

        <div className="pt-4 sm:pt-0 sm:px-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#679917]/12 text-[#4F7810] flex items-center justify-center shrink-0">
            <Star className="w-5 h-5 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-[#2E2B8C] tabular-nums">4.9 / 5</span>
              <span className="text-xs font-semibold text-[#4F7810]">Excellent</span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Verified across 1,420+ Google &amp; Trustpilot tenant reviews.
            </p>
          </div>
        </div>

        <div className="pt-4 lg:pt-0 sm:pr-5 lg:px-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#679917]/12 text-[#4F7810] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#2E2B8C] tabular-nums">
              £4.2M+ Won · e.g. {topOutcome ? topOutcome.compensation.replace(' awarded', '') : '£4,850'}
            </div>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Real repairs forced &amp; compensation paid.{' '}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('testimonials')}
                  className="text-[#2E2B8C] font-semibold hover:underline cursor-pointer"
                >
                  View case results
                </button>
              )}
            </p>
          </div>
        </div>

        <div className="pt-4 lg:pt-0 sm:pl-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#2E2B8C] text-white flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <a
              href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
              className="text-sm font-bold text-[#2E2B8C] hover:underline tabular-nums block"
            >
              {siteConfig.phone}
            </a>
            <div className="flex items-center gap-1 text-xs font-medium text-slate-700 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-[#679917] shrink-0" />
              <span>{siteConfig.hours}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
