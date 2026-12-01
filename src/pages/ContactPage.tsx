import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Loader2, Mail, MailCheck, MapPin, Phone } from 'lucide-react';
import { IMAGES, type PageRoute } from '../data/disrepairData';
import { ResilientImage } from '../components/ResilientImage';
import { useSite } from '../context/SiteContext';
import { submitLeadAndNotify } from '../utils/leadSubmission';

interface ContactPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate }) => {
  const { siteConfig, cmsContent } = useSite();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [landlord, setLandlord] = useState('Local Council');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentRef, setSentRef] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<'sent' | 'preview_logged' | 'failed'>('preview_logged');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!/^(\+44|0)[0-9]{9,10}$/.test(phone.replace(/\s+/g, ''))) {
      setError('Please enter a valid UK telephone number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please briefly describe your housing disrepair query.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitLeadAndNotify({
        source: 'contact_form',
        fullName: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        postcode: 'UK',
        landlordType: landlord,
        repairIssues: ['General Disrepair Enquiry'],
        firstReported: 'Callback Request',
        notes: message.trim(),
        siteConfig,
      });
      setEmailStatus(result.emailNotificationStatus);
      setSentRef(result.referenceId);
    } catch {
      setError('Unable to send your callback request right now. Please try again or call us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="relative overflow-hidden py-12 sm:py-16 bg-[#2E2B8C] text-white">
        <div className="absolute inset-0 pointer-events-none">
          <ResilientImage
            src={IMAGES.heroSolicitor}
            alt=""
            className="w-full h-full object-cover opacity-20"
          />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-sm font-semibold text-[#A3D64A]">
            {cmsContent.contactTagline}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold mt-2">
            {cmsContent.contactHeadline}
          </h1>
          <p className="text-base mt-3 max-w-2xl leading-relaxed text-white/85">
            {cmsContent.contactSubheadline}
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="overflow-hidden border border-slate-200 rounded-2xl aspect-[16/10] bg-white">
              <ResilientImage
                src={IMAGES.heroSolicitor}
                alt={`${siteConfig.websiteName} legal consultation`}
                fallbackTitle="Speak With Our Legal Team"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#2E2B8C]">Direct Contact Channels</h2>
              <div className="space-y-3 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#679917] shrink-0 mt-0.5" />
                  <span>{siteConfig.address}</span>
                </div>
                <a href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`} className="flex items-center gap-3 hover:text-[#2E2B8C]">
                  <Phone className="w-4 h-4 text-[#679917] shrink-0" />
                  <span className="font-semibold tabular-nums">{siteConfig.phone}</span>
                </a>
                <a href={`mailto:${siteConfig.email}`} className="flex items-center gap-3 hover:text-[#2E2B8C] break-all">
                  <Mail className="w-4 h-4 text-[#679917] shrink-0" />
                  <span>{siteConfig.email}</span>
                </a>
                <div className="flex items-center gap-3 text-slate-600">
                  <Clock className="w-4 h-4 text-[#2E2B8C] shrink-0" />
                  <span>{siteConfig.hours}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500 mb-3">
                  Want an instant interactive assessment instead?
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('check-eligibility')}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-[#2E2B8C] border border-[#2E2B8C]/30 hover:bg-[#2E2B8C]/5 rounded-lg transition-colors cursor-pointer"
                >
                  Open 60-Second Claim Checker
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            {sentRef ? (
              <div className="py-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-[#679917]/15 text-[#4F7810] flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#2E2B8C]">Consultation Request Received</h2>
                <p className="text-sm text-slate-500">
                  Reference <strong className="text-slate-900 tabular-nums">{sentRef}</strong>
                </p>
                <div className="p-3.5 rounded-xl bg-[#EEF2FF] border border-[#2E2B8C]/15 flex items-center gap-3 text-xs sm:text-sm text-[#2E2B8C]">
                  <MailCheck className="w-5 h-5 text-[#679917] shrink-0" />
                  <span>
                    {emailStatus === 'sent'
                      ? `An instant confirmation email has been sent to ${email}.`
                      : `Your written enquiry confirmation for ${email} has been logged with our team.`}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Thank you, <strong className="text-slate-900">{name}</strong>. A housing disrepair specialist will call you on <strong className="text-slate-900">{phone}</strong> within 2 working hours.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSentRef(null);
                    setName('');
                    setPhone('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="text-sm font-semibold text-[#2E2B8C] hover:underline cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#2E2B8C]">
                    Request a Free Legal Callback
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    All enquiries are handled in strict confidence under No Win No Fee terms.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                      UK Phone Number *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="07700 900123"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.co.uk"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-landlord" className="block text-xs font-semibold text-slate-700 mb-1">
                      Landlord Type
                    </label>
                    <select
                      id="contact-landlord"
                      value={landlord}
                      onChange={(e) => setLandlord(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 bg-white rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                    >
                      <option value="Local Council">Local Council</option>
                      <option value="Housing Association">Housing Association</option>
                      <option value="Private Landlord">Private Landlord</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tell Us About Your Repair Issues *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe the disrepair and when you first reported it to your landlord..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>

                {error && (
                  <p className="text-xs sm:text-sm font-medium text-red-700" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg transition-colors cursor-pointer disabled:opacity-70"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      Request Free Callback
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
