import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../firebase';
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_CMS_CONTENT,
  DEFAULT_SITE_CONFIG,
  FAQS,
  REPAIR_ISSUES,
  TESTIMONIALS,
  type AdminIntegrationSettings,
  type CmsContent,
  type FaqItem,
  type LeadRecord,
  type RepairIssueOption,
  type SiteConfig,
  type TestimonialItem,
} from '../data/disrepairData';

const BOOTSTRAP_ADMIN_EMAIL = 'falcondev60@gmail.com';

export interface FaqRecord extends FaqItem {
  id: string;
  sortOrder: number;
}

interface SiteContextValue {
  siteConfig: SiteConfig;
  cmsContent: CmsContent;
  disrepairIssues: RepairIssueOption[];
  faqs: FaqRecord[];
  testimonials: TestimonialItem[];
  adminSettings: AdminIntegrationSettings;
  leads: LeadRecord[];
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  seedDefaultsIfAdmin: () => Promise<void>;
}

const DEFAULT_FAQS: FaqRecord[] = FAQS.map((item, idx) => ({
  id: `faq_${idx + 1}`,
  sortOrder: idx + 1,
  ...item,
}));

const SiteContext = createContext<SiteContextValue>({
  siteConfig: DEFAULT_SITE_CONFIG,
  cmsContent: DEFAULT_CMS_CONTENT,
  disrepairIssues: REPAIR_ISSUES,
  faqs: DEFAULT_FAQS,
  testimonials: TESTIMONIALS,
  adminSettings: DEFAULT_ADMIN_SETTINGS,
  leads: [],
  user: null,
  authReady: false,
  isAdmin: false,
  signInWithGoogle: async () => {},
  logout: async () => {},
  seedDefaultsIfAdmin: async () => {},
});

export const useSite = () => useContext(SiteContext);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [cmsContent, setCmsContent] = useState<CmsContent>(DEFAULT_CMS_CONTENT);
  const [disrepairIssues, setDisrepairIssues] = useState<RepairIssueOption[]>(REPAIR_ISSUES);
  const [faqs, setFaqs] = useState<FaqRecord[]>(DEFAULT_FAQS);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(TESTIMONIALS);
  const [adminSettings, setAdminSettings] = useState<AdminIntegrationSettings>(DEFAULT_ADMIN_SETTINGS);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Boot connection check & public CMS listeners
  useEffect(() => {
    void testConnection();

    const unsubSiteConfig = onSnapshot(
      doc(db, 'siteConfig', 'public'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SiteConfig>;
          const normalizedHours =
            !data.hours || data.hours === 'Mon – Sat · 8:00am – 8:00pm'
              ? DEFAULT_SITE_CONFIG.hours
              : data.hours;
          const normalizedSra = data.sraNumber?.trim() || DEFAULT_SITE_CONFIG.sraNumber;
          setSiteConfig({
            ...DEFAULT_SITE_CONFIG,
            ...data,
            hours: normalizedHours,
            sraNumber: normalizedSra,
          });
        } else {
          setSiteConfig(DEFAULT_SITE_CONFIG);
        }
      },
      (err) => {
        console.error('siteConfig listener error:', err);
      }
    );

    const unsubCms = onSnapshot(
      doc(db, 'cms', 'content'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<CmsContent>;
          setCmsContent({ ...DEFAULT_CMS_CONTENT, ...data });
        } else {
          setCmsContent(DEFAULT_CMS_CONTENT);
        }
      },
      (err) => {
        console.error('cms listener error:', err);
      }
    );

    const unsubIssues = onSnapshot(
      query(collection(db, 'disrepairIssues'), orderBy('sortOrder', 'asc')),
      (snap) => {
        if (!snap.empty) {
          const mapped = snap.docs.map((d) => {
            const data = d.data() as Partial<RepairIssueOption>;
            const fallback = REPAIR_ISSUES.find((r) => r.id === d.id) ?? REPAIR_ISSUES[0];
            return {
              ...fallback,
              ...data,
              id: d.id,
            };
          });
          setDisrepairIssues(mapped);
        } else {
          setDisrepairIssues(REPAIR_ISSUES);
        }
      },
      (err) => {
        console.error('disrepairIssues listener error:', err);
      }
    );

    const unsubFaqs = onSnapshot(
      query(collection(db, 'faqs'), orderBy('sortOrder', 'asc')),
      (snap) => {
        if (!snap.empty) {
          const mapped: FaqRecord[] = snap.docs.map((d, idx) => {
            const data = d.data() as { question: string; answer: string; sortOrder?: number };
            return {
              id: d.id,
              question: data.question,
              answer: data.answer,
              sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : idx + 1,
            };
          });
          setFaqs(mapped);
        } else {
          setFaqs(DEFAULT_FAQS);
        }
      },
      (err) => {
        console.error('faqs listener error:', err);
      }
    );

    const unsubTestimonials = onSnapshot(
      query(collection(db, 'testimonials'), orderBy('createdAt', 'desc')),
      (snap) => {
        if (!snap.empty) {
          const items: TestimonialItem[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TestimonialItem, 'id'>),
          }));
          setTestimonials(items);
        } else {
          setTestimonials(TESTIMONIALS);
        }
      },
      (err) => {
        console.error('testimonials listener error:', err);
      }
    );

    return () => {
      unsubSiteConfig();
      unsubCms();
      unsubIssues();
      unsubFaqs();
      unsubTestimonials();
    };
  }, []);

  // Auth listener + admin verification
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser || !nextUser.emailVerified) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if ((nextUser.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubAuth();
  }, []);

  // Admin-only listeners for Leads & Admin Integration Settings
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setLeads([]);
      setAdminSettings(DEFAULT_ADMIN_SETTINGS);
      return;
    }

    const unsubSettings = onSnapshot(
      doc(db, 'adminSettings', 'integrations'),
      (snap) => {
        if (snap.exists()) {
          setAdminSettings({
            ...DEFAULT_ADMIN_SETTINGS,
            ...(snap.data() as Partial<AdminIntegrationSettings>),
          });
        } else {
          setAdminSettings(DEFAULT_ADMIN_SETTINGS);
        }
      },
      (err) => {
        console.error('adminSettings listener error:', err);
      }
    );

    const unsubLeads = onSnapshot(
      query(collection(db, 'leads'), orderBy('createdAt', 'desc')),
      (snap) => {
        const nextLeads: LeadRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LeadRecord, 'id'>),
        }));
        setLeads(nextLeads);
      },
      (err) => {
        console.error('leads listener error:', err);
      }
    );

    return () => {
      unsubSettings();
      unsubLeads();
    };
  }, [authReady, isAdmin]);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const seedDefaultsIfAdmin = async () => {
    if (!isAdmin) return;
    try {
      const siteSnap = await getDoc(doc(db, 'siteConfig', 'public'));
      if (!siteSnap.exists()) {
        await setDoc(doc(db, 'siteConfig', 'public'), {
          websiteName: DEFAULT_SITE_CONFIG.websiteName,
          websiteUrl: DEFAULT_SITE_CONFIG.websiteUrl,
          address: DEFAULT_SITE_CONFIG.address,
          phone: DEFAULT_SITE_CONFIG.phone,
          email: DEFAULT_SITE_CONFIG.email,
          hours: DEFAULT_SITE_CONFIG.hours,
          sraNumber: DEFAULT_SITE_CONFIG.sraNumber || '',
          lightLogoUrl: DEFAULT_SITE_CONFIG.lightLogoUrl,
          darkLogoUrl: DEFAULT_SITE_CONFIG.darkLogoUrl,
          faviconUrl: DEFAULT_SITE_CONFIG.faviconUrl || '',
          socialFacebook: DEFAULT_SITE_CONFIG.socialFacebook || '',
          socialInstagram: DEFAULT_SITE_CONFIG.socialInstagram || '',
          socialLinkedin: DEFAULT_SITE_CONFIG.socialLinkedin || '',
          socialTwitter: DEFAULT_SITE_CONFIG.socialTwitter || '',
          updatedAt: serverTimestamp(),
        });
      }

      const cmsSnap = await getDoc(doc(db, 'cms', 'content'));
      if (!cmsSnap.exists()) {
        await setDoc(doc(db, 'cms', 'content'), {
          ...DEFAULT_CMS_CONTENT,
          updatedAt: serverTimestamp(),
        });
      }

      const settingsSnap = await getDoc(doc(db, 'adminSettings', 'integrations'));
      if (!settingsSnap.exists()) {
        await setDoc(doc(db, 'adminSettings', 'integrations'), {
          ...DEFAULT_ADMIN_SETTINGS,
          updatedAt: serverTimestamp(),
        });
      }

      for (let i = 0; i < REPAIR_ISSUES.length; i++) {
        const issue = REPAIR_ISSUES[i];
        const iRef = doc(db, 'disrepairIssues', issue.id);
        const iSnap = await getDoc(iRef);
        if (!iSnap.exists()) {
          await setDoc(iRef, {
            label: issue.label,
            shortLabel: issue.shortLabel,
            summary: issue.summary,
            detailedGuide: issue.detailedGuide,
            legalBasis: issue.legalBasis,
            symptoms: issue.symptoms,
            sortOrder: i + 1,
            updatedAt: serverTimestamp(),
          });
        }
      }

      for (let i = 0; i < FAQS.length; i++) {
        const faq = FAQS[i];
        const fRef = doc(db, 'faqs', `faq_${i + 1}`);
        const fSnap = await getDoc(fRef);
        if (!fSnap.exists()) {
          await setDoc(fRef, {
            question: faq.question,
            answer: faq.answer,
            sortOrder: i + 1,
            updatedAt: serverTimestamp(),
          });
        }
      }

      for (const item of TESTIMONIALS) {
        const tRef = doc(db, 'testimonials', item.id);
        const tSnap = await getDoc(tRef);
        if (!tSnap.exists()) {
          await setDoc(tRef, {
            name: item.name,
            location: item.location,
            landlordType: item.landlordType,
            landlordContext: item.landlordContext,
            issue: item.issue,
            compensation: item.compensation,
            repairOutcome: item.repairOutcome,
            quote: item.quote,
            createdAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seedDefaultsIfAdmin');
    }
  };

  return (
    <SiteContext.Provider
      value={{
        siteConfig,
        cmsContent,
        disrepairIssues,
        faqs,
        testimonials,
        adminSettings,
        leads,
        user,
        authReady,
        isAdmin,
        signInWithGoogle,
        logout,
        seedDefaultsIfAdmin,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
};
