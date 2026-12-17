import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { SiteConfig } from '../data/disrepairData';

export interface SubmitLeadInput {
  source: 'eligibility_form' | 'contact_form';
  fullName: string;
  phone: string;
  email: string;
  postcode: string;
  landlordType: string;
  repairIssues: string[];
  firstReported: string;
  notes?: string;
  siteConfig: SiteConfig;
}

export interface SubmitLeadResult {
  referenceId: string;
  emailNotificationStatus: 'sent' | 'preview_logged' | 'failed';
  emailNotificationPreview: string;
}

export async function submitLeadAndNotify(
  input: SubmitLeadInput
): Promise<SubmitLeadResult> {
  const digits = Math.floor(100000 + Math.random() * 900000);
  const suffixChar = String.fromCharCode(65 + Math.floor(Math.random() * 26));
  const referenceId = `RHD-${digits}${suffixChar}`;

  const cleanFullName = input.fullName.trim().slice(0, 120);
  const cleanPhone = input.phone.trim().slice(0, 30);
  const cleanEmail = input.email.trim().slice(0, 160);
  const cleanPostcode = input.postcode.trim().slice(0, 20) || 'UK';
  const cleanLandlord = input.landlordType.trim().slice(0, 60);
  const cleanIssues =
    input.repairIssues.length > 0
      ? input.repairIssues.slice(0, 10).map((s) => String(s).slice(0, 80))
      : ['General Disrepair Enquiry'];
  const cleanReported = input.firstReported.trim().slice(0, 80) || 'Callback Request';
  const cleanNotes = (input.notes || '').trim().slice(0, 1450);

  let emailNotificationStatus: 'sent' | 'preview_logged' | 'failed' = 'preview_logged';
  let emailNotificationPreview = `Dear ${cleanFullName},\n\nThank you for submitting your housing disrepair enquiry (${referenceId}) with ${input.siteConfig.websiteName}. An advisor will call you on ${cleanPhone} within 2 working hours.`;

  try {
    const res = await fetch('/api/leads/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        referenceId,
        fullName: cleanFullName,
        email: cleanEmail,
        phone: cleanPhone,
        postcode: cleanPostcode,
        landlordType: cleanLandlord,
        repairIssues: cleanIssues,
        firstReported: cleanReported,
        websiteName: input.siteConfig.websiteName,
        firmAddress: input.siteConfig.address,
        firmPhone: input.siteConfig.phone,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        status?: 'sent' | 'preview_logged' | 'failed';
        previewText?: string;
      };
      if (data.status === 'sent' || data.status === 'preview_logged' || data.status === 'failed') {
        emailNotificationStatus = data.status;
      }
      if (typeof data.previewText === 'string' && data.previewText.trim()) {
        emailNotificationPreview = data.previewText.slice(0, 1900);
      }
    }
  } catch {
    // Keep preview_logged fallback so lead persistence never fails due to transient email gateway issue
  }

  try {
    await setDoc(doc(db, 'leads', referenceId), {
      referenceId,
      source: input.source,
      fullName: cleanFullName,
      phone: cleanPhone,
      email: cleanEmail,
      postcode: cleanPostcode,
      landlordType: cleanLandlord,
      repairIssues: cleanIssues,
      firstReported: cleanReported,
      notes: cleanNotes,
      status: 'new',
      emailNotificationStatus,
      emailNotificationPreview: emailNotificationPreview.slice(0, 1900),
      pipedriveSynced: false,
      pipedriveDealId: '',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `leads/${referenceId}`);
  }

  return {
    referenceId,
    emailNotificationStatus,
    emailNotificationPreview,
  };
}
