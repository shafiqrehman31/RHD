import React, { useEffect } from 'react';
import { ArrowRight, CheckCircle2, Clock, Lock, MailCheck, Phone, ShieldCheck } from 'lucide-react';
import { IMAGES, type PageRoute } from '../data/disrepairData';
import { ResilientImage } from '../components/ResilientImage';
import { useSite } from '../context/SiteContext';

export interface ThankYouSummary {
  referenceId: string;
  fullName: string;
  phone: string;
  email: string;
  landlordType: string;
  repairIssues: string[];
  firstReported: string;
  emailNotificationStatus: 'sent' | 'preview_logged' | 'failed';
}

export const THANK_YOU_STORAGE_KEY = 'rhd_last_submission';

interface ThankYouPageProps {
  submission: ThankYouSummary | null;
  onNavigate: (page: PageRoute) => void;
}

export const ThankYouPage: React.FC<ThankYouPageProps> = ({ submission, onNavigate }) => {
  const { siteConfig } = useSite();
  const sraId = (siteConfig.sraNumber || '658942').trim();

  let activeSubmission = submission;
  if (!activeSubmission) {
    try {
      const cached = sessionStorage.getItem(THANK_YOU_STORAGE_KEY);
      if (cached) {
        activeSubmission = JSON.parse(cached) as ThankYouSummary;
      }
    } catch {
      // Ignore storage read issues
    }
  }

  useEffect(() => {
    const win = window as Window & { dataLayer?: Record<string, unknown>[] };
    if (Array.isArray(win.dataLayer) && activeSubmission?.referenceId) {
      win.dataLayer.push({
        event: 'housing_disrepair_lead_conversion',
        referenceId: activeSubmission.referenceId,
        landlordType: activeSubmission.landlordType,
        repairIssues: activeSubmission.repairIssues,
      });
    }
  }, [activeSubmission?.referenceId, activeSubmission?.landlordType, activeSubmission?.repairIssues]);

  const firstName = activeSubmission?.fullName ? activeSubmission.fullName.split(' ')[0] : 'Tenant';

  return (
    <section className="relative overflow-hidden py-12 sm:py-16 bg-[#F4F6FB] min-h-[calc(100vh-140px)]">
      <div className="absolute inset-0 pointer-events-none">
        <ResilientImage
          src={IMAGES.ukHomes}
          alt=""
          className="w-full h-full object-cover opacity-[0.06]"
        />
      </div>

      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#679917]/15 text-[#4F7810] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#4F7810]">
                Claim Assessment Received · Free No Win No Fee Review
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#2E2B8C] mt-1">
                Thank you, {firstName}. Your check is underway.
              </h1>
              {activeSubmission?.referenceId && (
                <p className="text-sm text-slate-600 mt-1.5">
                  Reference Number:{' '}
                  <strong className="text-slate-900 tabular-nums">{activeSubmission.referenceId}</strong>
                </p>
              )}
            </div>
          </div>

          {activeSubmission ? (
            <>
              <div className="p-4 rounded-xl bg-[#EEF2FF] border border-[#2E2B8C]/15 flex items-center gap-3 text-xs sm:text-sm text-[#2E2B8C]">
                <MailCheck className="w-5 h-5 text-[#679917] shrink-0" />
                <span>
                  {activeSubmission.emailNotificationStatus === 'sent'
                    ? `An instant confirmation email with your reference has been sent to ${activeSubmission.email}.`
                    : `Your written confirmation for ${activeSubmission.email} has been logged with our Manchester legal team.`}
                </span>
              </div>

              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-2.5 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-slate-500">Landlord Type</span>
                  <span className="font-semibold text-slate-900">{activeSubmission.landlordType}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-slate-500">Reported Issues</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {activeSubmission.repairIssues.join(', ')}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-slate-500">Reported Status</span>
                  <span className="font-semibold text-slate-900">{activeSubmission.firstReported}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-slate-500">Callback Number</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{activeSubmission.phone}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-xl bg-[#EEF2FF] border border-[#2E2B8C]/15 text-sm text-[#2E2B8C]">
              Thank you for contacting {siteConfig.websiteName}. A specialist housing disrepair advisor will review your enquiry and call you shortly.
            </div>
          )}

          <div className="space-y-3 pt-2">
            <h2 className="text-base sm:text-lg font-bold text-[#2E2B8C]">What happens next?</h2>
            <div className="grid sm:grid-cols-3 gap-4 text-xs sm:text-sm">
              <div className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-1">
                <div className="font-bold text-[#4F7810] tabular-nums">01. Same-Day Call</div>
                <p className="text-slate-600 leading-relaxed">
                  An advisor calls you within 2 working hours ({siteConfig.hours}) to verify your repair history.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-1">
                <div className="font-bold text-[#4F7810] tabular-nums">02. Free Survey</div>
                <p className="text-slate-600 leading-relaxed">
                  We arrange an independent RICS surveyor inspection of your home at £0 upfront cost.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-1">
                <div className="font-bold text-[#4F7810] tabular-nums">03. Repairs &amp; Claim</div>
                <p className="text-slate-600 leading-relaxed">
                  We serve formal Section 11 notice compelling permanent repairs and financial compensation.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#2E2B8C] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#A3D64A]">
                Need urgent advice right now?
              </div>
              <a
                href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 text-lg font-bold hover:underline tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#A3D64A]" />
                {siteConfig.phone}
              </a>
              <div className="flex items-center gap-1.5 text-xs text-white/80">
                <Clock className="w-3.5 h-3.5 text-[#A3D64A]" />
                <span>{siteConfig.hours}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer shrink-0"
            >
              Return to Homepage
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#679917]" />
              Your landlord cannot evict you for claiming
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Lock className="w-3.5 h-3.5 text-[#2E2B8C]" />
              SRA Regulated Panel · No. {sraId}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
