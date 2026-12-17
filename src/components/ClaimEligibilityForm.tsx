import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  CloudRain,
  Droplets,
  Flame,
  Hammer,
  Home,
  Loader2,
  Lock,
  Phone,
  ShieldCheck,
  UserCheck,
  Zap,
} from 'lucide-react';
import {
  LANDLORD_OPTIONS,
  REPORT_DURATIONS,
  type LandlordOption,
} from '../data/disrepairData';
import { useSite } from '../context/SiteContext';
import { submitLeadAndNotify } from '../utils/leadSubmission';
import { THANK_YOU_STORAGE_KEY, type ThankYouSummary } from '../pages/ThankYouPage';

export interface ClaimEligibilityFormProps {
  variant?: 'funnel' | 'portal';
  preselectedLandlord?: LandlordOption['id'] | null;
  preselectedIssue?: string | null;
  onSubmitted?: (summary: ThankYouSummary) => void;
}

const ISSUE_ICONS: Record<string, React.ReactNode> = {
  damp_mould: <CloudRain className="w-5 h-5" />,
  active_leaks: <Droplets className="w-5 h-5" />,
  broken_heating: <Flame className="w-5 h-5" />,
  faulty_electrics: <Zap className="w-5 h-5" />,
  structural_damage: <Hammer className="w-5 h-5" />,
};

const LANDLORD_ICONS: Record<LandlordOption['id'], React.ReactNode> = {
  council: <Building2 className="w-5 h-5" />,
  housing_association: <Home className="w-5 h-5" />,
  private: <UserCheck className="w-5 h-5" />,
};

export const ClaimEligibilityForm: React.FC<ClaimEligibilityFormProps> = ({
  variant = 'funnel',
  preselectedLandlord = null,
  preselectedIssue = null,
  onSubmitted,
}) => {
  const { siteConfig, disrepairIssues } = useSite();
  // Short Quiz flow: Step 1 = Problem Type, Step 2 = Landlord Type, Step 3 = Reported Status, Step 4 = Phone & Contact
  const [step, setStep] = useState<number>(1);
  const [selectedIssues, setSelectedIssues] = useState<string[]>(
    preselectedIssue ? [preselectedIssue] : []
  );
  const [landlordType, setLandlordType] = useState<LandlordOption['id'] | null>(preselectedLandlord);
  const [reportDuration, setReportDuration] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [postcode, setPostcode] = useState('');
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [consent, setConsent] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedIssue) {
      setSelectedIssues([preselectedIssue]);
      setStep(1);
    }
  }, [preselectedIssue]);

  useEffect(() => {
    if (preselectedLandlord) {
      setLandlordType(preselectedLandlord);
    }
  }, [preselectedLandlord]);

  const toggleIssue = (id: string) => {
    setErrorMsg('');
    setSelectedIssues((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNextFromStep1 = () => {
    if (selectedIssues.length === 0) {
      setErrorMsg('Please select at least one repair problem affecting your home.');
      return;
    }
    setErrorMsg('');
    setStep(2);
  };

  const handleSelectLandlord = (id: LandlordOption['id']) => {
    setErrorMsg('');
    setLandlordType(id);
    setStep(3);
  };

  const handleSelectDuration = (id: string) => {
    setErrorMsg('');
    setReportDuration(id);
    setStep(4);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = fullName.trim();
    const cleanPhone = phone.replace(/\s+/g, '');
    const cleanEmail = email.trim();
    const cleanPostcode = postcode.trim() || 'UK';

    if (!/^(\+44|0)[0-9]{9,10}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid UK telephone or mobile number (e.g. 07700 900123).');
      return;
    }
    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address for your claim reference.');
      return;
    }
    if (!consent) {
      setErrorMsg('Please confirm permission for a specialist advisor to contact you.');
      return;
    }

    const landlordLabel = LANDLORD_OPTIONS.find((l) => l.id === landlordType)?.label || 'Local Council';
    const durationLabel = REPORT_DURATIONS.find((d) => d.id === reportDuration)?.label || 'Reported';
    const issueLabels = selectedIssues
      .map((id) => disrepairIssues.find((r) => r.id === id)?.shortLabel || id)
      .filter(Boolean);

    setSubmitting(true);
    try {
      const result = await submitLeadAndNotify({
        source: 'eligibility_form',
        fullName: cleanName,
        phone: phone.trim(),
        email: cleanEmail,
        postcode: cleanPostcode.toUpperCase(),
        landlordType: landlordLabel,
        repairIssues: issueLabels,
        firstReported: durationLabel,
        notes,
        siteConfig,
      });

      const summary: ThankYouSummary = {
        referenceId: result.referenceId,
        fullName: cleanName,
        phone: phone.trim(),
        email: cleanEmail,
        landlordType: landlordLabel,
        repairIssues: issueLabels,
        firstReported: durationLabel,
        emailNotificationStatus: result.emailNotificationStatus,
      };

      try {
        sessionStorage.setItem(THANK_YOU_STORAGE_KEY, JSON.stringify(summary));
      } catch {
        // Ignore storage errors
      }

      if (onSubmitted) {
        onSubmitted(summary);
      } else {
        window.history.pushState(null, '', '/thank-you');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? 'Could not save your assessment right now. Please try again or call 0800 048 9214.'
          : 'Submission error. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedLandlordObj = LANDLORD_OPTIONS.find((l) => l.id === landlordType);
  const selectedDurationObj = REPORT_DURATIONS.find((d) => d.id === reportDuration);
  const progressPercent = (step / 4) * 100;
  const isPortal = variant === 'portal';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/12 overflow-hidden">
      <div className="px-5 sm:px-7 py-5 bg-[#2E2B8C] text-white">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#A3D64A]">
              Free check in 2 minutes · Your landlord cannot evict you for claiming
            </p>
            <h3 className="text-lg sm:text-xl font-bold mt-0.5 leading-snug">
              {step === 1 && '1. What repair problem are you experiencing?'}
              {step === 2 && '2. Who is your landlord?'}
              {step === 3 && '3. Have you reported the repair to your landlord?'}
              {step === 4 && '4. Where should our legal team call you?'}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <span className="text-xs font-semibold tabular-nums text-white/90">
              Step {step} of 4
            </span>
          </div>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden bg-white/15 rounded-full">
          <div
            className="h-full bg-[#679917] transition-all duration-300 ease-out rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="p-5 sm:p-7">
        {step === 1 && (
          <div>
            <p className="text-sm text-slate-600 mb-3.5">
              Tap one or more issues in your home to start your quick claim quiz.
            </p>

            <div className={`grid gap-2.5 ${isPortal ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
              {disrepairIssues.map((issue) => {
                const checked = selectedIssues.includes(issue.id);
                return (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => toggleIssue(issue.id)}
                    className={`w-full text-left p-3.5 border rounded-xl transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer min-h-[54px] ${
                      checked
                        ? 'border-[#679917] bg-[#679917]/8'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          checked ? 'bg-[#679917] text-white' : 'bg-slate-100 text-[#2E2B8C]'
                        }`}
                      >
                        {ISSUE_ICONS[issue.id]}
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{issue.label}</div>
                        <div className="text-xs text-slate-500 line-clamp-1">{issue.summary}</div>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 border rounded-md flex items-center justify-center shrink-0 ${
                        checked
                          ? 'bg-[#679917] border-[#679917] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {errorMsg && (
              <p className="mt-3 text-xs sm:text-sm font-medium text-red-700" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="mt-5">
              <button
                type="button"
                onClick={handleNextFromStep1}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                Continue Quiz
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600 mb-3">
              Select your landlord type to confirm Section 11 tenancy protection.
            </p>
            {LANDLORD_OPTIONS.map((option) => {
              const active = landlordType === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectLandlord(option.id)}
                  className={`w-full text-left p-4 border rounded-xl transition-all duration-150 flex items-center justify-between gap-4 cursor-pointer min-h-[64px] ${
                    active
                      ? 'border-[#2E2B8C] bg-[#2E2B8C]/5'
                      : 'border-slate-200 hover:border-[#2E2B8C]/60 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        active ? 'bg-[#2E2B8C] text-white' : 'bg-[#2E2B8C]/8 text-[#2E2B8C]'
                      }`}
                    >
                      {LANDLORD_ICONS[option.id]}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900 text-sm sm:text-base">{option.label}</div>
                      <div className="text-xs sm:text-sm text-slate-600 mt-0.5">{option.description}</div>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
                </button>
              );
            })}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <p className="text-sm text-slate-600 mb-4">
              Have you reported these repairs to your landlord? Tap the closest option.
            </p>
            {landlordType === 'private' && (
              <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                <strong className="text-[#2E2B8C]">Private Tenant Note:</strong> We focus on council and housing association claims, and also screen severe private landlord claims after written notice.
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-2.5">
              {REPORT_DURATIONS.map((dur) => {
                const active = reportDuration === dur.id;
                return (
                  <button
                    key={dur.id}
                    type="button"
                    onClick={() => handleSelectDuration(dur.id)}
                    className={`w-full text-left p-3.5 border rounded-xl transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer min-h-[58px] ${
                      active
                        ? 'border-[#2E2B8C] bg-[#2E2B8C]/5'
                        : 'border-slate-200 hover:border-[#2E2B8C]/60 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#679917] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{dur.label}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{dur.sublabel}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-start">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="p-3.5 bg-[#679917]/10 border border-[#679917]/30 rounded-xl flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#4F7810] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-800">
                <span className="font-semibold text-[#2E2B8C]">
                  {selectedDurationObj?.priorityLevel === 'advisory'
                    ? 'Free Notice & Legal Guidance Ready:'
                    : 'Great news — strong qualifying indicators:'}
                </span>{' '}
                {selectedLandlordObj?.label} · {selectedIssues.length} issue
                {selectedIssues.length === 1 ? '' : 's'} · {selectedDurationObj?.label}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor={`phone-${variant}`} className="block text-xs font-semibold text-slate-700 mb-1">
                  UK Phone Number * <span className="font-normal text-slate-500">(for callback)</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id={`phone-${variant}`}
                    type="tel"
                    required
                    placeholder="e.g. 07700 900123"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`name-${variant}`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  id={`name-${variant}`}
                  type="text"
                  required
                  placeholder="e.g. Sarah Jenkins"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#2E2B8C]"
                />
              </div>

              <div>
                <label htmlFor={`email-${variant}`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address * <span className="font-normal text-slate-500">(sends reference)</span>
                </label>
                <input
                  id={`email-${variant}`}
                  type="email"
                  required
                  placeholder="sarah@example.co.uk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#2E2B8C]"
                />
              </div>

              <div>
                <label htmlFor={`postcode-${variant}`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Property Postcode <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id={`postcode-${variant}`}
                  type="text"
                  placeholder="e.g. M5 3EB"
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#2E2B8C]"
                />
              </div>
            </div>

            {showNotes ? (
              <div>
                <label htmlFor={`notes-${variant}`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Extra Notes (Optional)
                </label>
                <textarea
                  id={`notes-${variant}`}
                  rows={2}
                  placeholder="e.g. Black mould in two bedrooms and boiler fault..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#2E2B8C]"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowNotes(true)}
                className="text-xs font-semibold text-[#2E2B8C] hover:underline cursor-pointer"
              >
                + Add extra repair notes (optional)
              </button>
            )}

            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-[#2E2B8C] focus:ring-[#2E2B8C]"
              />
              <span>
                I agree to {siteConfig.websiteName} contacting me by phone or email for a free, confidential No Win No Fee consultation.
              </span>
            </label>

            {errorMsg && (
              <p className="text-xs sm:text-sm font-medium text-red-700" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setErrorMsg('');
                  setStep(3);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking &amp; Submitting...
                  </>
                ) : (
                  <>
                    Get Free Assessment
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-[#4F7810]" />
            Confidential
          </span>
          <span aria-hidden="true">·</span>
          <span>No Win, No Fee</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">SRA No. {siteConfig.sraNumber || '658942'}</span>
        </div>
      </div>
    </div>
  );
};
