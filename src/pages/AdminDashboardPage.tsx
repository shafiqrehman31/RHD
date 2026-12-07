import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquareQuote,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_SITE_CONFIG,
  type AdminIntegrationSettings,
  type CmsContent,
  type LeadRecord,
  type LeadStatus,
  type PageRoute,
  type RepairIssueOption,
  type SiteConfig,
  type TestimonialItem,
} from '../data/disrepairData';
import { useSite, type FaqRecord } from '../context/SiteContext';

type AdminTab = 'leads' | 'cms' | 'branding' | 'integrations';
type CmsPageSubtab = 'home' | 'claims' | 'how-it-works' | 'testimonials' | 'about' | 'forms';

interface AdminDashboardPageProps {
  onNavigate: (page: PageRoute) => void;
}

interface SecretsStatus {
  hasPipedriveToken: boolean;
  pipedriveHint: string;
  hasSmtpConfig: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpUserHint: string;
  smtpFromEmail: string;
  serverlessRuntime?: boolean;
}

const LEAD_STATUS_OPTIONS: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New Enquiry' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'survey_booked', label: 'Survey Booked' },
  { value: 'qualified', label: 'Qualified Claim' },
  { value: 'sent_to_pipedrive', label: 'Sent to Pipedrive' },
  { value: 'archived', label: 'Archived' },
];

async function compressLogoFile(file: File, isFavicon = false): Promise<string> {
  if (file.type === 'image/svg+xml') {
    const text = await file.text();
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
    if (encoded.length > 340000) {
      throw new Error('SVG file exceeds 340KB limit. Please optimize the SVG or paste a URL.');
    }
    return encoded;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxWidth = isFavicon ? 128 : 640;
        const maxHeight = isFavicon ? 128 : 260;
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > 340000) {
          dataUrl = canvas.toDataURL('image/webp', 0.86);
        }
        if (dataUrl.length > 340000) {
          reject(new Error('Image file is too large after compression. Please use a smaller file or URL.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatDate(ts: unknown): string {
  if (!ts) return 'Just now';
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Recent';
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate }) => {
  const {
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    logout,
    siteConfig,
    cmsContent,
    disrepairIssues,
    faqs,
    testimonials,
    adminSettings,
    leads,
    seedDefaultsIfAdmin,
  } = useSite();

  const [activeTab, setActiveTab] = useState<AdminTab>('leads');
  const [cmsSubtab, setCmsSubtab] = useState<CmsPageSubtab>('home');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  // Leads state
  const [leadSearch, setLeadSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [leadStatusEdit, setLeadStatusEdit] = useState<LeadStatus>('new');
  const [leadNotesEdit, setLeadNotesEdit] = useState('');
  const [savingLead, setSavingLead] = useState(false);
  const [syncingPipedriveId, setSyncingPipedriveId] = useState<string | null>(null);
  const [confirmDeleteLeadId, setConfirmDeleteLeadId] = useState<string | null>(null);

  // CMS state
  const [cmsForm, setCmsForm] = useState<CmsContent>(cmsContent);
  const [savingCms, setSavingCms] = useState(false);

  // Disrepair Issue editor state
  const [editingIssue, setEditingIssue] = useState<(RepairIssueOption & { sortOrder: number }) | null>(null);
  const [issueSymptomsText, setIssueSymptomsText] = useState('');
  const [savingIssue, setSavingIssue] = useState(false);

  // FAQ editor state
  const [editingFaq, setEditingFaq] = useState<Partial<FaqRecord> | null>(null);
  const [savingFaq, setSavingFaq] = useState(false);

  // Testimonial modal/editor state
  const [editingTestimonial, setEditingTestimonial] = useState<Partial<TestimonialItem> | null>(null);
  const [savingTestimonial, setSavingTestimonial] = useState(false);

  // Branding state
  const [brandingForm, setBrandingForm] = useState<SiteConfig>(siteConfig);
  const [savingBranding, setSavingBranding] = useState(false);

  // Integrations & Secrets state
  const [integrationsForm, setIntegrationsForm] = useState<AdminIntegrationSettings>(adminSettings);
  const [secretsStatus, setSecretsStatus] = useState<SecretsStatus | null>(null);
  const [pipedriveTokenInput, setPipedriveTokenInput] = useState('');
  const [smtpHostInput, setSmtpHostInput] = useState('');
  const [smtpPortInput, setSmtpPortInput] = useState('587');
  const [smtpUserInput, setSmtpUserInput] = useState('');
  const [smtpPassInput, setSmtpPassInput] = useState('');
  const [smtpFromInput, setSmtpFromInput] = useState('');
  const [savingIntegrations, setSavingIntegrations] = useState(false);
  const [testingPipedrive, setTestingPipedrive] = useState(false);
  const [seedingDefaults, setSeedingDefaults] = useState(false);

  useEffect(() => {
    setCmsForm(cmsContent);
  }, [cmsContent]);

  useEffect(() => {
    setBrandingForm(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    setIntegrationsForm(adminSettings);
  }, [adminSettings]);

  useEffect(() => {
    if (selectedLead) {
      setLeadStatusEdit(selectedLead.status);
      setLeadNotesEdit(selectedLead.adminNotes || '');
    }
  }, [selectedLead]);

  useEffect(() => {
    if (!isAdmin || !user) return;
    let active = true;
    (async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/admin/secrets-status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && active) {
          const data = (await res.json()) as SecretsStatus;
          setSecretsStatus(data);
          if (data.smtpHost) setSmtpHostInput(data.smtpHost);
          if (data.smtpPort) setSmtpPortInput(String(data.smtpPort));
          if (data.smtpFromEmail) setSmtpFromInput(data.smtpFromEmail);
        }
      } catch {
        // Non-fatal
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin, user]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeedingDefaults(true);
    try {
      await seedDefaultsIfAdmin();
      showToast('success', 'Default CMS, Pages, FAQs, Testimonials, and Branding synced to Firestore.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to initialize defaults.');
    } finally {
      setSeedingDefaults(false);
    }
  };

  const handleSaveLeadUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setSavingLead(true);
    try {
      await updateDoc(doc(db, 'leads', selectedLead.id), {
        status: leadStatusEdit,
        adminNotes: leadNotesEdit.slice(0, 1950),
        updatedAt: serverTimestamp(),
      });
      setSelectedLead((prev) =>
        prev ? { ...prev, status: leadStatusEdit, adminNotes: leadNotesEdit } : null
      );
      showToast('success', `Lead ${selectedLead.referenceId} updated.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `leads/${selectedLead.id}`);
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Failed to update lead.');
      }
    } finally {
      setSavingLead(false);
    }
  };

  const handleSendToPipedrive = async (lead: LeadRecord) => {
    if (!user) return;
    if (!integrationsForm.pipedriveDomain.trim()) {
      showToast('error', 'Please enter your Pipedrive company subdomain in Pipedrive & Email Setup first.');
      setActiveTab('integrations');
      return;
    }

    setSyncingPipedriveId(lead.id);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/pipedrive/send-lead', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lead,
          pipedriveDomain: integrationsForm.pipedriveDomain,
          pipedrivePipelineId: integrationsForm.pipedrivePipelineId,
          pipedriveStageId: integrationsForm.pipedriveStageId,
        }),
      });
      const data = (await res.json()) as { success?: boolean; dealId?: string; error?: string };
      if (!res.ok || !data.success || !data.dealId) {
        showToast('error', data.error || 'Pipedrive rejected this lead.');
        return;
      }

      await updateDoc(doc(db, 'leads', lead.id), {
        pipedriveSynced: true,
        pipedriveDealId: String(data.dealId),
        status: 'sent_to_pipedrive',
        updatedAt: serverTimestamp(),
      });
      if (selectedLead?.id === lead.id) {
        setSelectedLead((prev) =>
          prev
            ? {
                ...prev,
                pipedriveSynced: true,
                pipedriveDealId: String(data.dealId),
                status: 'sent_to_pipedrive',
              }
            : null
        );
        setLeadStatusEdit('sent_to_pipedrive');
      }
      showToast('success', `Lead ${lead.referenceId} pushed to Pipedrive Sales Team (Deal #${data.dealId}).`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Pipedrive sync failed.');
    } finally {
      setSyncingPipedriveId(null);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    try {
      await deleteDoc(doc(db, 'leads', leadId));
      if (selectedLead?.id === leadId) setSelectedLead(null);
      setConfirmDeleteLeadId(null);
      showToast('success', 'Lead deleted.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `leads/${leadId}`);
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Delete failed.');
      }
    }
  };

  const handleSaveCms = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSavingCms(true);
    try {
      await setDoc(doc(db, 'cms', 'content'), {
        heroTagline: cmsForm.heroTagline.trim(),
        heroHeadline: cmsForm.heroHeadline.trim(),
        heroSubheadline: cmsForm.heroSubheadline.trim(),
        heroCtaLabel: cmsForm.heroCtaLabel.trim(),
        aboutHeadline: cmsForm.aboutHeadline.trim(),
        aboutBody: cmsForm.aboutBody.trim(),
        surveyorNote: cmsForm.surveyorNote.trim(),
        homeClaimsEyebrow: cmsForm.homeClaimsEyebrow.trim(),
        homeClaimsHeadline: cmsForm.homeClaimsHeadline.trim(),
        homeClaimsSubheadline: cmsForm.homeClaimsSubheadline.trim(),
        homeProcessEyebrow: cmsForm.homeProcessEyebrow.trim(),
        homeProcessHeadline: cmsForm.homeProcessHeadline.trim(),
        homeTestimonialsEyebrow: cmsForm.homeTestimonialsEyebrow.trim(),
        homeTestimonialsHeadline: cmsForm.homeTestimonialsHeadline.trim(),
        homeAdvocacyEyebrow: cmsForm.homeAdvocacyEyebrow.trim(),
        claimsTagline: cmsForm.claimsTagline.trim(),
        claimsHeadline: cmsForm.claimsHeadline.trim(),
        claimsSubheadline: cmsForm.claimsSubheadline.trim(),
        claimsDiagramEyebrow: cmsForm.claimsDiagramEyebrow.trim(),
        claimsDiagramHeadline: cmsForm.claimsDiagramHeadline.trim(),
        howItWorksTagline: cmsForm.howItWorksTagline.trim(),
        howItWorksHeadline: cmsForm.howItWorksHeadline.trim(),
        howItWorksSubheadline: cmsForm.howItWorksSubheadline.trim(),
        howItWorksSurveyorHeadline: cmsForm.howItWorksSurveyorHeadline.trim(),
        howItWorksFaqHeadline: cmsForm.howItWorksFaqHeadline.trim(),
        testimonialsTagline: cmsForm.testimonialsTagline.trim(),
        testimonialsHeadline: cmsForm.testimonialsHeadline.trim(),
        testimonialsSubheadline: cmsForm.testimonialsSubheadline.trim(),
        testimonialsCtaHeadline: cmsForm.testimonialsCtaHeadline.trim(),
        testimonialsCtaSubheadline: cmsForm.testimonialsCtaSubheadline.trim(),
        aboutTagline: cmsForm.aboutTagline.trim(),
        aboutHeroHeadline: cmsForm.aboutHeroHeadline.trim(),
        aboutHeroSubheadline: cmsForm.aboutHeroSubheadline.trim(),
        eligibilityTagline: cmsForm.eligibilityTagline.trim(),
        eligibilityHeadline: cmsForm.eligibilityHeadline.trim(),
        eligibilitySubheadline: cmsForm.eligibilitySubheadline.trim(),
        contactTagline: cmsForm.contactTagline.trim(),
        contactHeadline: cmsForm.contactHeadline.trim(),
        contactSubheadline: cmsForm.contactSubheadline.trim(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'All website page CMS content published live.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'cms/content');
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'CMS update failed.');
      }
    } finally {
      setSavingCms(false);
    }
  };

  const handleSaveIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIssue) return;
    setSavingIssue(true);
    try {
      const symptomsList = issueSymptomsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 10);

      if (symptomsList.length === 0) {
        showToast('error', 'Please enter at least one symptom line.');
        setSavingIssue(false);
        return;
      }

      await setDoc(doc(db, 'disrepairIssues', editingIssue.id), {
        label: editingIssue.label.trim(),
        shortLabel: editingIssue.shortLabel.trim(),
        summary: editingIssue.summary.trim(),
        detailedGuide: editingIssue.detailedGuide.trim(),
        legalBasis: editingIssue.legalBasis.trim(),
        symptoms: symptomsList,
        sortOrder: editingIssue.sortOrder,
        updatedAt: serverTimestamp(),
      });
      setEditingIssue(null);
      showToast('success', `Disrepair guide "${editingIssue.label}" updated live.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `disrepairIssues/${editingIssue.id}`);
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Could not save disrepair guide.');
      }
    } finally {
      setSavingIssue(false);
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaq) return;
    setSavingFaq(true);
    try {
      const id = editingFaq.id || `faq_${Date.now()}`;
      await setDoc(doc(db, 'faqs', id), {
        question: (editingFaq.question || '').trim(),
        answer: (editingFaq.answer || '').trim(),
        sortOrder: Number(editingFaq.sortOrder) || faqs.length + 1,
        updatedAt: serverTimestamp(),
      });
      setEditingFaq(null);
      showToast('success', 'FAQ saved live.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'faqs');
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Could not save FAQ.');
      }
    } finally {
      setSavingFaq(false);
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'faqs', id));
      showToast('success', 'FAQ removed.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `faqs/${id}`);
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Delete failed.');
      }
    }
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    setSavingTestimonial(true);
    try {
      const id = editingTestimonial.id || `t_${Date.now()}`;
      const isExisting = Boolean(editingTestimonial.id);

      const payload = {
        name: (editingTestimonial.name || '').trim(),
        location: (editingTestimonial.location || '').trim(),
        landlordType: editingTestimonial.landlordType || 'council',
        landlordContext: (editingTestimonial.landlordContext || '').trim(),
        issue: (editingTestimonial.issue || '').trim(),
        compensation: (editingTestimonial.compensation || '').trim(),
        repairOutcome: (editingTestimonial.repairOutcome || '').trim(),
        quote: (editingTestimonial.quote || '').trim(),
      };

      if (isExisting) {
        await updateDoc(doc(db, 'testimonials', id), payload);
      } else {
        await setDoc(doc(db, 'testimonials', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      setEditingTestimonial(null);
      showToast('success', 'Testimonial saved.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'testimonials');
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Could not save testimonial.');
      }
    } finally {
      setSavingTestimonial(false);
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'testimonials', id));
      showToast('success', 'Testimonial removed.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `testimonials/${id}`);
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Delete failed.');
      }
    }
  };

  const handleLogoFileChange = async (
    target: 'lightLogoUrl' | 'darkLogoUrl' | 'faviconUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressLogoFile(file, target === 'faviconUrl');
      setBrandingForm((prev) => ({ ...prev, [target]: dataUrl }));
      showToast(
        'success',
        target === 'faviconUrl'
          ? 'Favicon image loaded into preview. Click Save Branding & Contact to publish.'
          : 'Logo loaded into preview. Click Save Branding & Contact to publish.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not process image file.');
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBranding(true);
    try {
      await setDoc(doc(db, 'siteConfig', 'public'), {
        websiteName: brandingForm.websiteName.trim(),
        websiteUrl: brandingForm.websiteUrl.trim(),
        address: brandingForm.address.trim(),
        phone: brandingForm.phone.trim(),
        email: brandingForm.email.trim(),
        hours: brandingForm.hours.trim(),
        sraNumber: (brandingForm.sraNumber || '').trim(),
        lightLogoUrl: brandingForm.lightLogoUrl.trim(),
        darkLogoUrl: brandingForm.darkLogoUrl.trim(),
        faviconUrl: (brandingForm.faviconUrl || '').trim(),
        socialFacebook: (brandingForm.socialFacebook || '').trim(),
        socialInstagram: (brandingForm.socialInstagram || '').trim(),
        socialLinkedin: (brandingForm.socialLinkedin || '').trim(),
        socialTwitter: (brandingForm.socialTwitter || '').trim(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'Branding, Logos, Favicon, Address & Social Media updated live.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/public');
      } catch (wrapped) {
        showToast('error', wrapped instanceof Error ? wrapped.message : 'Failed to save branding.');
      }
    } finally {
      setSavingBranding(false);
    }
  };

  const handleSaveIntegrations = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingIntegrations(true);
    try {
      await setDoc(doc(db, 'adminSettings', 'integrations'), {
        pipedriveDomain: integrationsForm.pipedriveDomain.trim(),
        pipedrivePipelineId: (integrationsForm.pipedrivePipelineId || '').trim(),
        pipedriveStageId: (integrationsForm.pipedriveStageId || '').trim(),
        pipedriveAutoSend: integrationsForm.pipedriveAutoSend,
        emailAutoSend: integrationsForm.emailAutoSend,
        emailFromName: integrationsForm.emailFromName.trim(),
        emailSubjectTemplate: integrationsForm.emailSubjectTemplate.trim(),
        emailBodyTemplate: integrationsForm.emailBodyTemplate.trim(),
        updatedAt: serverTimestamp(),
      });

      const token = await user.getIdToken();
      const secRes = await fetch('/api/admin/secrets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pipedriveApiToken: pipedriveTokenInput.trim() || undefined,
          smtpHost: smtpHostInput.trim(),
          smtpPort: Number(smtpPortInput) || 587,
          smtpUser: smtpUserInput.trim(),
          smtpPass: smtpPassInput.trim() || undefined,
          smtpFromEmail: smtpFromInput.trim(),
          emailFromName: integrationsForm.emailFromName.trim(),
          emailSubjectTemplate: integrationsForm.emailSubjectTemplate.trim(),
          emailBodyTemplate: integrationsForm.emailBodyTemplate.trim(),
        }),
      });
      if (secRes.ok) {
        const nextStatus = (await secRes.json()) as SecretsStatus;
        setSecretsStatus(nextStatus);
        setPipedriveTokenInput('');
        setSmtpPassInput('');
      }

      showToast('success', 'Pipedrive CRM & Customer Email Template settings saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingIntegrations(false);
    }
  };

  const handleTestPipedrive = async () => {
    if (!user) return;
    setTestingPipedrive(true);
    try {
      const token = await user.getIdToken();
      if (pipedriveTokenInput.trim()) {
        await fetch('/api/admin/secrets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ pipedriveApiToken: pipedriveTokenInput.trim() }),
        });
      }
      const res = await fetch('/api/pipedrive/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pipedriveDomain: integrationsForm.pipedriveDomain,
          pipedriveApiToken: pipedriveTokenInput.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        connected?: boolean;
        accountName?: string;
        companyName?: string;
        error?: string;
      };
      if (!res.ok || !data.connected) {
        showToast('error', data.error || 'Pipedrive connection test failed.');
      } else {
        showToast('success', `Connected to Pipedrive (${data.companyName} · ${data.accountName}).`);
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Connection test error.');
    } finally {
      setTestingPipedrive(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-[#2E2B8C]">
          <Loader2 className="w-5 h-5 animate-spin" />
          Verifying administrator session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <img
              src={siteConfig.lightLogoUrl}
              alt={siteConfig.websiteName}
              className="h-14 w-auto object-contain"
            />
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E2B8C]">
              <Lock className="w-3.5 h-3.5 text-[#679917]" />
              Secure Portal
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[#2E2B8C]">Admin &amp; CRM Portal</h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Sign in with your verified administrator Google account to manage tenant leads, push cases to Pipedrive, and control all website pages, logos, favicon, and email templates.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700" role="alert">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#2E2B8C] hover:bg-[#211E6B] rounded-lg transition-colors cursor-pointer disabled:opacity-70"
          >
            {signingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#A3D64A]" />
            )}
            Sign in with Google
          </button>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Protected by Firebase RBAC</span>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-semibold text-[#2E2B8C] hover:underline cursor-pointer"
            >
              ← Return to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#2E2B8C]">Administrator Access Required</h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              You are signed in as <strong className="text-slate-900">{user.email}</strong>, which is not authorized for the {siteConfig.websiteName} admin portal.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#2E2B8C] hover:bg-[#211E6B] rounded-lg cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Return to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const q = leadSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      lead.fullName.toLowerCase().includes(q) ||
      lead.referenceId.toLowerCase().includes(q) ||
      lead.email.toLowerCase().includes(q) ||
      lead.postcode.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const pipedriveSyncedCount = leads.filter((l) => l.pipedriveSynced).length;
  const newLeadsCount = leads.filter((l) => l.status === 'new').length;
  const emailsProcessedCount = leads.filter(
    (l) => l.emailNotificationStatus === 'sent' || l.emailNotificationStatus === 'preview_logged'
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation */}
      <aside className="lg:w-64 bg-[#2E2B8C] text-white shrink-0 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-white/15 flex items-center justify-between lg:block">
            <img
              src={siteConfig.darkLogoUrl}
              alt={siteConfig.websiteName}
              className="h-14 w-auto object-contain"
            />
            <div className="text-xs text-[#A3D64A] font-semibold mt-2">
              Admin &amp; Pipedrive CRM
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {[
              { id: 'leads' as AdminTab, label: 'Leads & Pipedrive', icon: Users, badge: leads.length },
              { id: 'cms' as AdminTab, label: 'All Pages CMS', icon: FileText },
              { id: 'branding' as AdminTab, label: 'Logos, Favicon & Socials', icon: Globe },
              { id: 'integrations' as AdminTab, label: 'Pipedrive & Email Setup', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#679917] text-white font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span className="text-xs tabular-nums bg-white/15 px-2 py-0.5 rounded">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/15 space-y-2.5 text-xs">
          <div className="text-white/70 truncate">Signed in: {user.email}</div>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            View Live Website
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-white/90 font-medium cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <LayoutDashboard className="w-5 h-5 text-[#2E2B8C]" />
            <div>
              <h1 className="text-lg font-bold text-[#2E2B8C]">
                {activeTab === 'leads' && 'Tenant Claim Leads & Pipedrive Dispatch'}
                {activeTab === 'cms' && 'Website CMS — All Pages Content Control'}
                {activeTab === 'branding' && 'Website Name, Logos, Favicon, Address & Socials'}
                {activeTab === 'integrations' && 'Pipedrive Sales CRM & Instant Email Templates'}
              </h1>
              <p className="text-xs text-slate-500">{siteConfig.address}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={seedingDefaults}
            onClick={handleSeedDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2E2B8C] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {seedingDefaults ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5 text-[#679917]" />}
            Sync Default CMS Records
          </button>
        </header>

        {toast && (
          <div
            role="status"
            className={`mx-4 sm:mx-8 mt-4 p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
              toast.type === 'success'
                ? 'bg-[#679917]/10 border-[#679917]/30 text-[#3F620D]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="p-4 sm:p-8 flex-1 space-y-6">
          {/* TAB 1: LEADS & PIPEDRIVE */}
          {activeTab === 'leads' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-medium text-slate-500">Total Enquiries</div>
                  <div className="text-2xl font-bold text-[#2E2B8C] mt-1 tabular-nums">{leads.length}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-medium text-slate-500">New Unreviewed</div>
                  <div className="text-2xl font-bold text-[#679917] mt-1 tabular-nums">{newLeadsCount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-medium text-slate-500">Sent to Pipedrive</div>
                  <div className="text-2xl font-bold text-[#2E2B8C] mt-1 tabular-nums">{pipedriveSyncedCount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-medium text-slate-500">Customer Emails Triggered</div>
                  <div className="text-2xl font-bold text-[#2E2B8C] mt-1 tabular-nums">{emailsProcessedCount}</div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={leadSearch}
                      onChange={(e) => setLeadSearch(e.target.value)}
                      placeholder="Search by reference ID, tenant name, email, postcode..."
                      className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#2E2B8C]"
                  >
                    <option value="all">All Statuses</option>
                    {LEAD_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredLeads.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    No leads match your current filter. Submissions from the Eligibility Check and Contact forms appear here in real time.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-600 uppercase">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Reference</th>
                          <th className="py-3 px-4 font-semibold">Tenant &amp; Contact</th>
                          <th className="py-3 px-4 font-semibold">Landlord &amp; Issues</th>
                          <th className="py-3 px-4 font-semibold">Email Alert</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredLeads.map((lead) => (
                          <tr key={lead.id} className="hover:bg-slate-50">
                            <td className="py-3.5 px-4 align-top">
                              <div className="font-bold text-[#2E2B8C] tabular-nums">{lead.referenceId}</div>
                              <div className="text-xs text-slate-500 mt-0.5">{formatDate(lead.createdAt)}</div>
                            </td>
                            <td className="py-3.5 px-4 align-top">
                              <div className="font-semibold text-slate-900">{lead.fullName}</div>
                              <div className="text-xs text-slate-600 tabular-nums">{lead.phone}</div>
                              <div className="text-xs text-slate-500">{lead.email} · {lead.postcode}</div>
                            </td>
                            <td className="py-3.5 px-4 align-top max-w-xs">
                              <div className="font-medium text-slate-900">{lead.landlordType}</div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                {lead.repairIssues.join(', ')}
                              </div>
                              <div className="text-xs text-slate-400 mt-0.5">{lead.firstReported}</div>
                            </td>
                            <td className="py-3.5 px-4 align-top">
                              <span
                                className={`text-xs font-semibold ${
                                  lead.emailNotificationStatus === 'sent'
                                    ? 'text-[#4F7810]'
                                    : lead.emailNotificationStatus === 'failed'
                                    ? 'text-red-700'
                                    : 'text-[#2E2B8C]'
                                }`}
                              >
                                {lead.emailNotificationStatus === 'sent'
                                  ? 'Sent via SMTP'
                                  : lead.emailNotificationStatus === 'preview_logged'
                                  ? 'Template Logged'
                                  : lead.emailNotificationStatus}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 align-top">
                              <div className="text-xs font-semibold text-slate-800">
                                {LEAD_STATUS_OPTIONS.find((o) => o.value === lead.status)?.label || lead.status}
                              </div>
                              {lead.pipedriveSynced && (
                                <div className="text-xs text-[#4F7810] font-medium mt-0.5">
                                  Pipedrive Deal #{lead.pipedriveDealId}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 align-top text-right whitespace-nowrap space-x-2">
                              <button
                                type="button"
                                onClick={() => setSelectedLead(lead)}
                                className="px-3 py-1.5 text-xs font-semibold text-[#2E2B8C] border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                              >
                                Inspect
                              </button>
                              <button
                                type="button"
                                disabled={syncingPipedriveId === lead.id}
                                onClick={() => handleSendToPipedrive(lead)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
                              >
                                {syncingPipedriveId === lead.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Send className="w-3.5 h-3.5" />
                                )}
                                {lead.pipedriveSynced ? 'Resend Pipedrive' : 'Send to Pipedrive'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: ALL PAGES WEBSITE CMS */}
          {activeTab === 'cms' && (
            <div className="space-y-6">
              {/* Page Selector Tabs + Publish Button */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'home' as CmsPageSubtab, label: 'Home Page' },
                    { id: 'claims' as CmsPageSubtab, label: 'Disrepair Claims' },
                    { id: 'how-it-works' as CmsPageSubtab, label: 'How It Works' },
                    { id: 'testimonials' as CmsPageSubtab, label: 'Client Stories' },
                    { id: 'about' as CmsPageSubtab, label: 'About Us' },
                    { id: 'forms' as CmsPageSubtab, label: 'Eligibility & Contact' },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setCmsSubtab(sub.id)}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                        cmsSubtab === sub.id
                          ? 'bg-[#2E2B8C] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={savingCms}
                  onClick={() => handleSaveCms()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {savingCms ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Publish All Page Copy
                </button>
              </div>

              {/* SUBTAB: HOME PAGE */}
              {cmsSubtab === 'home' && (
                <form onSubmit={handleSaveCms} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <h2 className="text-lg font-bold text-[#2E2B8C] border-b border-slate-100 pb-3">
                    Home Page Sections
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Tagline</label>
                      <input
                        type="text"
                        required
                        value={cmsForm.heroTagline}
                        onChange={(e) => setCmsForm((p) => ({ ...p, heroTagline: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Primary CTA Button Label</label>
                      <input
                        type="text"
                        required
                        value={cmsForm.heroCtaLabel}
                        onChange={(e) => setCmsForm((p) => ({ ...p, heroCtaLabel: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline</label>
                    <input
                      type="text"
                      required
                      value={cmsForm.heroHeadline}
                      onChange={(e) => setCmsForm((p) => ({ ...p, heroHeadline: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subheadline</label>
                    <textarea
                      rows={3}
                      required
                      value={cmsForm.heroSubheadline}
                      onChange={(e) => setCmsForm((p) => ({ ...p, heroSubheadline: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Disrepair Section Eyebrow</label>
                      <input
                        type="text"
                        value={cmsForm.homeClaimsEyebrow}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeClaimsEyebrow: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Disrepair Section Headline</label>
                      <input
                        type="text"
                        value={cmsForm.homeClaimsHeadline}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeClaimsHeadline: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Disrepair Section Subheadline</label>
                      <input
                        type="text"
                        value={cmsForm.homeClaimsSubheadline}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeClaimsSubheadline: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Process Section Eyebrow</label>
                      <input
                        type="text"
                        value={cmsForm.homeProcessEyebrow}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeProcessEyebrow: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Process Section Headline</label>
                      <input
                        type="text"
                        value={cmsForm.homeProcessHeadline}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeProcessHeadline: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Outcomes Section Eyebrow</label>
                      <input
                        type="text"
                        value={cmsForm.homeTestimonialsEyebrow}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeTestimonialsEyebrow: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Outcomes Section Headline</label>
                      <input
                        type="text"
                        value={cmsForm.homeTestimonialsHeadline}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeTestimonialsHeadline: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">UK Advocacy Banner Eyebrow</label>
                      <input
                        type="text"
                        value={cmsForm.homeAdvocacyEyebrow}
                        onChange={(e) => setCmsForm((p) => ({ ...p, homeAdvocacyEyebrow: e.target.value }))}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </form>
              )}

              {/* SUBTAB: DISREPAIR CLAIMS PAGE */}
              {cmsSubtab === 'claims' && (
                <div className="space-y-6">
                  <form onSubmit={handleSaveCms} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#2E2B8C] border-b border-slate-100 pb-3">
                      Disrepair Claims Page Header &amp; Diagram Section
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Tagline</label>
                        <input
                          type="text"
                          value={cmsForm.claimsTagline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, claimsTagline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Headline</label>
                        <input
                          type="text"
                          value={cmsForm.claimsHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, claimsHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Subheadline</label>
                        <textarea
                          rows={2}
                          value={cmsForm.claimsSubheadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, claimsSubheadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Property Diagram Eyebrow</label>
                        <input
                          type="text"
                          value={cmsForm.claimsDiagramEyebrow}
                          onChange={(e) => setCmsForm((p) => ({ ...p, claimsDiagramEyebrow: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Property Diagram Headline</label>
                        <input
                          type="text"
                          value={cmsForm.claimsDiagramHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, claimsDiagramHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </form>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#2E2B8C] border-b border-slate-100 pb-3">
                      Editable Disrepair Category Guides ({disrepairIssues.length})
                    </h2>
                    <div className="grid md:grid-cols-2 gap-4">
                      {disrepairIssues.map((issue, idx) => (
                        <div key={issue.id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                          <div>
                            <div className="font-bold text-[#2E2B8C] text-sm">{issue.label}</div>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{issue.summary}</p>
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingIssue({ ...issue, sortOrder: idx + 1 });
                                setIssueSymptomsText(issue.symptoms.join('\n'));
                              }}
                              className="px-3.5 py-1.5 text-xs font-semibold text-[#2E2B8C] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                            >
                              Edit Guide &amp; Symptoms
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SUBTAB: HOW IT WORKS PAGE */}
              {cmsSubtab === 'how-it-works' && (
                <div className="space-y-6">
                  <form onSubmit={handleSaveCms} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#2E2B8C] border-b border-slate-100 pb-3">
                      How It Works Page Content
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Tagline</label>
                        <input
                          type="text"
                          value={cmsForm.howItWorksTagline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, howItWorksTagline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Headline</label>
                        <input
                          type="text"
                          value={cmsForm.howItWorksHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, howItWorksHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Subheadline</label>
                        <textarea
                          rows={2}
                          value={cmsForm.howItWorksSubheadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, howItWorksSubheadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Surveyor Spotlight Headline</label>
                        <input
                          type="text"
                          value={cmsForm.howItWorksSurveyorHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, howItWorksSurveyorHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">FAQ Section Headline</label>
                        <input
                          type="text"
                          value={cmsForm.howItWorksFaqHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, howItWorksFaqHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Independent Surveyor Body Text (Shared with Home)</label>
                        <textarea
                          rows={2}
                          required
                          value={cmsForm.surveyorNote}
                          onChange={(e) => setCmsForm((p) => ({ ...p, surveyorNote: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </form>

                  {/* FAQs CRUD */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <HelpCircle className="w-5 h-5 text-[#679917]" />
                        <h2 className="text-lg font-bold text-[#2E2B8C]">Legal FAQs ({faqs.length})</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingFaq({ question: '', answer: '', sortOrder: faqs.length + 1 })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2E2B8C] hover:bg-[#211E6B] rounded-lg cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add FAQ
                      </button>
                    </div>
                    <div className="space-y-3">
                      {faqs.map((f) => (
                        <div key={f.id} className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="text-sm font-bold text-[#2E2B8C]">{f.question}</div>
                            <p className="text-xs text-slate-600 leading-relaxed">{f.answer}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingFaq(f)}
                              className="px-3 py-1 text-xs font-semibold text-[#2E2B8C] border border-slate-300 rounded-md cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFaq(f.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-red-700 border border-red-200 rounded-md cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SUBTAB: CLIENT STORIES / TESTIMONIALS PAGE */}
              {cmsSubtab === 'testimonials' && (
                <div className="space-y-6">
                  <form onSubmit={handleSaveCms} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#2E2B8C] border-b border-slate-100 pb-3">
                      Client Stories Page Header &amp; CTA Banner
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Tagline</label>
                        <input
                          type="text"
                          value={cmsForm.testimonialsTagline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, testimonialsTagline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Headline</label>
                        <input
                          type="text"
                          value={cmsForm.testimonialsHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, testimonialsHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Page Subheadline</label>
                        <textarea
                          rows={2}
                          value={cmsForm.testimonialsSubheadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, testimonialsSubheadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Bottom CTA Headline</label>
                        <input
                          type="text"
                          value={cmsForm.testimonialsCtaHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, testimonialsCtaHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Bottom CTA Subheadline</label>
                        <input
                          type="text"
                          value={cmsForm.testimonialsCtaSubheadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, testimonialsCtaSubheadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </form>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-2">
                        <MessageSquareQuote className="w-5 h-5 text-[#679917]" />
                        <h2 className="text-lg font-bold text-[#2E2B8C]">Client Testimonials ({testimonials.length})</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTestimonial({
                            name: '',
                            location: '',
                            landlordType: 'council',
                            landlordContext: 'Council Tenant · Reported 12 months prior',
                            issue: '',
                            compensation: '£3,500 awarded',
                            repairOutcome: '',
                            quote: '',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2E2B8C] hover:bg-[#211E6B] rounded-lg cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add Client Story
                      </button>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      {testimonials.map((t) => (
                        <div key={t.id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#2E2B8C]">{t.name} · {t.location}</span>
                              <span className="font-bold text-[#4F7810] tabular-nums">{t.compensation}</span>
                            </div>
                            <div className="text-sm font-semibold text-slate-900 mt-1">{t.issue}</div>
                            <p className="text-xs text-slate-600 mt-1.5 line-clamp-3">“{t.quote}”</p>
                          </div>
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingTestimonial(t)}
                              className="px-3 py-1 text-xs font-semibold text-[#2E2B8C] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTestimonial(t.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-md cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SUBTAB: ABOUT US PAGE */}
              {cmsSubtab === 'about' && (
                <form onSubmit={handleSaveCms} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h2 className="text-lg font-bold text-[#2E2B8C] border-b border-slate-100 pb-3">
                    About Us Page Content
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Page Tagline</label>
                    <input
                      type="text"
                      value={cmsForm.aboutTagline}
                      onChange={(e) => setCmsForm((p) => ({ ...p, aboutTagline: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline</label>
                    <input
                      type="text"
                      value={cmsForm.aboutHeroHeadline}
                      onChange={(e) => setCmsForm((p) => ({ ...p, aboutHeroHeadline: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subheadline</label>
                    <textarea
                      rows={2}
                      value={cmsForm.aboutHeroSubheadline}
                      onChange={(e) => setCmsForm((p) => ({ ...p, aboutHeroSubheadline: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Legal Mission Headline (Shared with Home Advocacy Banner)</label>
                    <input
                      type="text"
                      required
                      value={cmsForm.aboutHeadline}
                      onChange={(e) => setCmsForm((p) => ({ ...p, aboutHeadline: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Legal Mission Body Copy</label>
                    <textarea
                      rows={4}
                      required
                      value={cmsForm.aboutBody}
                      onChange={(e) => setCmsForm((p) => ({ ...p, aboutBody: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </form>
              )}

              {/* SUBTAB: ELIGIBILITY & CONTACT PAGES */}
              {cmsSubtab === 'forms' && (
                <form onSubmit={handleSaveCms} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-[#2E2B8C] border-b border-slate-100 pb-3 mb-4">
                      Check Eligibility Page Copy
                    </h2>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Eligibility Tagline</label>
                        <input
                          type="text"
                          value={cmsForm.eligibilityTagline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, eligibilityTagline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Eligibility Headline</label>
                        <input
                          type="text"
                          value={cmsForm.eligibilityHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, eligibilityHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Eligibility Subheadline</label>
                        <textarea
                          rows={2}
                          value={cmsForm.eligibilitySubheadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, eligibilitySubheadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <h2 className="text-lg font-bold text-[#2E2B8C] pb-3">
                      Contact Us Page Copy
                    </h2>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Tagline</label>
                        <input
                          type="text"
                          value={cmsForm.contactTagline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, contactTagline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Headline</label>
                        <input
                          type="text"
                          value={cmsForm.contactHeadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, contactHeadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Subheadline</label>
                        <textarea
                          rows={2}
                          value={cmsForm.contactSubheadline}
                          onChange={(e) => setCmsForm((p) => ({ ...p, contactSubheadline: e.target.value }))}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: BRANDING, LOGOS, FAVICON, OFFICE ADDRESS & SOCIALS */}
          {activeTab === 'branding' && (
            <form onSubmit={handleSaveBranding} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#2E2B8C]">Website Identity, Logos, Favicon, Address &amp; Social Links</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload custom light/dark logos, browser favicon, and update office details or social media icon links.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingBranding}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {savingBranding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Branding &amp; Contact
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Website Name</label>
                  <input
                    type="text"
                    required
                    value={brandingForm.websiteName}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, websiteName: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Website URL</label>
                  <input
                    type="url"
                    required
                    value={brandingForm.websiteUrl}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Office Address</label>
                  <input
                    type="text"
                    required
                    value={brandingForm.address}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Freephone Number</label>
                  <input
                    type="text"
                    required
                    value={brandingForm.phone}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
                  <input
                    type="email"
                    required
                    value={brandingForm.email}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Opening Hours</label>
                  <input
                    type="text"
                    required
                    value={brandingForm.hours}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, hours: e.target.value }))}
                    placeholder="Mon to Sat, 8am to 8pm"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SRA Regulation Number</label>
                  <input
                    type="text"
                    value={brandingForm.sraNumber || ''}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, sraNumber: e.target.value }))}
                    placeholder="e.g. 658942"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C] tabular-nums"
                  />
                </div>
              </div>

              {/* Logo & Favicon Upload Controls */}
              <div className="grid md:grid-cols-3 gap-6 pt-2 border-t border-slate-100">
                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#2E2B8C] uppercase">Header Logo</span>
                    <button
                      type="button"
                      onClick={() => setBrandingForm((p) => ({ ...p, lightLogoUrl: DEFAULT_SITE_CONFIG.lightLogoUrl }))}
                      className="text-xs text-slate-500 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="h-24 bg-white border border-slate-200 rounded-lg flex items-center justify-center p-3">
                    <img src={brandingForm.lightLogoUrl} alt="Header logo preview" className="max-h-20 w-auto object-contain" />
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#2E2B8C] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    Upload Logo (PNG/SVG)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleLogoFileChange('lightLogoUrl', e)}
                    />
                  </label>
                  <input
                    type="text"
                    value={brandingForm.lightLogoUrl}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, lightLogoUrl: e.target.value }))}
                    placeholder="Or paste logo image URL"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#2E2B8C] uppercase">Footer Logo (White)</span>
                    <button
                      type="button"
                      onClick={() => setBrandingForm((p) => ({ ...p, darkLogoUrl: DEFAULT_SITE_CONFIG.darkLogoUrl }))}
                      className="text-xs text-slate-500 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="h-24 bg-[#2E2B8C] rounded-lg flex items-center justify-center p-3">
                    <img src={brandingForm.darkLogoUrl} alt="Footer logo preview" className="max-h-20 w-auto object-contain" />
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#2E2B8C] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    Upload White Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleLogoFileChange('darkLogoUrl', e)}
                    />
                  </label>
                  <input
                    type="text"
                    value={brandingForm.darkLogoUrl}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, darkLogoUrl: e.target.value }))}
                    placeholder="Or paste white logo URL"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#2E2B8C] uppercase">Browser Favicon</span>
                    <button
                      type="button"
                      onClick={() => setBrandingForm((p) => ({ ...p, faviconUrl: DEFAULT_SITE_CONFIG.faviconUrl }))}
                      className="text-xs text-slate-500 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="h-24 bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center p-3">
                    <div className="bg-white border border-slate-300 rounded-lg px-3 py-2 flex items-center gap-2 shadow-xs">
                      <img
                        src={brandingForm.faviconUrl || brandingForm.lightLogoUrl}
                        alt="Favicon preview"
                        className="w-6 h-6 object-contain"
                      />
                      <span className="text-xs font-medium text-slate-700 truncate max-w-[120px]">
                        {brandingForm.websiteName}
                      </span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#2E2B8C] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    Upload Favicon Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleLogoFileChange('faviconUrl', e)}
                    />
                  </label>
                  <input
                    type="text"
                    value={brandingForm.faviconUrl || ''}
                    onChange={(e) => setBrandingForm((p) => ({ ...p, faviconUrl: e.target.value }))}
                    placeholder="Or paste favicon PNG/SVG URL"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Social Media URLs */}
              <div className="pt-2 border-t border-slate-100">
                <h3 className="text-sm font-bold text-[#2E2B8C] mb-1">Social Media Profiles</h3>
                <p className="text-xs text-slate-500 mb-3">
                  Displayed as social media icons in the footer (leave blank to hide an icon).
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook URL</label>
                    <input
                      type="url"
                      value={brandingForm.socialFacebook || ''}
                      onChange={(e) => setBrandingForm((p) => ({ ...p, socialFacebook: e.target.value }))}
                      placeholder="https://facebook.com/..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram URL</label>
                    <input
                      type="url"
                      value={brandingForm.socialInstagram || ''}
                      onChange={(e) => setBrandingForm((p) => ({ ...p, socialInstagram: e.target.value }))}
                      placeholder="https://instagram.com/..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn URL</label>
                    <input
                      type="url"
                      value={brandingForm.socialLinkedin || ''}
                      onChange={(e) => setBrandingForm((p) => ({ ...p, socialLinkedin: e.target.value }))}
                      placeholder="https://linkedin.com/company/..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">X / Twitter URL</label>
                    <input
                      type="url"
                      value={brandingForm.socialTwitter || ''}
                      onChange={(e) => setBrandingForm((p) => ({ ...p, socialTwitter: e.target.value }))}
                      placeholder="https://x.com/..."
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* TAB 4: PIPEDRIVE & CUSTOMER EMAIL SETTINGS */}
          {activeTab === 'integrations' && (
            <form onSubmit={handleSaveIntegrations} className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="w-5 h-5 text-[#2E2B8C]" />
                    <div>
                      <h2 className="text-lg font-bold text-[#2E2B8C]">Pipedrive Sales CRM Integration</h2>
                      <p className="text-xs text-slate-500">
                        Push incoming housing disrepair leads directly to your sales team pipeline.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={testingPipedrive}
                    onClick={handleTestPipedrive}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#2E2B8C] border border-[#2E2B8C]/30 hover:bg-[#EEF2FF] rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    {testingPipedrive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Test Pipedrive Connection
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pipedrive Company Subdomain
                    </label>
                    <div className="flex items-center">
                      <input
                        type="text"
                        value={integrationsForm.pipedriveDomain}
                        onChange={(e) => setIntegrationsForm((p) => ({ ...p, pipedriveDomain: e.target.value }))}
                        placeholder="e.g. reclaimlegal"
                        className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-l-lg focus:outline-none focus:border-[#2E2B8C]"
                      />
                      <span className="px-3 py-2 text-xs font-medium bg-slate-100 border border-l-0 border-slate-300 rounded-r-lg text-slate-600">
                        .pipedrive.com
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pipedrive API Token {secretsStatus?.hasPipedriveToken && (
                        <span className="text-[#4F7810] font-semibold">
                          (Configured: {secretsStatus.pipedriveHint})
                        </span>
                      )}
                    </label>
                    <input
                      type="password"
                      value={pipedriveTokenInput}
                      onChange={(e) => setPipedriveTokenInput(e.target.value)}
                      placeholder={secretsStatus?.hasPipedriveToken ? 'Enter new token to replace' : 'Paste Pipedrive personal API token'}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      {secretsStatus?.serverlessRuntime
                        ? 'Running on Vercel serverless: set PIPEDRIVE_API_TOKEN and SMTP_* in Vercel Environment Variables for persistent live syncing.'
                        : 'Kept strictly in server memory. For persistent setup, add PIPEDRIVE_API_TOKEN in Environment Variables / Secrets.'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Pipeline ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={integrationsForm.pipedrivePipelineId || ''}
                      onChange={(e) => setIntegrationsForm((p) => ({ ...p, pipedrivePipelineId: e.target.value }))}
                      placeholder="e.g. 1"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Stage ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={integrationsForm.pipedriveStageId || ''}
                      onChange={(e) => setIntegrationsForm((p) => ({ ...p, pipedriveStageId: e.target.value }))}
                      placeholder="e.g. 2"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-5 h-5 text-[#679917]" />
                    <div>
                      <h2 className="text-lg font-bold text-[#2E2B8C]">Instant Customer Email Notification &amp; Template</h2>
                      <p className="text-xs text-slate-500">
                        Automatically sent to the tenant as soon as they submit the Eligibility or Callback form.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setIntegrationsForm((p) => ({
                        ...p,
                        emailSubjectTemplate: DEFAULT_ADMIN_SETTINGS.emailSubjectTemplate,
                        emailBodyTemplate: DEFAULT_ADMIN_SETTINGS.emailBodyTemplate,
                      }))
                    }
                    className="text-xs font-semibold text-[#2E2B8C] hover:underline cursor-pointer"
                  >
                    Restore Default Template
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Display Name</label>
                    <input
                      type="text"
                      required
                      value={integrationsForm.emailFromName}
                      onChange={(e) => setIntegrationsForm((p) => ({ ...p, emailFromName: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email Subject Line</label>
                    <input
                      type="text"
                      required
                      value={integrationsForm.emailSubjectTemplate}
                      onChange={(e) => setIntegrationsForm((p) => ({ ...p, emailSubjectTemplate: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Email Body Template</label>
                  <textarea
                    rows={7}
                    required
                    value={integrationsForm.emailBodyTemplate}
                    onChange={(e) => setIntegrationsForm((p) => ({ ...p, emailBodyTemplate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#2E2B8C]"
                  />
                  <p className="text-xs text-slate-500 mt-1.5">
                    Tokens: <code className="bg-slate-100 px-1 rounded">{'{{name}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{referenceId}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{landlordType}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{repairIssues}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{firstReported}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{postcode}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{phone}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{websiteName}}'}</code>,{' '}
                    <code className="bg-slate-100 px-1 rounded">{'{{address}}'}</code>
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#2E2B8C]">
                      SMTP Mail Server Credentials
                    </h3>
                    <span className={`text-xs font-semibold ${secretsStatus?.hasSmtpConfig ? 'text-[#4F7810]' : 'text-amber-700'}`}>
                      {secretsStatus?.hasSmtpConfig ? 'SMTP Active on Server' : 'Preview Logging Mode (Add SMTP to send live emails)'}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Host</label>
                      <input
                        type="text"
                        value={smtpHostInput}
                        onChange={(e) => setSmtpHostInput(e.target.value)}
                        placeholder="smtp.postmarkapp.com"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Port</label>
                      <input
                        type="number"
                        value={smtpPortInput}
                        onChange={(e) => setSmtpPortInput(e.target.value)}
                        placeholder="587"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">From Email Address</label>
                      <input
                        type="email"
                        value={smtpFromInput}
                        onChange={(e) => setSmtpFromInput(e.target.value)}
                        placeholder="claims@reclaimhousingdisrepair.co.uk"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        SMTP Username {secretsStatus?.smtpUserHint && `(${secretsStatus.smtpUserHint})`}
                      </label>
                      <input
                        type="text"
                        value={smtpUserInput}
                        onChange={(e) => setSmtpUserInput(e.target.value)}
                        placeholder="SMTP user / API key"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Password</label>
                      <input
                        type="password"
                        value={smtpPassInput}
                        onChange={(e) => setSmtpPassInput(e.target.value)}
                        placeholder="Enter password to configure server SMTP"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingIntegrations}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    {savingIntegrations ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Pipedrive &amp; Email Settings
                  </button>
                </div>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* Lead Inspector Drawer */}
      {selectedLead && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-end"
        >
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold text-[#4F7810]">
                  {selectedLead.source === 'eligibility_form' ? 'Eligibility Funnel Lead' : 'Callback Enquiry'}
                </div>
                <h2 className="text-xl font-bold text-[#2E2B8C] mt-0.5">
                  {selectedLead.fullName} · <span className="tabular-nums">{selectedLead.referenceId}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{formatDate(selectedLead.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedLead(null);
                  setConfirmDeleteLeadId(null);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl p-4">
              <div>
                <div className="text-xs text-slate-500">Phone</div>
                <div className="font-semibold tabular-nums">{selectedLead.phone}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Email</div>
                <div className="font-semibold break-all">{selectedLead.email}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Postcode</div>
                <div className="font-semibold">{selectedLead.postcode}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Landlord Type</div>
                <div className="font-semibold">{selectedLead.landlordType}</div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-slate-500">Disrepair Issues</div>
                <div className="font-semibold text-[#2E2B8C]">{selectedLead.repairIssues.join(', ')}</div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-slate-500">First Reported</div>
                <div className="font-medium">{selectedLead.firstReported}</div>
              </div>
              {selectedLead.notes && (
                <div className="col-span-2">
                  <div className="text-xs text-slate-500">Tenant Description</div>
                  <div className="text-slate-700 mt-0.5">{selectedLead.notes}</div>
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-[#2E2B8C]">Pipedrive Sales Team Sync</div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {selectedLead.pipedriveSynced ? (
                    <span className="inline-flex items-center gap-1 text-[#4F7810] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Synced · Deal ID #{selectedLead.pipedriveDealId}
                    </span>
                  ) : (
                    'Not yet pushed to Pipedrive pipeline'
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={syncingPipedriveId === selectedLead.id}
                onClick={() => handleSendToPipedrive(selectedLead)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {syncingPipedriveId === selectedLead.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ExternalLink className="w-3.5 h-3.5" />
                )}
                {selectedLead.pipedriveSynced ? 'Push Again' : 'Send to Pipedrive'}
              </button>
            </div>

            {selectedLead.emailNotificationPreview && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700">
                  Customer Instant Email Notification ({selectedLead.emailNotificationStatus})
                </div>
                <pre className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {selectedLead.emailNotificationPreview}
                </pre>
              </div>
            )}

            <form onSubmit={handleSaveLeadUpdate} className="space-y-4 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Case Status</label>
                <select
                  value={leadStatusEdit}
                  onChange={(e) => setLeadStatusEdit(e.target.value as LeadStatus)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {LEAD_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Internal Solicitor / Admin Notes</label>
                <textarea
                  rows={3}
                  value={leadNotesEdit}
                  onChange={(e) => setLeadNotesEdit(e.target.value)}
                  placeholder="Call outcome, surveyor booking date, or landlord details..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                {confirmDeleteLeadId === selectedLead.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteLead(selectedLead.id)}
                      className="px-3 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLeadId(null)}
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteLeadId(selectedLead.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Lead
                  </button>
                )}

                <button
                  type="submit"
                  disabled={savingLead}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2E2B8C] hover:bg-[#211E6B] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {savingLead ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Lead Notes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Disrepair Guide Editor Modal */}
      {editingIssue && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveIssue}
            className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2E2B8C]">
                Edit Disrepair Guide: {editingIssue.label}
              </h3>
              <button
                type="button"
                onClick={() => setEditingIssue(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Title *</label>
                <input
                  type="text"
                  required
                  value={editingIssue.label}
                  onChange={(e) => setEditingIssue((p) => (p ? { ...p, label: e.target.value } : null))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Short Tab Label *</label>
                <input
                  type="text"
                  required
                  value={editingIssue.shortLabel}
                  onChange={(e) => setEditingIssue((p) => (p ? { ...p, shortLabel: e.target.value } : null))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Card Summary *</label>
              <textarea
                rows={2}
                required
                value={editingIssue.summary}
                onChange={(e) => setEditingIssue((p) => (p ? { ...p, summary: e.target.value } : null))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Legal Guide *</label>
              <textarea
                rows={4}
                required
                value={editingIssue.detailedGuide}
                onChange={(e) => setEditingIssue((p) => (p ? { ...p, detailedGuide: e.target.value } : null))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Statutory Obligation / Legal Basis *</label>
              <input
                type="text"
                required
                value={editingIssue.legalBasis}
                onChange={(e) => setEditingIssue((p) => (p ? { ...p, legalBasis: e.target.value } : null))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Qualifying Symptoms (One per line, max 10) *</label>
              <textarea
                rows={4}
                required
                value={issueSymptomsText}
                onChange={(e) => setIssueSymptomsText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingIssue(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingIssue}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {savingIssue && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Disrepair Guide
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FAQ Add/Edit Modal */}
      {editingFaq && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveFaq}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2E2B8C]">
                {editingFaq.id ? 'Edit Legal FAQ' : 'Add Legal FAQ'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingFaq(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Question *</label>
              <input
                type="text"
                required
                value={editingFaq.question || ''}
                onChange={(e) => setEditingFaq((p) => ({ ...p, question: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Answer *</label>
              <textarea
                rows={4}
                required
                value={editingFaq.answer || ''}
                onChange={(e) => setEditingFaq((p) => ({ ...p, answer: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Display Order</label>
              <input
                type="number"
                min={1}
                max={100}
                value={editingFaq.sortOrder ?? 1}
                onChange={(e) => setEditingFaq((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
                className="w-28 px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingFaq(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingFaq}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {savingFaq && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save FAQ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Testimonial Add/Edit Modal */}
      {editingTestimonial && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveTestimonial}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2E2B8C]">
                {editingTestimonial.id ? 'Edit Client Story' : 'Add Client Story'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTestimonial(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Client Name *</label>
                <input
                  type="text"
                  required
                  value={editingTestimonial.name || ''}
                  onChange={(e) => setEditingTestimonial((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City / Location *</label>
                <input
                  type="text"
                  required
                  value={editingTestimonial.location || ''}
                  onChange={(e) => setEditingTestimonial((p) => ({ ...p, location: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Landlord Type *</label>
                <select
                  value={editingTestimonial.landlordType || 'council'}
                  onChange={(e) =>
                    setEditingTestimonial((p) => ({
                      ...p,
                      landlordType: e.target.value as 'council' | 'housing_association',
                    }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="council">Council Tenant</option>
                  <option value="housing_association">Housing Association</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Compensation *</label>
                <input
                  type="text"
                  required
                  value={editingTestimonial.compensation || ''}
                  onChange={(e) => setEditingTestimonial((p) => ({ ...p, compensation: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Landlord Context *</label>
              <input
                type="text"
                required
                value={editingTestimonial.landlordContext || ''}
                onChange={(e) => setEditingTestimonial((p) => ({ ...p, landlordContext: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disrepair Issue Title *</label>
              <input
                type="text"
                required
                value={editingTestimonial.issue || ''}
                onChange={(e) => setEditingTestimonial((p) => ({ ...p, issue: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Repair Outcome *</label>
              <input
                type="text"
                required
                value={editingTestimonial.repairOutcome || ''}
                onChange={(e) => setEditingTestimonial((p) => ({ ...p, repairOutcome: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Client Quote *</label>
              <textarea
                rows={3}
                required
                value={editingTestimonial.quote || ''}
                onChange={(e) => setEditingTestimonial((p) => ({ ...p, quote: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTestimonial(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTestimonial}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#679917] hover:bg-[#568212] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {savingTestimonial && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Client Story
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
