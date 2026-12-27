import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BellRing, X, Timer, Phone, Mail } from 'lucide-react';
import type { UserRole, Patient } from '../types/medical';
import { useMedical } from '../context/MedicalContext';
import { useMedicalCenterData, parseDoctorSlots } from '../hooks/useMedicalCenterData';
import { useBackNavigation } from '../hooks/useBackNavigation.ts';
import { CENTER_INFO } from '../data/initialData';
import { WelcomeGate } from './WelcomeGate';
import { AppHeader } from './AppHeader';
import AdminOnlyStickyBar, { type AdminNavSection } from './AdminOnlyStickyBar';
import { AnnouncementsSection } from './AnnouncementsSection';
import { AnnouncementsManager } from './AnnouncementsManager';
import { PatientBookingSection } from './PatientBookingSection';
import { ReceptionSection } from './ReceptionSection';
import type { WaitlistDepositOffer, WaitlistEntryItem } from './ReceptionSection';
import { NursingSection } from './NursingSection';
import { DoctorSection } from './DoctorSection';
import { ManagementSection } from './ManagementSection';
import type {
  ManagementPersonItem,
  NewSpecialtyPayload,
  UpdateSpecialtyPayload,
} from './ManagementSection';
import { FinanceSection } from './FinanceSection';
import { PatientJourneyModal } from './PatientJourneyModal';
import { ProfileDetailsModal } from './ProfileDetailsModal';
import { printPatientJourneyReport, downloadMonthlyReportPdf } from '../utils/medicalReports';
import {
  JOURNEY_STEPS_ORDER,
  ROLE_LABELS,
  STAGE_LABELS,
  STAFF_ACCOUNT_ROLES,
  SHAMCASH_QR_IMAGE,
  SHAMCASH_ACCOUNT_ID,
  DEPOSIT_AMOUNT_SYP,
} from '../constants/medicalCenterConstants';

const CENTER_LOGO_IMG = '/center.png';
const NOTIFICATION_TTL_MS = 60 * 1000;
const THEME_STORAGE_KEY = 'mc_theme_mode';
const SCREEN_HISTORY_KEY = 'mc_screen_history';
const SPECIALTY_STORAGE_KEY = 'mc_selected_specialty_id';
const REPORT_ID_STORAGE_KEY = 'mc_selected_report_id';
const EMERGENCY_STORAGE_KEY = 'mc_emergency_notice';
const WAITLIST_OFFERS_KEY = 'mc_waitlist_deposit_offers_v1';

const FinanceSectionAny = FinanceSection as React.ComponentType<any>;
const PatientJourneyModalAny = PatientJourneyModal as React.ComponentType<any>;
const ProfileDetailsModalAny = ProfileDetailsModal as React.ComponentType<any>;

type AdminOverviewTab =
  | 'ALL'
  | 'PATIENT'
  | 'NURSE'
  | 'RECEPTIONIST'
  | 'DOCTOR'
  | 'MANAGEMENT'
  | 'FINANCE'
  | 'ANNOUNCEMENTS';

const ADMIN_STICKY_SECTIONS: AdminNavSection[] = [
  { id: 'admin-all', label: 'الكل', icon: '🗂️' },
  { id: 'admin-patients', label: 'المرضى', icon: '🧾' },
  { id: 'admin-staff', label: 'الاستقبال', icon: '👥' },
  { id: 'admin-nursing', label: 'التمريض', icon: '🩺' },
  { id: 'admin-doctor', label: 'بوابة الطبيب', icon: '📋' },
  { id: 'admin-management', label: 'إدارة الكادر والحسابات', icon: '🔐' },
  { id: 'admin-financials', label: 'المالية', icon: '💰' },
  { id: 'admin-announcements', label: 'الإعلانات', icon: '📢' },
];

interface OptionalContextAction {
  (...args: unknown[]): unknown;
}

type RawManagedDoctor = ReturnType<typeof useMedicalCenterData>['activeDoctors'][number];
type NormalizedDoctor = Omit<RawManagedDoctor, 'name' | 'title'> & {
  name: { ar: string; en: string };
  title: { ar: string; en: string };
};
type ExpirableNotif = ReturnType<typeof useMedicalCenterData>['liveNotifications'][number];
type PendingShamCashReq = ReturnType<typeof useMedicalCenterData>['pendingRequests'][number];

const normalizeLocalizedPair = (
  pair: { ar?: string; en?: string } | undefined | null,
  fallback: string
): { ar: string; en: string } => {
  const ar = (pair?.ar || pair?.en || fallback).trim();
  const en = (pair?.en || pair?.ar || fallback).trim();
  return { ar, en };
};

const normalizeDoctor = (doc: RawManagedDoctor): NormalizedDoctor => {
  const anyDoc = doc as unknown as {
    id: string;
    name?: { ar?: string; en?: string };
    name_ar?: string;
    name_en?: string;
    title?: { ar?: string; en?: string };
  };
  const name = normalizeLocalizedPair(
    anyDoc.name || { ar: anyDoc.name_ar, en: anyDoc.name_en },
    anyDoc.id || 'طبيب'
  );
  const title = normalizeLocalizedPair(anyDoc.title, 'طبيب اختصاصي');
  return {
    ...doc,
    name,
    title,
  };
};

const getLocalizedLabel = (
  doc: { name?: { ar?: string; en?: string }; id?: string } | undefined | null,
  lang: 'ar' | 'en',
  fallback = ''
): string => {
  if (!doc) return fallback;
  return doc.name?.[lang] || doc.name?.ar || doc.name?.en || doc.id || fallback;
};

const normalizePhone = (p?: string) => (p || '').replace(/\D+/g, '').slice(-9);
const normalizeName = (n?: string) => (n || '').trim().replace(/\s+/g, ' ').toLowerCase();

const isSamePerson = (
  a: { phone?: string; fullName?: string },
  b: { phone?: string; fullName?: string }
) => {
  const pa = normalizePhone(a.phone);
  const pb = normalizePhone(b.phone);
  if (pa && pb && pa === pb) return true;
  const na = normalizeName(a.fullName);
  const nb = normalizeName(b.fullName);
  return Boolean(na && nb && na === nb);
};

const resolveNotifTime = (notif: ExpirableNotif, fallbackNowMs: number): number => {
  const raw =
    (notif as { time?: number | string; createdAt?: number | string; timestamp?: number | string })
      .time ??
    (notif as { createdAt?: number | string }).createdAt ??
    (notif as { timestamp?: number | string }).timestamp;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallbackNowMs;
};

const mapShiftToEnum = (raw: string): 'MORNING' | 'EVENING' | 'NIGHT' => {
  const s = raw.toUpperCase();
  if (s.includes('NIGHT') || s.includes('ليل') || s.includes('مسا')) return 'NIGHT';
  if (s.includes('EVENING') || s.includes('عصر')) return 'EVENING';
  return 'MORNING';
};

const VALID_ROLES: UserRole[] = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'NURSE', 'PATIENT'];

export const MedicalCenterApp: React.FC = () => {
  const ctx = useMedical();
  const ctxActions = ctx as unknown as Record<string, OptionalContextAction | undefined>;

  const {
    language,
    toggleLanguage,
    session,
    accounts,
    logoutToWelcome,
    addAccount,
    role,
    doctorSpecialtyId,
    clinicalContext,
    setClinicalContext,
    selectedSpecialtyId,
    setSelectedSpecialtyId,
    specialties,
    doctors,
    staff,
    patients,
    financials,
    addSpecialty,
    updateSpecialty,
    deleteSpecialty,
    deleteDoctor,
    addStaff,
    updatePatientStage,
    updatePatientVitals,
    addTreatmentVisit,
    addFinancialRecord,
    registerWalkInPatient,
    deletePatientRecord,
  } = ctx;

  const isAr = language === 'ar';
  const isEmergency = clinicalContext === 'EMERGENCY';

  const getRoleLabel = useCallback(
    (r: UserRole): string => ROLE_LABELS[r]?.[language] || ROLE_LABELS[r]?.ar || r,
    [language]
  );

  const getSessionDisplayName = useCallback(
    (fallback = ''): string =>
      session?.fullName?.[language] || session?.fullName?.ar || session?.username || fallback,
    [session, language]
  );

  const [announcementsRefreshKey, setAnnouncementsRefreshKey] = useState(0);

  const [emergencyNotice, setEmergencyNotice] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(EMERGENCY_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  });

  const [selectedProfileCard, setSelectedProfileCard] = useState<ManagementPersonItem | null>(null);

  const [selectedPatientReportId, setSelectedPatientReportId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(REPORT_ID_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  });

  const [waitlistOffersMap, setWaitlistOffersMap] = useState<
    Record<string, WaitlistDepositOffer>
  >(() => {
    try {
      const saved = sessionStorage.getItem(WAITLIST_OFFERS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const persistWaitlistOffers = (next: Record<string, WaitlistDepositOffer>) => {
    try {
      sessionStorage.setItem(WAITLIST_OFFERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    try {
      if (emergencyNotice) {
        sessionStorage.setItem(EMERGENCY_STORAGE_KEY, emergencyNotice);
      } else {
        sessionStorage.removeItem(EMERGENCY_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [emergencyNotice]);

  useEffect(() => {
    try {
      if (selectedPatientReportId) {
        sessionStorage.setItem(REPORT_ID_STORAGE_KEY, selectedPatientReportId);
      } else {
        sessionStorage.removeItem(REPORT_ID_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [selectedPatientReportId]);

  const [screenHistory, setScreenHistory] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem(SCREEN_HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  const selectedPortalRole: UserRole | null = (() => {
    try {
      const saved = sessionStorage.getItem('selected_portal_role') as UserRole | null;
      return saved && VALID_ROLES.includes(saved) ? saved : null;
    } catch {
      return null;
    }
  })();

  const activeViewRole: UserRole =
    role && VALID_ROLES.includes(role as UserRole)
      ? (role as UserRole)
      : selectedPortalRole || (session?.role as UserRole) || 'PATIENT';

  useEffect(() => {
    if (!session || activeViewRole === 'DOCTOR') return;
    try {
      const savedSpec = sessionStorage.getItem(SPECIALTY_STORAGE_KEY);
      if (savedSpec && savedSpec !== selectedSpecialtyId) {
        setSelectedSpecialtyId(savedSpec);
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.role]);

  useEffect(() => {
    if (!selectedSpecialtyId) return;
    try {
      sessionStorage.setItem(SPECIALTY_STORAGE_KEY, selectedSpecialtyId);
    } catch {
      // ignore
    }
  }, [selectedSpecialtyId]);

  const currentScreenKey = !session
    ? 'WELCOME'
    : `${activeViewRole}:${selectedSpecialtyId || 'default'}:${
        selectedProfileCard ? 'PROFILE' : ''
      }:${selectedPatientReportId ? 'REPORT' : ''}:${emergencyNotice ? 'SOS' : ''}`;

  useEffect(() => {
    setScreenHistory((prev) => {
      const last = prev[prev.length - 1];
      if (last === currentScreenKey) return prev;
      const next = [...prev, currentScreenKey];
      try {
        sessionStorage.setItem(SCREEN_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, [currentScreenKey]);

  const handleLogoutEverywhere = () => {
    try {
      sessionStorage.removeItem('selected_portal_role');
      sessionStorage.removeItem(SCREEN_HISTORY_KEY);
      sessionStorage.removeItem(SPECIALTY_STORAGE_KEY);
      sessionStorage.removeItem(REPORT_ID_STORAGE_KEY);
      sessionStorage.removeItem(EMERGENCY_STORAGE_KEY);
    } catch {
      // ignore
    }
    setSelectedProfileCard(null);
    setSelectedPatientReportId(null);
    setEmergencyNotice(null);
    setScreenHistory([]);
    logoutToWelcome();
  };

  const canGoBackInApp = screenHistory.length > 1;

  const handleStepBack = () => {
    if (selectedProfileCard) {
      setSelectedProfileCard(null);
      return;
    }
    if (selectedPatientReportId) {
      setSelectedPatientReportId(null);
      return;
    }
    if (emergencyNotice) {
      setEmergencyNotice(null);
      return;
    }

    setScreenHistory((prev) => {
      if (prev.length <= 1) return prev;
      const nextStack = prev.slice(0, -1);
      const target = nextStack[nextStack.length - 1];
      const [targetRole, targetSpec] = target.split(':');

      try {
        sessionStorage.setItem(SCREEN_HISTORY_KEY, JSON.stringify(nextStack));
      } catch {
        // ignore
      }

      if (targetRole === 'WELCOME') {
        logoutToWelcome();
      } else if (targetSpec && targetSpec !== 'default' && activeViewRole !== 'DOCTOR') {
        setSelectedSpecialtyId(targetSpec);
      }
      return nextStack;
    });
  };

  useBackNavigation({
    currentScreenKey,
    canGoBackInApp,
    onStepBack: handleStepBack,
    onConfirmExit: handleLogoutEverywhere,
  });

  const [adminOverviewTab, setAdminOverviewTab] = useState<AdminOverviewTab>('ALL');
  const [activeStickySectionId, setActiveStickySectionId] = useState<string>('admin-all');

  const topChromeRef = useRef<HTMLDivElement | null>(null);
  const [topChromeHeight, setTopChromeHeight] = useState<number>(112);

  useEffect(() => {
    const el = topChromeRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) setTopChromeHeight(h);
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateHeight);
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', updateHeight);
      observer?.disconnect();
    };
  }, [session, activeViewRole, language, isDark]);

  const handleAdminSectionSelect = useCallback(
    (sectionId: string) => {
      setActiveStickySectionId(sectionId);

      const tabBySection: Record<string, AdminOverviewTab> = {
        'admin-all': 'ALL',
        'admin-patients': 'PATIENT',
        'admin-staff': 'RECEPTIONIST',
        'admin-nursing': 'NURSE',
        'admin-doctor': 'DOCTOR',
        'admin-management': 'MANAGEMENT',
        'admin-financials': 'FINANCE',
        'admin-announcements': 'ANNOUNCEMENTS',
      };
      const nextTab = tabBySection[sectionId] ?? 'ALL';
      setAdminOverviewTab(nextTab);

      if (sectionId === 'admin-all') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      window.setTimeout(() => {
        const scrollTargetId =
          sectionId === 'admin-announcements'
            ? document.getElementById('admin-announcements-manager')
              ? 'admin-announcements-manager'
              : 'admin-announcements'
            : sectionId;
        const target = document.getElementById(scrollTargetId);
        if (!target) return;
        const y = target.getBoundingClientRect().top + window.scrollY - (topChromeHeight + 16);
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }, 60);
    },
    [topChromeHeight]
  );

  const [copiedAccount, setCopiedAccount] = useState(false);
  const [qrImgFailed, setQrImgFailed] = useState(false);
  useEffect(() => {
    setQrImgFailed(false);
  }, [SHAMCASH_QR_IMAGE]);
  const [nursePatientId, setNursePatientId] = useState(patients[0]?.id || 'p1');
  const [bloodPressure, setBloodPressure] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [temperature, setTemperature] = useState('');
  const [oxygenSaturation, setOxygenSaturation] = useState('');
  const [nursingNotes, setNursingNotes] = useState('');
  const doctorPatients =
    activeViewRole === 'DOCTOR'
      ? patients.filter(
          (p) =>
            (session?.doctorId && p.assignedDoctorId === session.doctorId) ||
            p.specialtyId === (doctorSpecialtyId || selectedSpecialtyId)
        )
      : patients;
  const [activePatientId, setActivePatientId] = useState(
    doctorPatients[0]?.id || patients[0]?.id || 'p1'
  );
  const [diagnosis, setDiagnosis] = useState('');
  const [healthStatusInput, setHealthStatusInput] = useState('');
  const [medicationsInput, setMedicationsInput] = useState('');
  const [visitNotes, setVisitNotes] = useState('');
  const [visualMarker, setVisualMarker] = useState('');
  const [docExtraFieldTitle, setDocExtraFieldTitle] = useState('');
  const [docExtraFieldValue, setDocExtraFieldValue] = useState('');
  const [docFinStatement, setDocFinStatement] = useState('');
  const [docFinAmount, setDocFinAmount] = useState('');
  const [docFinDate, setDocFinDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [docFinCurrency, setDocFinCurrency] = useState<'SYP' | 'USD'>('SYP');
  const [docFinType, setDocFinType] = useState<
    'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE'
  >('CONSULTATION_INCOME');
  const [editingFinId, setEditingFinId] = useState<string | null>(null);
  const [editFinStatement, setEditFinStatement] = useState('');
  const [editFinAmount, setEditFinAmount] = useState('');
  const [editFinDate, setEditFinDate] = useState('');
  const [reportMonth, setReportMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [adminReportDoctorId, setAdminReportDoctorId] = useState('ALL');
  const [accUsername, setAccUsername] = useState('');
  const [accPassword, setAccPassword] = useState('');
  const [accFullNameAr, setAccFullNameAr] = useState('');
  const [accFullNameEn, setAccFullNameEn] = useState('');
  const [accPhone, setAccPhone] = useState('');
  const [accSchedule, setAccSchedule] = useState('يومياً (9 ص - 5 م)');
  const [accRole, setAccRole] = useState<'DOCTOR' | 'NURSE' | 'RECEPTIONIST'>('DOCTOR');
  const [accSpecialtyId, setAccSpecialtyId] = useState(specialties[0]?.id || 'dentistry');
  const [editingScheduleKey, setEditingScheduleKey] = useState<string | null>(null);
  const [draftScheduleValue, setDraftScheduleValue] = useState('');
  const [finDoctorId, setFinDoctorId] = useState(doctors[0]?.id || '');
  const [finPatient, setFinPatient] = useState('');
  const [finAmount, setFinAmount] = useState('');
  const [finCurrency, setFinCurrency] = useState<'SYP' | 'USD'>('SYP');
  const [finType, setFinType] = useState<
    'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE'
  >('CONSULTATION_INCOME');

  useEffect(() => {
    const t = patients.find((p) => p.id === nursePatientId) || patients[0];
    if (t) {
      setBloodPressure(t.vitals?.bloodPressure || '');
      setHeartRate(t.vitals?.heartRate || '');
      setTemperature(t.vitals?.temperature || '');
      setOxygenSaturation(t.vitals?.oxygenSaturation || '');
      setNursingNotes(t.vitals?.nursingNotes || '');
    }
  }, [nursePatientId, patients]);

  const activeSpecialty =
    specialties.find(
      (s) =>
        s.id ===
        (activeViewRole === 'DOCTOR' && doctorSpecialtyId ? doctorSpecialtyId : selectedSpecialtyId)
    ) ||
    specialties[0] || {
      id: 'general',
      name: { ar: 'التخصص العام', en: 'General Specialty' },
      description: { ar: '', en: '' },
    };

  const currentDoctorProfile =
    session && activeViewRole === 'DOCTOR' && session.doctorId
      ? doctors.find((d) => d.id === session.doctorId)
      : undefined;

  const activeDoctorForPortal =
    currentDoctorProfile ||
    doctors.find((d) => d.specialtyId === activeSpecialty.id) ||
    doctors[0];

  const canConfirmShamCashDeposit =
    activeViewRole === 'ADMIN' || activeViewRole === 'RECEPTIONIST';

  const data = useMedicalCenterData({
    language,
    activeViewRole,
    session: session || { role: 'PATIENT', fullName: { ar: '', en: '' } },
    specialties,
    doctors,
    staff,
    accounts,
    patients,
    financials,
    activeSpecialtyId: activeSpecialty.id,
    activeSpecialtyName: activeSpecialty.name[language],
    activeDoctorName: activeDoctorForPortal?.name[language],
    canConfirmShamCashDeposit,
    roleLabels: ROLE_LABELS,
    registerWalkInPatient,
    addFinancialRecord,
  });

  const dataAny = data as unknown as Record<string, OptionalContextAction | undefined>;

  const handleCreateSpecialty = async (
    payload: NewSpecialtyPayload
  ): Promise<{ id?: string } | void> => {
    const created = await addSpecialty({
      name: { ar: payload.nameAr, en: payload.nameEn },
      description: {
        ar: payload.descriptionAr || '',
        en: payload.descriptionEn || '',
      },
      notes: payload.notes || '',
      colorTheme: 'teal',
      dynamicFields: { ar: [], en: [] },
    } as never);

    if (typeof ctxActions.refreshSpecialties === 'function') {
      await ctxActions.refreshSpecialties();
    }
    if (created?.id) {
      setSelectedSpecialtyId(String(created.id));
      return { id: String(created.id) };
    }
    return undefined;
  };

  const handleUpdateSpecialty = async (payload: UpdateSpecialtyPayload): Promise<void> => {
    await updateSpecialty(payload.id, {
      name: { ar: payload.nameAr, en: payload.nameEn },
      description: {
        ar: payload.descriptionAr || '',
        en: payload.descriptionEn || '',
      },
      notes: payload.notes || '',
    });
    if (typeof ctxActions.refreshSpecialties === 'function') {
      await ctxActions.refreshSpecialties();
    }
  };

  const handleDeleteSpecialty = async (specialtyId: string): Promise<void> => {
    await deleteSpecialty(specialtyId);
    if (typeof ctxActions.refreshSpecialties === 'function') {
      await ctxActions.refreshSpecialties();
    }
  };

  const activeDoctorsList: NormalizedDoctor[] = (data.activeDoctors || []).map(normalizeDoctor);
  const specialtyDoctors = activeDoctorsList.filter((d) => d.specialtyId === activeSpecialty.id);
  const selectedBookingDoctor =
    specialtyDoctors.find((d) => d.id === data.preferredDoctorId) || specialtyDoctors[0];

  useEffect(() => {
    if (!selectedBookingDoctor) return;
    const slots = data.getDoctorAvailableSlots
      ? data.getDoctorAvailableSlots(selectedBookingDoctor as never)
      : parseDoctorSlots(data.getDoctorSchedule(selectedBookingDoctor as never), isAr);
    if (slots.length > 0 && !slots.includes(data.preferredSlot)) {
      data.setPreferredSlot(slots[0]);
    }
  }, [selectedBookingDoctor, data, isAr]);

  const currencyLabel = (curr: 'SYP' | 'USD') => (curr === 'SYP' ? (isAr ? 'ل.س' : 'SYP') : '$');
  const privatePatientRecords =
    activeViewRole === 'PATIENT' ? patients.filter((p) => data.ownPatientIds.includes(p.id)) : [];
  const currentPatientRecord =
    privatePatientRecords.find((p) => p.id === data.myPatientId) || privatePatientRecords[0] || null;

  const unifiedPeopleList: ManagementPersonItem[] = (() => {
    const list: ManagementPersonItem[] = [];
    const seenKeys = new Set<string>();

    for (const doc of activeDoctorsList) {
      const specName = specialties.find((s) => s.id === doc.specialtyId)?.name[language];
      const key = `doc-${doc.id}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      list.push({
        key,
        name: getLocalizedLabel(doc, language, doc.id),
        roleLabel: getRoleLabel('DOCTOR'),
        position: doc.title?.[language] || (isAr ? 'طبيب اختصاصي' : 'Specialist'),
        specialty: specName || CENTER_INFO.name[language],
        phone: (doc as unknown as { phone?: string }).phone,
        schedule: data.getDoctorSchedule(doc as never),
        doctorId: doc.id,
        isDoctor: true,
      });
    }

    for (const st of staff || []) {
      const stObj = st as unknown as {
        id: string;
        name?: { ar?: string; en?: string } | string;
        role?: 'NURSE' | 'RECEPTIONIST' | 'DOCTOR' | 'ADMIN';
        specialtyId?: string;
        shift?: string;
        phone?: string;
      };
      const key = `staff-${stObj.id}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const stRole =
        stObj.role && ['DOCTOR', 'NURSE', 'RECEPTIONIST'].includes(stObj.role)
          ? (stObj.role as 'DOCTOR' | 'NURSE' | 'RECEPTIONIST')
          : 'NURSE';
      const displayName =
        typeof stObj.name === 'string'
          ? stObj.name
          : stObj.name?.[language] || stObj.name?.ar || stObj.name?.en || stObj.id;
      const specName = specialties.find((s) => s.id === stObj.specialtyId)?.name[language];
      list.push({
        key,
        name: displayName,
        roleLabel: getRoleLabel(stRole),
        position: getRoleLabel(stRole),
        specialty: specName || CENTER_INFO.name[language],
        phone: stObj.phone,
        schedule: stObj.shift,
        staffId: stObj.id,
        isDoctor: false,
      });
    }

    for (const acc of accounts || []) {
      const accObj = acc as unknown as {
        id?: string;
        username: string;
        role: string;
        fullName?: { ar?: string; en?: string };
        specialtyId?: string;
        schedule?: string;
      };
      if (accObj.role === 'DOCTOR') continue;
      const key = `acc-${accObj.id || accObj.username}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const accRoleKey =
        accObj.role && ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT'].includes(accObj.role)
          ? (accObj.role as UserRole)
          : 'RECEPTIONIST';
      list.push({
        key,
        name: accObj.fullName?.[language] || accObj.fullName?.ar || accObj.username,
        roleLabel: getRoleLabel(accRoleKey),
        position: accObj.username,
        specialty: CENTER_INFO.name[language],
        schedule: accObj.schedule,
        username: accObj.username,
        accountId: accObj.id,
        isDoctor: false,
      });
    }

    return list;
  })();

  const currentPatientWaitlistOffer = (() => {
    const targetPhone = (data.phone || currentPatientRecord?.phone || '').trim();
    const targetName = (data.fullName || currentPatientRecord?.fullName || '').trim();

    const matchEntry = data.waitlistEntries.find(
      (w) =>
        (targetPhone && w.phone && w.phone.trim() === targetPhone) ||
        (targetName && w.fullName.trim() === targetName)
    );

    if (matchEntry && waitlistOffersMap[matchEntry.id]) {
      return waitlistOffersMap[matchEntry.id];
    }

    const offersList = Object.values(waitlistOffersMap);
    return (
      offersList.find((o) => o.status === 'SENT') ||
      offersList[offersList.length - 1] ||
      null
    );
  })();

  const handleSendWaitlistDepositOffer = (offer: WaitlistDepositOffer) => {
    setWaitlistOffersMap((prev) => {
      const next = { ...prev, [offer.entryId]: offer };
      persistWaitlistOffers(next);
      return next;
    });

    const targetEntry = data.waitlistEntries.find((w) => w.id === offer.entryId);
    const nowMs = Date.now();
    const notif = {
      id: `notif-wl-${nowMs}`,
      titleAr: 'طلب دفع عربون لتثبيت الحجز',
      titleEn: 'Deposit Offer for Booking Confirmation',
      bodyAr: `${targetEntry?.fullName || 'مراجع'}: ${offer.message} (الموعد المقترح: ${offer.selectedSlot})`,
      bodyEn: `${targetEntry?.fullName || 'Patient'}: ${offer.message} (Slot: ${offer.selectedSlot})`,
      time: nowMs,
      createdAt: nowMs,
      expiresAt: nowMs + NOTIFICATION_TTL_MS,
    } as unknown as ExpirableNotif;

    const nextNotifications = [notif, ...(data.liveNotifications || [])];
    data.setLiveNotifications(nextNotifications);
    void data.syncCollection('live_notifications', nextNotifications);
  };

  const handleSubmitWaitlistPaymentRef = (offer: WaitlistDepositOffer, paymentRef: string) => {
    const cleanRef = paymentRef.trim();
    if (!cleanRef) return;

    const nowIso = new Date().toISOString();
    const updatedOffer: WaitlistDepositOffer = {
      ...offer,
      paymentRef: cleanRef,
      updatedAt: nowIso,
    };

    setWaitlistOffersMap((prev) => {
      const next = { ...prev, [offer.entryId]: updatedOffer };
      persistWaitlistOffers(next);
      return next;
    });

    const targetEntry = data.waitlistEntries.find((w) => w.id === offer.entryId);
    const docObj = activeDoctorsList.find((d) => d.id === offer.doctorId);
    const specObj = specialties.find(
      (s) => s.id === (offer.specialtyId || targetEntry?.specialtyId)
    );

    const candidateName = targetEntry?.fullName || data.fullName || (isAr ? 'مراجع' : 'Patient');
    const candidatePhone = targetEntry?.phone || data.phone || '';

    const newPendingReq = {
      requestId: `req-wl-${offer.entryId}`,
      fullName: candidateName,
      age: Number(targetEntry?.age || data.age) || 25,
      phone: candidatePhone,
      specialtyId: offer.specialtyId || targetEntry?.specialtyId || activeSpecialty.id,
      specialtyName: specObj?.name[language] || activeSpecialty.name[language],
      doctorId: offer.doctorId || targetEntry?.doctorId,
      doctorName: getLocalizedLabel(docObj, language, ''),
      preferredSlot: offer.selectedSlot || targetEntry?.preferredSlot || 'اليوم',
      symptoms: `${
        targetEntry?.symptoms ||
        targetEntry?.note ||
        (isAr ? 'تثبيت من قائمة الانتظار' : 'Waitlist confirmation')
      } | ${isAr ? 'رقم إشعار شام كاش' : 'ShamCash Ref'}: ${cleanRef}`,
      depositAmount: offer.depositAmountSyp || DEPOSIT_AMOUNT_SYP,
      currency: 'SYP' as const,
      accountId: SHAMCASH_ACCOUNT_ID,
      createdAt: nowIso,
    } as PendingShamCashReq;

    const dedupedPending = (data.pendingRequests || []).filter(
      (item) =>
        item.requestId !== newPendingReq.requestId && !isSamePerson(item, newPendingReq)
    );
    const nextPending = [newPendingReq, ...dedupedPending];
    data.setPendingRequests(nextPending);
    void data.syncCollection('pending_shamcash_requests', nextPending);

    const nowMs = Date.now();
    const notif = {
      id: `notif-pay-${nowMs}`,
      titleAr: 'إشعار دفع عربون من قائمة الانتظار',
      titleEn: 'Waitlist Deposit Payment Ref Submitted',
      bodyAr: `${newPendingReq.fullName} أرسل رقم العملية: ${cleanRef} (الموعد: ${newPendingReq.preferredSlot})`,
      bodyEn: `${newPendingReq.fullName} submitted ref: ${cleanRef} (Slot: ${newPendingReq.preferredSlot})`,
      time: nowMs,
      createdAt: nowMs,
      expiresAt: nowMs + NOTIFICATION_TTL_MS,
    } as unknown as ExpirableNotif;

    const nextNotifications = [notif, ...(data.liveNotifications || [])];
    data.setLiveNotifications(nextNotifications);
    void data.syncCollection('live_notifications', nextNotifications);
  };

  const handleConfirmWaitlistDepositAndBook = (
    entry: WaitlistEntryItem,
    offer: WaitlistDepositOffer
  ) => {
    const confirmedOffer: WaitlistDepositOffer = { ...offer, status: 'PAID_CONFIRMED' };
    setWaitlistOffersMap((prev) => {
      const next = { ...prev, [entry.id]: confirmedOffer };
      persistWaitlistOffers(next);
      return next;
    });

    const chosenSlot = offer.selectedSlot || entry.preferredSlot || 'اليوم';
    const existingPatient = patients.find((p) => isSamePerson(p, entry));

    if (existingPatient) {
      updatePatientStage(existingPatient.id, 'BOOKED');
      data.handleReceptionReplyToPatient(existingPatient.id, {
        message: confirmedOffer.message,
        suggestedSlot: chosenSlot,
        status: 'CONFIRMED',
        updatedAt: new Date().toLocaleTimeString(isAr ? 'ar-SY' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } else {
      const created = registerWalkInPatient({
        fullName: entry.fullName,
        age: Number(entry.age) || 25,
        phone: entry.phone,
        specialtyId: offer.specialtyId || entry.specialtyId || activeSpecialty.id,
        symptoms:
          entry.symptoms ||
          entry.note ||
          (isAr
            ? `تثبيت حجز من قائمة الانتظار بعد دفع العربون (${chosenSlot})`
            : `Confirmed from waitlist after deposit (${chosenSlot})`),
        journeyStage: 'BOOKED',
        depositConfirmed: true,
        depositAmount: offer.depositAmountSyp || DEPOSIT_AMOUNT_SYP,
      });

      data.handleReceptionReplyToPatient(created.id, {
        message: confirmedOffer.message,
        suggestedSlot: chosenSlot,
        status: 'CONFIRMED',
        updatedAt: new Date().toLocaleTimeString(isAr ? 'ar-SY' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    }

    if (offer.doctorId && chosenSlot) {
      data.consumeDoctorSlot(offer.doctorId, chosenSlot);
    }

    const cleanedPending = (data.pendingRequests || []).filter(
      (item) => item.requestId !== `req-wl-${entry.id}` && !isSamePerson(item, entry)
    );
    data.setPendingRequests(cleanedPending);
    void data.syncCollection('pending_shamcash_requests', cleanedPending);

    data.handleRemoveWaitlistEntry(entry.id);
  };

  const handleApproveBookingRequestWithOfferSync = (reqItem: PendingShamCashReq) => {
    data.handleApproveBooking(reqItem);

    setWaitlistOffersMap((prev) => {
      const entries = Object.entries(prev);
      if (entries.length === 0) return prev;
      let changed = false;
      const next: Record<string, WaitlistDepositOffer> = { ...prev };
      for (const [key, offer] of entries) {
        const refMatch = offer.paymentRef && reqItem.symptoms?.includes(offer.paymentRef);
        const slotMatch = offer.selectedSlot === reqItem.preferredSlot;
        if (refMatch || (offer.status === 'SENT' && slotMatch)) {
          next[key] = { ...offer, status: 'PAID_CONFIRMED', updatedAt: new Date().toISOString() };
          changed = true;
        }
      }
      if (changed) persistWaitlistOffers(next);
      return changed ? next : prev;
    });
  };

  const cardClasses = isEmergency
    ? isDark
      ? 'rounded-2xl border border-rose-500/60 bg-rose-950/35 text-white shadow-md min-w-0'
      : 'rounded-2xl border border-rose-500 bg-rose-50 text-black shadow-sm min-w-0'
    : isDark
    ? 'rounded-2xl border border-[#262626] bg-[#121212] text-white shadow-md min-w-0'
    : 'rounded-2xl border border-[#d89aa8] bg-white text-black shadow-xs min-w-0';

  const subCardClasses = isDark
    ? 'rounded-xl border border-[#262626] bg-[#171717] text-white min-w-0'
    : 'rounded-xl border border-[#e3a7b5]/90 bg-[#fdf2f4]/85 text-black min-w-0';

  const inputClasses = isDark
    ? 'w-full min-w-0 rounded-xl border border-[#262626] bg-[#0a0a0a] px-3 py-2 text-xs font-bold text-white placeholder:text-neutral-300 focus:border-[#a8324c] focus:outline-none transition sm:px-3.5'
    : 'w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-black placeholder:text-neutral-600 focus:border-[#7f1d32] focus:outline-none transition sm:px-3.5';

  const compactInputClasses = isDark
    ? 'w-full min-w-0 rounded-xl border border-[#262626] bg-[#0a0a0a] px-3 py-1.5 text-xs font-bold text-white placeholder:text-neutral-300 focus:border-[#a8324c] focus:outline-none transition'
    : 'w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-black placeholder:text-neutral-600 focus:border-[#7f1d32] focus:outline-none transition';

  const burgundyBannerStyle: React.CSSProperties = {
    background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 52%, #a8324c 100%)',
    color: '#ffffff',
  };

  if (!session) {
    return <WelcomeGate isDark={isDark} onToggleTheme={toggleTheme} />;
  }

  const sessionDisplayName = getSessionDisplayName(isAr ? 'مستخدم' : 'User');

  const selectedReportPatient = (() => {
    if (!selectedPatientReportId) return null;
    const found = patients.find((p) => p.id === selectedPatientReportId) || null;
    if (!found || (activeViewRole === 'PATIENT' && !data.ownPatientIds.includes(found.id))) {
      return null;
    }
    return found;
  })();

  const selectedPatient = doctorPatients.find((p) => p.id === activePatientId) || doctorPatients[0];

  const triggerMonthlyPdf = (opts?: {
    doctorId?: string;
    doctorName?: string;
    doctorTitle?: string;
    includeAllDoctors?: boolean;
  }) =>
    downloadMonthlyReportPdf({
      reportMonth,
      targetDocId: opts?.doctorId,
      targetDocName:
        opts?.doctorName ||
        (opts?.includeAllDoctors ? 'جميع أطباء المركز' : sessionDisplayName),
      targetDocTitle:
        opts?.doctorTitle ||
        (opts?.includeAllDoctors ? getRoleLabel('ADMIN') : getRoleLabel('DOCTOR')),
      includeAllDoctors: opts?.includeAllDoctors,
      issuerName: session?.fullName?.ar || sessionDisplayName,
      issuerRole: activeViewRole,
      activeSpecialtyId: activeSpecialty.id,
      activeDoctors: activeDoctorsList as never,
      patients,
      allFinancialEntries: data.allFinancialEntries,
      isShamCashOrSypRecord: data.isShamCashOrSypRecord,
      currencyLabel,
    });

  const notifications: ExpirableNotif[] = data.liveNotifications || [];
  const safeFinancialEntries = Array.isArray(data.allFinancialEntries)
    ? data.allFinancialEntries
    : Array.isArray(financials)
    ? financials
    : [];

  const dockItems = [
    {
      key: 'center',
      label: CENTER_INFO.name[language],
      href: '#top',
      external: false,
      bgClass: 'bg-white ring-2 ring-[#a8324c]/70',
      content: (
        <img
          src={CENTER_LOGO_IMG}
          alt={CENTER_INFO.name[language]}
          className="h-7 w-7 object-contain"
        />
      ),
    },
    {
      key: 'phone',
      label: isAr ? 'اتصال' : 'Call',
      href: 'tel:0991343556',
      external: false,
      bgClass: 'bg-[#0ea5e9] text-white',
      content: <Phone className="h-4 w-4" />,
    },
    {
      key: 'whatsapp',
      label: isAr ? 'واتساب' : 'WhatsApp',
      href: 'https://wa.me/963991343556',
      external: true,
      bgClass: 'bg-[#25d366] text-white',
      content: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15l-1.2 4.4 4.5-1.2A10 10 0 1 0 12 2zm5.5 14.3c-.2.6-1.3 1.2-1.8 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.6-.6-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.4.2.5.8 1.8.8 1.9.1.1.1.3 0 .5-.1.2-.2.3-.3.5l-.5.6c-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.8.9 2.1 1 .3.1.5.2.6.3.1.2.1.8-.1 1.4z" />
        </svg>
      ),
    },
    {
      key: 'email',
      label: isAr ? 'بريد' : 'Email',
      href: 'mailto:dr_ruba_center@gmail.com',
      external: false,
      bgClass: 'bg-[#ea4335] text-white',
      content: <Mail className="h-4 w-4" />,
    },
    {
      key: 'instagram',
      label: isAr ? 'إنستغرام' : 'Instagram',
      href: 'https://www.instagram.com/drrubaalmokdad?bqrl=MWE3MW9zdXN3M3UycQ==',
      external: true,
      bgClass: 'bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white',
      content: (
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 stroke-current"
          fill="none"
          strokeWidth="2.1"
          aria-hidden="true"
        >
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="3.8" />
          <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      key: 'facebook',
      label: isAr ? 'فيسبوك' : 'Facebook',
      href: 'https://www.facebook.com/share/1A4wuVUJRi/',
      external: true,
      bgClass: 'bg-[#1877f2] text-white',
      content: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H8v3.2h2.8V22h2.7z" />
        </svg>
      ),
    },
  ];

  return (
    <div
      id="top"
      dir={isAr ? 'rtl' : 'ltr'}
      className={`min-h-screen overflow-x-clip flex flex-col justify-between transition-colors duration-200 ${
        isEmergency
          ? isDark
            ? 'bg-rose-950/40 text-white'
            : 'bg-rose-100/70 text-black'
          : isDark
          ? 'bg-black text-white'
          : 'bg-slate-100 text-black'
      }`}
    >
      <div className="min-w-0">
        <div ref={topChromeRef} className="fixed inset-x-0 top-0 z-40">
          <AppHeader
            language={language}
            isDark={isDark}
            centerName={CENTER_INFO.name[language]}
            roleBadge={getRoleLabel(activeViewRole)}
            supervisorText={CENTER_INFO.supervisor?.[language] || ''}
            specialties={
              activeViewRole === 'DOCTOR'
                ? specialties.filter((s) => s.id === activeSpecialty.id)
                : specialties
            }
            activeSpecialtyId={activeSpecialty.id}
            onSelectSpecialty={(id) => {
              if (activeViewRole !== 'DOCTOR') {
                setSelectedSpecialtyId(id);
              }
            }}
            onToggleEmergency={() => {
              const next = clinicalContext !== 'EMERGENCY';
              setClinicalContext(next ? 'EMERGENCY' : 'ROUTINE');
              setEmergencyNotice(
                next ? (isAr ? 'تم تفعيل وضع الطوارئ.' : 'Emergency mode activated.') : null
              );
            }}
            onToggleTheme={toggleTheme}
            onToggleLanguage={toggleLanguage}
            onLogout={handleLogoutEverywhere}
          />

          {activeViewRole === 'ADMIN' && (
            <AdminOnlyStickyBar
              isAdmin={activeViewRole === 'ADMIN'}
              sections={ADMIN_STICKY_SECTIONS}
              activeId={activeStickySectionId}
              onSelect={handleAdminSectionSelect}
              mode="tabs"
              pinMode="sticky"
              headerHeight={0}
              enableScrollSpy={false}
              darkMode={isDark}
            />
          )}
        </div>

        <main
          style={{ paddingTop: `${topChromeHeight + 12}px` }}
          className="mx-auto w-full max-w-7xl min-w-0 space-y-3 px-2.5 pb-16 sm:space-y-4 sm:px-14 sm:pb-14"
        >
          {emergencyNotice && (
            <div
              style={burgundyBannerStyle}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d89aa8] px-3 py-2.5 text-xs font-black text-white sm:px-4"
            >
              <span className="min-w-0 wrap-break-word">{emergencyNotice}</span>
              <button
                type="button"
                onClick={() => setEmergencyNotice(null)}
                className="shrink-0 rounded-lg bg-white/20 px-3 py-1.5 text-white hover:bg-white/30 transition sm:px-2.5 sm:py-1"
              >
                {isAr ? 'إخفاء' : 'Dismiss'}
              </button>
            </div>
          )}

          {notifications.length > 0 && activeViewRole !== 'PATIENT' && (
            <section className={`overflow-hidden ${cardClasses}`}>
              <div
                style={burgundyBannerStyle}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-5"
              >
                <div className="flex items-center gap-2 text-xs font-black text-white">
                  <BellRing className="h-4 w-4 shrink-0 text-white" />
                  <span>{isAr ? 'إشعارات مباشرة' : 'Live Notifications'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    data.setLiveNotifications([]);
                    void data.syncCollection('live_notifications', []);
                  }}
                  className="shrink-0 rounded-md px-1.5 py-1 text-[11px] font-black text-white underline hover:opacity-85"
                >
                  {isAr ? 'إخفاء الكل' : 'Dismiss All'}
                </button>
              </div>
              <div className="space-y-2 p-3 sm:p-4">
                {notifications.map((n) => {
                  const rem = Math.max(
                    0,
                    Math.ceil(
                      (NOTIFICATION_TTL_MS -
                        (data.clockNowMs - resolveNotifTime(n, data.clockNowMs))) /
                        1000
                    )
                  );
                  return (
                    <div
                      key={n.id}
                      className={`flex flex-col items-start justify-between gap-2.5 p-3 text-xs sm:flex-row sm:items-center sm:gap-3 ${subCardClasses}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-black wrap-break-word">
                          {isAr ? n.titleAr : n.titleEn}
                        </div>
                        <div
                          className={`mt-0.5 font-semibold wrap-break-word ${
                            isDark ? 'text-white' : 'text-black'
                          }`}
                        >
                          {isAr ? n.bodyAr : n.bodyEn}
                        </div>
                      </div>
                      <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-black ${
                            isDark
                              ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2]'
                              : 'border-[#a8324c] bg-[#f9dce2] text-[#4a0e1c]'
                          }`}
                        >
                          <Timer className="h-3 w-3" />
                          {rem}s
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            data.setLiveNotifications((p) => p.filter((x) => x.id !== n.id))
                          }
                          className={`rounded-lg p-1.5 transition sm:p-1 ${
                            isDark ? 'hover:bg-[#262626]' : 'hover:bg-[#f5d0d8]/80'
                          }`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeViewRole !== 'ADMIN' && (
            <div id="admin-announcements" className="scroll-mt-32">
              <AnnouncementsSection
                language={language}
                isDark={isDark}
                cardClasses={cardClasses}
                subCardClasses={subCardClasses}
                refreshTrigger={announcementsRefreshKey}
              />
            </div>
          )}

          {(activeViewRole === 'PATIENT' ||
            (activeViewRole === 'ADMIN' && ['ALL', 'PATIENT'].includes(adminOverviewTab))) && (
            <div id="admin-patients" className="scroll-mt-32">
              <PatientBookingSection
                language={language}
                isDark={isDark}
                activeViewRole={activeViewRole}
                cardClasses={cardClasses}
                subCardClasses={subCardClasses}
                inputClasses={inputClasses}
                depositAmountSyp={DEPOSIT_AMOUNT_SYP}
                shamCashAccountId={SHAMCASH_ACCOUNT_ID}
                shamCashQrImage={SHAMCASH_QR_IMAGE}
                qrImgFailed={qrImgFailed}
                onQrImgError={() => setQrImgFailed(true)}
                copiedAccount={copiedAccount}
                onCopyAccountId={async () => {
                  try {
                    await navigator.clipboard.writeText(SHAMCASH_ACCOUNT_ID);
                  } catch {
                    // ignore
                  }
                  setCopiedAccount(true);
                  setTimeout(() => setCopiedAccount(false), 2500);
                }}
                currencyLabel={currencyLabel}
                lastBookingNote={
                  currentPatientWaitlistOffer?.message
                    ? `${currentPatientWaitlistOffer.message} (${currentPatientWaitlistOffer.selectedSlot})`
                    : data.lastBookingNote
                }
                waitlistDepositOffer={currentPatientWaitlistOffer}
                onSubmitWaitlistPaymentRef={handleSubmitWaitlistPaymentRef}
                fullName={data.fullName}
                onChangeFullName={data.setFullName}
                age={data.age}
                onChangeAge={data.setAge}
                phone={data.phone}
                onChangePhone={data.setPhone}
                preferredSlot={data.preferredSlot}
                onChangePreferredSlot={data.setPreferredSlot}
                specialtyDoctors={specialtyDoctors.map((d) => ({
                  ...d,
                  schedule: data.getDoctorSchedule(d as never),
                  slots: data.getDoctorAvailableSlots
                    ? data.getDoctorAvailableSlots(d as never)
                    : undefined,
                }))}
                selectedBookingDoctorId={selectedBookingDoctor?.id || ''}
                onChangePreferredDoctorId={data.setPreferredDoctorId}
                availableSlots={
                  selectedBookingDoctor && data.getDoctorAvailableSlots
                    ? data.getDoctorAvailableSlots(selectedBookingDoctor as never)
                    : undefined
                }
                onJoinWaitlist={data.handleJoinWaitlist}
                waitlistCount={data.waitlistEntries.length}
                symptoms={data.symptoms}
                onChangeSymptoms={data.setSymptoms}
                onSubmitBookingRequest={(e) =>
                  data.handleSubmitBookingRequest(e, selectedBookingDoctor as never)
                }
                currentPatientRecord={currentPatientRecord}
                currentPatientReply={
                  currentPatientRecord
                    ? data.receptionRepliesMap[currentPatientRecord.id] || null
                    : null
                }
                currentPatientSlot={
                  currentPatientRecord
                    ? data.confirmedPaymentsMap[currentPatientRecord.id]?.preferredSlot || null
                    : null
                }
                stageLabels={STAGE_LABELS}
                onOpenPatientReport={setSelectedPatientReportId}
              />
            </div>
          )}

          {(activeViewRole === 'RECEPTIONIST' ||
            (activeViewRole === 'ADMIN' && ['ALL', 'RECEPTIONIST'].includes(adminOverviewTab))) && (
            <div id="admin-staff" className="scroll-mt-32">
              <ReceptionSection
                language={language}
                isDark={isDark}
                cardClasses={cardClasses}
                subCardClasses={subCardClasses}
                compactInputClasses={compactInputClasses}
                patients={patients.map((pt) =>
                  data.receptionRepliesMap[pt.id]
                    ? ({ ...pt, receptionReply: data.receptionRepliesMap[pt.id] } as Patient)
                    : pt
                )}
                specialties={specialties}
                doctors={activeDoctorsList.map((doc) => ({
                  id: doc.id,
                  name: doc.name,
                  specialtyId: doc.specialtyId || activeSpecialty.id,
                  schedule: data.getDoctorSchedule(doc as never),
                  status: doc.status,
                  slots: data.getDoctorAvailableSlots
                    ? data.getDoctorAvailableSlots(doc as never)
                    : undefined,
                }))}
                confirmedPaymentsMap={data.confirmedPaymentsMap}
                stageLabels={STAGE_LABELS}
                currencyLabel={currencyLabel}
                onSelectPatientReport={setSelectedPatientReportId}
                onUpdatePatientStage={(id, stage) => {
                  updatePatientStage(id, stage);
                  void data.syncCollection('patient_stage_updates', {
                    patientId: id,
                    journeyStage: stage,
                  });
                }}
                onRegisterWalkInPatient={(input) => {
                  const existing = patients.find((p) => isSamePerson(p, input));
                  if (existing) {
                    updatePatientStage(existing.id, input.journeyStage || 'BOOKED');
                    if (input.receptionReply) {
                      data.handleReceptionReplyToPatient(existing.id, input.receptionReply);
                    }
                    return existing;
                  }
                  const created = registerWalkInPatient(input);
                  if (input.receptionReply) {
                    data.handleReceptionReplyToPatient(created.id, input.receptionReply);
                  }
                  return created;
                }}
                onReplyToPatient={data.handleReceptionReplyToPatient}
                onDeletePatient={(id) => {
                  const targetPt = patients.find((p) => p.id === id);
                  const slotToRelease =
                    (id && data.confirmedPaymentsMap[id]?.preferredSlot) ||
                    (targetPt as unknown as { appointmentSlot?: string; appointment_slot?: string })
                      ?.appointmentSlot ||
                    (targetPt as unknown as { appointmentSlot?: string; appointment_slot?: string })
                      ?.appointment_slot;
                  const docIdToRelease =
                    targetPt?.assignedDoctorId ||
                    (targetPt as unknown as { doctorId?: string })?.doctorId ||
                    activeDoctorForPortal?.id;
                  if (docIdToRelease && slotToRelease && data.releaseDoctorSlot) {
                    data.releaseDoctorSlot(docIdToRelease, slotToRelease);
                  }
                  deletePatientRecord(id);
                }}
                doctorAvailableSlotsMap={data.doctorSlotsMap}
                onUpdateDoctorAvailableSlots={data.updateDoctorAvailableSlots}
                onConsumeBookedSlot={(docId, slot) => data.consumeDoctorSlot(docId, slot)}
                waitlistEntries={data.waitlistEntries}
                onRemoveWaitlistEntry={data.handleRemoveWaitlistEntry}
                waitlistOffersMap={waitlistOffersMap}
                onSendWaitlistDepositOffer={handleSendWaitlistDepositOffer}
                onConfirmWaitlistDepositAndBook={handleConfirmWaitlistDepositAndBook}
                pendingBookingRequests={data.pendingRequests}
                canConfirmDeposit={canConfirmShamCashDeposit}
                onApproveBookingRequest={handleApproveBookingRequestWithOfferSync}
                onRejectBookingRequest={(id) => {
                  const next = data.pendingRequests.filter((i) => i.requestId !== id);
                  data.setPendingRequests(next);
                  void data.syncCollection('pending_shamcash_requests', next);
                }}
              />
            </div>
          )}

          {(activeViewRole === 'NURSE' ||
            (activeViewRole === 'ADMIN' && ['ALL', 'NURSE'].includes(adminOverviewTab))) && (
            <NursingSection
              language={language}
              isDark={isDark}
              cardClasses={cardClasses}
              inputClasses={inputClasses}
              compactInputClasses={compactInputClasses}
              patients={patients}
              nursePatientId={nursePatientId}
              onChangeNursePatientId={setNursePatientId}
              bloodPressure={bloodPressure}
              onChangeBloodPressure={setBloodPressure}
              heartRate={heartRate}
              onChangeHeartRate={setHeartRate}
              temperature={temperature}
              onChangeTemperature={setTemperature}
              oxygenSaturation={oxygenSaturation}
              onChangeOxygenSaturation={setOxygenSaturation}
              nursingNotes={nursingNotes}
              onChangeNursingNotes={setNursingNotes}
              onSaveVitals={(e) => {
                e.preventDefault();
                if (nursePatientId) {
                  updatePatientVitals(nursePatientId, {
                    bloodPressure,
                    heartRate,
                    temperature,
                    oxygenSaturation,
                    nursingNotes,
                  });
                }
              }}
            />
          )}

          {(activeViewRole === 'DOCTOR' ||
            (activeViewRole === 'ADMIN' && ['ALL', 'DOCTOR'].includes(adminOverviewTab))) && (
            <DoctorSection
              language={language}
              isDark={isDark}
              cardClasses={cardClasses}
              subCardClasses={subCardClasses}
              inputClasses={inputClasses}
              compactInputClasses={compactInputClasses}
              currencyLabel={currencyLabel}
              reportMonth={reportMonth}
              onChangeReportMonth={setReportMonth}
              onDownloadDoctorMonthlyReport={() =>
                triggerMonthlyPdf({
                  doctorId: activeDoctorForPortal?.id,
                  doctorName: activeDoctorForPortal?.name[language],
                  doctorTitle: activeDoctorForPortal?.title[language],
                })
              }
              doctorPatients={doctorPatients}
              activePatientId={activePatientId}
              onChangeActivePatientId={setActivePatientId}
              stageLabels={STAGE_LABELS}
              onSelectPatientReport={setSelectedPatientReportId}
              getSessionsCount={(pt) => data.getPatientSessionsTimeline(pt).length}
              visualMarker={visualMarker}
              onChangeVisualMarker={setVisualMarker}
              diagnosis={diagnosis}
              onChangeDiagnosis={setDiagnosis}
              healthStatusInput={healthStatusInput}
              onChangeHealthStatusInput={setHealthStatusInput}
              medicationsInput={medicationsInput}
              onChangeMedicationsInput={setMedicationsInput}
              visitNotes={visitNotes}
              onChangeVisitNotes={setVisitNotes}
              docExtraFieldTitle={docExtraFieldTitle}
              onChangeDocExtraFieldTitle={setDocExtraFieldTitle}
              docExtraFieldValue={docExtraFieldValue}
              onChangeDocExtraFieldValue={setDocExtraFieldValue}
              onAddDoctorCustomField={() => {
                if (!docExtraFieldTitle.trim() && !docExtraFieldValue.trim()) return;
                const next = [
                  {
                    id: `dcf-${Date.now()}`,
                    patientId: activePatientId,
                    patientName: selectedPatient?.fullName || '',
                    doctorName: sessionDisplayName,
                    date: new Date().toISOString().slice(0, 10),
                    customTitle: docExtraFieldTitle,
                    customValue: docExtraFieldValue,
                  },
                  ...data.doctorCustomEntries,
                ];
                data.setDoctorCustomEntries(next);
                void data.syncCollection('doctor_custom_entries', next);
                setDocExtraFieldTitle('');
                setDocExtraFieldValue('');
              }}
              doctorCustomEntries={data.doctorCustomEntries}
              onAddVisit={(e) => {
                e.preventDefault();
                if (!activePatientId || !diagnosis.trim()) return;
                addTreatmentVisit(activePatientId, {
                  specialtyId: activeSpecialty.id,
                  doctorId: activeDoctorForPortal?.id,
                  doctorName: activeDoctorForPortal?.name[language] || sessionDisplayName,
                  diagnosis: diagnosis.trim(),
                  notes: visitNotes.trim(),
                  visualMarker: visualMarker.trim() || undefined,
                });
                setDiagnosis('');
                setHealthStatusInput('');
                setMedicationsInput('');
                setVisitNotes('');
                setVisualMarker('');
              }}
              selectedPatient={selectedPatient}
              doctorDisplayName={activeDoctorForPortal?.name[language] || sessionDisplayName}
              doctorPortalSummary={data.getDoctorFinancialSummary(
                activeDoctorForPortal?.id,
                activeDoctorForPortal?.name[language]
              )}
              docFinAmount={docFinAmount}
              onChangeDocFinAmount={setDocFinAmount}
              docFinStatement={docFinStatement}
              onChangeDocFinStatement={setDocFinStatement}
              docFinDate={docFinDate}
              onChangeDocFinDate={setDocFinDate}
              docFinCurrency={docFinCurrency}
              onChangeDocFinCurrency={setDocFinCurrency}
              docFinType={docFinType}
              onChangeDocFinType={setDocFinType}
              onDoctorAddFinancial={(e) => {
                e.preventDefault();
                const amt = Number(docFinAmount);
                if (amt > 0) {
                  addFinancialRecord({
                    patientName: docFinStatement.trim() || 'حركة مالية للطبيب',
                    specialtyName: activeSpecialty.name[language],
                    type: docFinType,
                    amount: amt,
                    status: 'PAID',
                    doctorId: activeDoctorForPortal?.id,
                    doctorName: activeDoctorForPortal?.name[language],
                  });
                  setDocFinStatement('');
                  setDocFinAmount('');
                }
              }}
              isShamCashOrSypRecord={data.isShamCashOrSypRecord}
              editingFinId={editingFinId}
              editFinStatement={editFinStatement}
              onChangeEditFinStatement={setEditFinStatement}
              editFinAmount={editFinAmount}
              onChangeEditFinAmount={setEditFinAmount}
              editFinDate={editFinDate}
              onChangeEditFinDate={setEditFinDate}
              onStartEditingFinancial={(entry) => {
                if (entry.id) {
                  setEditingFinId(entry.id);
                  setEditFinStatement(entry.patientName);
                  setEditFinAmount(String(entry.amount));
                  setEditFinDate(entry.date || '');
                }
              }}
              onSaveEditingFinancial={(id) => {
                const next = {
                  ...data.financialEdits,
                  [id]: {
                    patientName: editFinStatement,
                    amount: Number(editFinAmount) || undefined,
                    date: editFinDate,
                  },
                };
                data.setFinancialEdits(next);
                void data.syncCollection('financial_edits', next);
                setEditingFinId(null);
              }}
              onCancelEditingFinancial={() => setEditingFinId(null)}
            />
          )}

          {activeViewRole === 'ADMIN' && ['ALL', 'MANAGEMENT'].includes(adminOverviewTab) && (
            <div id="admin-management" className="scroll-mt-32">
              <ManagementSection
                language={language}
                isDark={isDark}
                centerName={CENTER_INFO.name[language]}
                cardClasses={cardClasses}
                subCardClasses={subCardClasses}
                compactInputClasses={compactInputClasses}
                inputClasses={inputClasses}
                onAnnouncementsChanged={() => setAnnouncementsRefreshKey((k) => k + 1)}
                onNavigateAdminSection={handleAdminSectionSelect}
                showAnnouncementsSection={adminOverviewTab === 'ALL'}
                focusAnnouncementsManager={false}
                roleLabels={ROLE_LABELS}
                staffAccountRoles={STAFF_ACCOUNT_ROLES}
                specialties={specialties || []}
                activeDoctors={activeDoctorsList}
                reportMonth={reportMonth}
                onChangeReportMonth={setReportMonth}
                adminReportDoctorId={adminReportDoctorId}
                onChangeAdminReportDoctorId={setAdminReportDoctorId}
                onDownloadSelectedReport={() => {
                  if (adminReportDoctorId === 'ALL') {
                    return triggerMonthlyPdf({ includeAllDoctors: true });
                  }
                  const d = activeDoctorsList.find((x) => x.id === adminReportDoctorId);
                  if (d) {
                    triggerMonthlyPdf({
                      doctorId: d.id,
                      doctorName: d.name[language],
                      doctorTitle: d.title[language],
                    });
                  }
                }}
                accFullNameAr={accFullNameAr}
                onChangeAccFullNameAr={setAccFullNameAr}
                accFullNameEn={accFullNameEn}
                onChangeAccFullNameEn={setAccFullNameEn}
                accUsername={accUsername}
                onChangeAccUsername={setAccUsername}
                accPassword={accPassword}
                onChangeAccPassword={setAccPassword}
                accRole={accRole}
                onChangeAccRole={setAccRole}
                accSpecialtyId={accSpecialtyId}
                onChangeAccSpecialtyId={setAccSpecialtyId}
                accPhone={accPhone}
                onChangeAccPhone={setAccPhone}
                accSchedule={accSchedule}
                onChangeAccSchedule={setAccSchedule}
                onCreateAccount={(e: React.FormEvent) => {
                  e.preventDefault();
                  if (!accUsername.trim() || !accPassword.trim()) return;
                  const cleanPhone = accPhone.trim() || '0900000000';
                  const cleanSchedule = accSchedule.trim() || 'يومياً (9 ص - 5 م)';
                  const safeName = {
                    ar: accFullNameAr.trim() || accUsername.trim(),
                    en: accFullNameEn.trim() || accUsername.trim(),
                  };

                  void addAccount({
                    username: accUsername.trim(),
                    password: accPassword.trim(),
                    role: accRole,
                    fullName: safeName,
                    specialtyId: accRole === 'DOCTOR' ? accSpecialtyId : undefined,
                    phone: cleanPhone,
                    schedule: cleanSchedule,
                  } as never);

                  if (accRole !== 'DOCTOR') {
                    addStaff({
                      name: safeName,
                      role: accRole,
                      specialtyId: accSpecialtyId,
                      shift: mapShiftToEnum(cleanSchedule),
                    } as never);
                  }

                  setAccUsername('');
                  setAccPassword('');
                  setAccFullNameAr('');
                  setAccFullNameEn('');
                  setAccPhone('');
                }}
                onCreateSpecialty={handleCreateSpecialty}
                onUpdateSpecialty={handleUpdateSpecialty}
                onDeleteSpecialty={handleDeleteSpecialty}
                unifiedPeopleList={unifiedPeopleList}
                getDoctorFinancialSummary={(docId, docName) => {
                  const s = data.getDoctorFinancialSummary(docId, docName) as unknown as {
                    income?: number;
                    costs?: number;
                    net?: number;
                    totalIncomeSyp?: number;
                    totalExpenseSyp?: number;
                    netSyp?: number;
                  };
                  return {
                    income: s?.income ?? s?.totalIncomeSyp ?? 0,
                    costs: s?.costs ?? s?.totalExpenseSyp ?? 0,
                    net: s?.net ?? s?.netSyp ?? 0,
                  };
                }}
                editingScheduleKey={editingScheduleKey}
                draftScheduleValue={draftScheduleValue}
                onChangeDraftScheduleValue={setDraftScheduleValue}
                onStartEditSchedule={(person) => {
                  setEditingScheduleKey(person.key);
                  setDraftScheduleValue(person.schedule || '');
                }}
                onSaveDoctorSchedule={(person, newSched) => {
                  const next = { ...data.scheduleOverrides, [person.key]: newSched };
                  data.setScheduleOverrides(next);
                  void data.syncCollection('schedule_overrides', next);
                  if (person.accountId && ctxActions.updateAccountSchedule) {
                    ctxActions.updateAccountSchedule(person.accountId, newSched);
                  }
                  if (person.doctorId && ctxActions.updateDoctorSchedule) {
                    ctxActions.updateDoctorSchedule(person.doctorId, newSched);
                  }
                  if (person.staffId && ctxActions.updateStaffShift) {
                    ctxActions.updateStaffShift(person.staffId, newSched);
                  }
                  setEditingScheduleKey(null);
                }}
                onSelectProfileCard={setSelectedProfileCard}
                onDeletePerson={(person) => {
                  if (person.accountId && ctxActions.deleteAccount) {
                    ctxActions.deleteAccount(person.accountId);
                  }
                  if (person.doctorId) {
                    void deleteDoctor(person.doctorId);
                  }
                  if (person.staffId && ctxActions.deleteStaff) {
                    ctxActions.deleteStaff(person.staffId);
                  }
                }}
              />
            </div>
          )}

          {activeViewRole === 'ADMIN' && adminOverviewTab === 'ANNOUNCEMENTS' && (
            <section id="admin-announcements-manager" className={`scroll-mt-32 text-xs ${cardClasses}`}>
              <div
                style={burgundyBannerStyle}
                className="flex items-center justify-between gap-2 rounded-t-2xl border-b border-[#d89aa8]/70 px-4 py-3.5 sm:px-6"
              >
                <h3 className="text-sm font-black text-white">
                  {isAr
                    ? 'إدارة الإعلانات والعروض والميزات المؤقتة'
                    : 'Announcements, Offers & Temporary Features'}
                </h3>
              </div>
              <div id="admin-announcements" className="scroll-mt-32 p-4 sm:p-6">
                <AnnouncementsManager
                  language={language}
                  isDark={isDark}
                  cardClasses={cardClasses}
                  subCardClasses={subCardClasses}
                  inputClasses={inputClasses}
                  onChanged={() => setAnnouncementsRefreshKey((k) => k + 1)}
                />
              </div>
            </section>
          )}

          {activeViewRole === 'ADMIN' && ['ALL', 'FINANCE'].includes(adminOverviewTab) && (
            <div id="admin-financials" className="scroll-mt-32">
              <FinanceSectionAny
                language={language}
                isDark={isDark}
                cardClasses={cardClasses}
                subCardClasses={subCardClasses}
                compactInputClasses={compactInputClasses}
                currencyLabel={currencyLabel}
                reportMonth={reportMonth}
                onChangeReportMonth={setReportMonth}
                onDownloadAdminMonthlyReport={() => triggerMonthlyPdf({ includeAllDoctors: true })}
                specialties={specialties || []}
                doctors={activeDoctorsList}
                activeDoctors={activeDoctorsList}
                patients={patients || []}
                finDoctorId={finDoctorId}
                onChangeFinDoctorId={setFinDoctorId}
                finType={finType}
                onChangeFinType={setFinType}
                finCurrency={finCurrency}
                onChangeFinCurrency={setFinCurrency}
                finPatient={finPatient}
                onChangeFinPatient={setFinPatient}
                finAmount={finAmount}
                onChangeFinAmount={setFinAmount}
                onAddFinancial={(e: React.FormEvent) => {
                  e.preventDefault();
                  const amt = Number(finAmount);
                  if (amt > 0) {
                    const doc = activeDoctorsList.find((d) => d.id === finDoctorId);
                    addFinancialRecord({
                      patientName: finPatient.trim() || 'قيد مالي',
                      specialtyName: activeSpecialty.name[language],
                      type: finType,
                      amount: amt,
                      status: 'PAID',
                      doctorId: doc?.id,
                      doctorName: doc?.name[language],
                    });
                    setFinPatient('');
                    setFinAmount('');
                  }
                }}
                financials={safeFinancialEntries}
                financialRecords={safeFinancialEntries}
                records={safeFinancialEntries}
                entries={safeFinancialEntries}
                transactions={safeFinancialEntries}
                allFinancialEntries={safeFinancialEntries}
                isShamCashOrSypRecord={data.isShamCashOrSypRecord}
                editingFinId={editingFinId}
                editFinStatement={editFinStatement}
                onChangeEditFinStatement={setEditFinStatement}
                editFinAmount={editFinAmount}
                onChangeEditFinAmount={setEditFinAmount}
                editFinDate={editFinDate}
                onChangeEditFinDate={setEditFinDate}
                onStartEditingFinancial={(entry: {
                  id?: string;
                  patientName: string;
                  amount: number;
                  date?: string;
                }) => {
                  if (entry.id) {
                    setEditingFinId(entry.id);
                    setEditFinStatement(entry.patientName);
                    setEditFinAmount(String(entry.amount));
                    setEditFinDate(entry.date || '');
                  }
                }}
                onSaveEditingFinancial={(id: string) => {
                  const next = {
                    ...data.financialEdits,
                    [id]: {
                      patientName: editFinStatement,
                      amount: Number(editFinAmount) || undefined,
                      date: editFinDate,
                    },
                  };
                  data.setFinancialEdits(next);
                  void data.syncCollection('financial_edits', next);
                  setEditingFinId(null);
                }}
                onCancelEditingFinancial={() => setEditingFinId(null)}
              />
            </div>
          )}
        </main>
      </div>

      <footer
        className={`fixed inset-x-0 bottom-0 z-30 border-t px-4 py-2 text-center text-[11px] font-bold backdrop-blur-xs ${
          isDark
            ? 'border-[#262626] bg-[#121212]/95 text-neutral-300'
            : 'border-[#e3a7b5] bg-white/95 text-[#4a0e1c]'
        }`}
      >
        {CENTER_INFO.name[language]} • {JOURNEY_STEPS_ORDER.length}{' '}
        {isAr ? 'مراحل متابعة' : 'journey stages'}
      </footer>
      <aside
        aria-label={isAr ? 'معلومات وروابط التواصل' : 'Contact & Social Links'}
        className={`fixed z-40 flex items-center gap-2.5 rounded-2xl bg-white/90 px-3 py-2 shadow-lg backdrop-blur border border-black/10 bottom-3 left-1/2 -translate-x-1/2 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:translate-x-0 sm:flex-col sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none ${
          isAr ? 'sm:right-2.5 sm:left-auto' : 'sm:left-2.5 sm:right-auto'
        }`}
        style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}
      >
        {dockItems.map((item) => {
          const fallbackColors: Record<string, string> = {
            center: 'bg-[#f7f5f0] text-[#4a0e1c]',
            phone: 'bg-[#0f766e] text-white',
            whatsapp: 'bg-[#25d366] text-white',
            email: 'bg-[#7f1d32] text-white',
            instagram: 'bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white',
            facebook: 'bg-[#1877f2] text-white',
          };

          return (
            <a
              key={item.key}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer noopener' : undefined}
              title={item.label}
              aria-label={item.label}
              className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-lg transition-transform hover:scale-105 active:scale-95 ${
                item.bgClass || fallbackColors[item.key] || 'bg-white text-[#4a0e1c]'
              }`}
            >
              {item.content}
            </a>
          );
        })}
      </aside>

           


      {selectedReportPatient && (
        <PatientJourneyModalAny
          language={language}
          isDark={isDark}
          patient={selectedReportPatient}
          stageLabels={STAGE_LABELS}
          currencyLabel={currencyLabel}
          confirmedPayment={data.confirmedPaymentsMap[selectedReportPatient.id]}
          receptionReply={data.receptionRepliesMap[selectedReportPatient.id]}
          sessionsTimeline={data.getPatientSessionsTimeline(selectedReportPatient)}
          onClose={() => setSelectedPatientReportId(null)}
          onPrintReport={() =>
            printPatientJourneyReport({
              patient: selectedReportPatient,
              stageLabels: STAGE_LABELS,
              currencyLabel,
              confirmedPayment: data.confirmedPaymentsMap[selectedReportPatient.id],
              sessionsTimeline: data.getPatientSessionsTimeline(selectedReportPatient),
            } as never)
          }
        />
      )}

      {selectedProfileCard && (
        <ProfileDetailsModalAny
          language={language}
          isDark={isDark}
          profile={selectedProfileCard}
          specialties={specialties}
          getDoctorSchedule={data.getDoctorSchedule}
          getStaffSchedule={
            dataAny.getStaffSchedule || ((s: { shift?: string }) => s?.shift || '')
          }
          onClose={() => setSelectedProfileCard(null)}
        />
      )}
    </div>
  );
};
