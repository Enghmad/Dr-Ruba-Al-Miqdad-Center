import React, { useEffect, useMemo, useState } from 'react';
import {
  Stethoscope,
  UserCheck,
  ClipboardPlus,
  HeartHandshake,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Lock,
  User,
  KeyRound,
  Languages,
  Clock,
  LayoutDashboard,
  Layers,
  Route,
  Wallet,
  Settings,
  Calendar,
  Sun,
  Moon,
  Phone,
  MapPin,
  Mail,
  MessageCircle,
  CheckCircle2,
  Globe,
  Sparkles,
  Award,
} from 'lucide-react';
import { useMedical } from '../context/MedicalContext';
import { CENTER_INFO } from '../data/initialData';
import type { UserRole } from '../types/medical';

interface WelcomeGateProps {
  isDark?: boolean;
  onToggleTheme?: () => void;
}

type GateScreen = 'WELCOME' | 'LOGIN' | 'ABOUT';

interface EntryOption {
  role: UserRole;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  requiresCredentials: boolean;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}

interface SpecialtyDisplayItem {
  id: string;
  name: { ar: string; en: string };
  description: { ar: string; en: string };
}

const API_BASE =
  (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL ||
  'http://localhost:4000';

const FIXED_DEPOSIT_SYP = 100;
const CENTER_LOGO_IMG = '/center.png';

const FALLBACK_SPECIALTIES: SpecialtyDisplayItem[] = [
  {
    id: 'dental',
    name: { ar: 'طب الأسنان', en: 'Dentistry' },
    description: {
      ar: 'علاج الجذور، التركيبات، طب أسنان الأطفال، وتجميل الابتسامة.',
      en: 'Root canals, prosthetics, pediatric dentistry, and smile aesthetics.',
    },
  },
  {
    id: 'internal',
    name: { ar: 'الطب الباطني والداخلية', en: 'Internal Medicine' },
    description: {
      ar: 'تشخيص ومتابعة الأمراض الباطنية والسكري والضغط والهضم.',
      en: 'Diagnosis and follow-up of internal medicine, diabetes, hypertension, and GI.',
    },
  },
  {
    id: 'cardiology',
    name: { ar: 'أمراض القلب والشرايين', en: 'Cardiology' },
    description: {
      ar: 'تخطيط القلب، الإيكو، ومتابعة ضغط الدم والوقاية القلبية.',
      en: 'ECG, echo, blood pressure management, and cardiac prevention.',
    },
  },
  {
    id: 'neurology',
    name: { ar: 'الأمراض العصبية', en: 'Neurology' },
    description: {
      ar: 'علاج الصداع المزمن، الاعتلالات العصبية، واضطرابات التوازن.',
      en: 'Chronic headache, neuropathies, and balance disorders.',
    },
  },
  {
    id: 'dermatology',
    name: { ar: 'الجلدية والتجميل الطبي', en: 'Dermatology & Aesthetics' },
    description: {
      ar: 'العناية بالبشرة، علاج التصبغات، والإجراءات التجميلية الآمنة.',
      en: 'Skin care, pigmentation treatment, and safe aesthetic procedures.',
    },
  },
];

const SPECIALTY_KEYWORDS: Record<string, string[]> = {
  dental: ['dent', 'tooth', 'teeth', 'أسنان', 'اسنان', 'dental'],
  internal: ['intern', 'باطن', 'داخل', 'internal'],
  cardiology: ['cardio', 'heart', 'قلب', 'شرايين', 'cardiology'],
  neurology: ['neuro', 'nerve', 'عصب', 'أعصاب', 'اعصاب', 'neurology'],
  dermatology: ['derm', 'skin', 'cosmet', 'جلد', 'تجميل', 'dermatology'],
};

function normalizeSpecialtyBucket(specId: string, specNameText = ''): string {
  const combined = `${specId} ${specNameText}`.toLowerCase();
  for (const [bucket, words] of Object.entries(SPECIALTY_KEYWORDS)) {
    if (words.some((w) => combined.includes(w.toLowerCase()))) {
      return bucket;
    }
  }
  return specId;
}

const STAFF_PORTALS: EntryOption[] = [
  {
    role: 'ADMIN',
    labelAr: 'الإدارة العامة',
    labelEn: 'Administrator',
    descAr: 'إدارة الكوادر، الصلاحيات، والتقارير المالية',
    descEn: 'Staff, permissions & financial reports',
    requiresCredentials: true,
    icon: ShieldCheck,
  },
  {
    role: 'DOCTOR',
    labelAr: 'بوابة الطبيب',
    labelEn: 'Doctor Portal',
    descAr: 'متابعة المرضى، التشخيص، والخطط العلاجية',
    descEn: 'Patient follow-up, diagnosis & treatment',
    requiresCredentials: true,
    icon: Stethoscope,
  },
  {
    role: 'RECEPTIONIST',
    labelAr: 'الاستقبال والمواعيد',
    labelEn: 'Reception Desk',
    descAr: 'تنظيم الحجوزات، تأكيد الدفع، ومتابعة المراحل',
    descEn: 'Appointments, payment confirmation & flow',
    requiresCredentials: true,
    icon: UserCheck,
  },
  {
    role: 'NURSE',
    labelAr: 'التمريض والفرز',
    labelEn: 'Nursing & Triage',
    descAr: 'تسجيل العلامات الحيوية والفرز الأولي للحالات',
    descEn: 'Vital signs & initial clinical triage',
    requiresCredentials: true,
    icon: ClipboardPlus,
  },
];

const PATIENT_OPTION: EntryOption = {
  role: 'PATIENT',
  labelAr: 'بوابة المريض والحجز',
  labelEn: 'Patient Portal',
  descAr: 'حجز موعد ومتابعة حالة الزيارة مباشرة',
  descEn: 'Direct patient booking & journey tracking',
  requiresCredentials: false,
  icon: HeartHandshake,
};

const JOURNEY_STEPS = [
  {
    titleAr: '1. محجوز (بالانتظار)',
    titleEn: '1. Booked (Waiting)',
    subAr: 'الحالات المنتظرة',
    subEn: 'Active Patients',
    itemAr: 'تأكيد الموعد والدفع',
    itemEn: 'Deposit & Slot Queue',
  },
  {
    titleAr: '2. تسجيل الوصول',
    titleEn: '2. Checked-In',
    subAr: 'الحالات النشطة',
    subEn: 'Active Patients',
    itemAr: 'مكتب الاستقبال',
    itemEn: 'Reception Desk Check',
  },
  {
    titleAr: '3. الفرز والتمريض',
    titleEn: '3. Triaged (Vitals)',
    subAr: 'الحالات النشطة',
    subEn: 'Active Patients',
    itemAr: 'العلامات الحيوية',
    itemEn: 'Vitals & Triage Note',
  },
  {
    titleAr: '4. المعاينة الطبية',
    titleEn: '4. Consultation',
    subAr: 'الحالات النشطة',
    subEn: 'Active Patients',
    itemAr: 'فحص وتشخيص الطبيب',
    itemEn: 'Physician Exam',
  },
  {
    titleAr: '5. الخطة العلاجية',
    titleEn: '5. Treatment Plan',
    subAr: 'الحالات النشطة',
    subEn: 'Active Patients',
    itemAr: 'الوصفة والمتابعة',
    itemEn: 'Care & Follow-Up',
  },
  {
    titleAr: '6. التعافي والخروج',
    titleEn: '6. Recovered & Discharged',
    subAr: 'الحالات المكتملة',
    subEn: 'Completed Visits',
    itemAr: 'أرشفة التقرير الطبي',
    itemEn: 'Visit Summary Ready',
  },
];

const DAY_TOKENS: { keys: string[]; dayIndex: number }[] = [
  { keys: ['sun', 'sunday', 'الأحد', 'الاحد'], dayIndex: 0 },
  { keys: ['mon', 'monday', 'الإثنين', 'الاثنين', 'اثنين'], dayIndex: 1 },
  { keys: ['tue', 'tuesday', 'الثلاثاء', 'ثلاثاء'], dayIndex: 2 },
  { keys: ['wed', 'wednesday', 'الأربعاء', 'الاربعاء', 'أربعاء', 'اربعاء'], dayIndex: 3 },
  { keys: ['thu', 'thursday', 'الخميس', 'خميس'], dayIndex: 4 },
  { keys: ['fri', 'friday', 'الجمعة', 'جمعة'], dayIndex: 5 },
  { keys: ['sat', 'saturday', 'السبت', 'سبت'], dayIndex: 6 },
];

function extractScheduledDayIndices(scheduleText: string): number[] {
  const lower = (scheduleText || '').toLowerCase();
  const matched = new Set<number>();

  for (const entry of DAY_TOKENS) {
    if (entry.keys.some((k) => lower.includes(k.toLowerCase()))) {
      matched.add(entry.dayIndex);
    }
  }

  return Array.from(matched).sort((a, b) => a - b);
}

function getSuggestedDatesForSchedule(scheduleText: string, count = 6): string[] {
  const allowedDays = extractScheduledDayIndices(scheduleText);
  const dates: string[] = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  for (let i = 0; i < 30 && dates.length < count; i++) {
    const dayIdx = cursor.getDay();
    if (allowedDays.length === 0 || allowedDays.includes(dayIdx)) {
      const yyyy = cursor.getFullYear();
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const dd = String(cursor.getDate()).padStart(2, '0');
      dates.push(`${yyyy}-${mm}-${dd}`);
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

function applyThemeToDom(nextDark: boolean) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', nextDark);
  root.setAttribute('data-theme', nextDark ? 'dark' : 'light');
}

const FloatingSocialBar: React.FC<{ isAr: boolean }> = ({ isAr }) => {
  const items = [
    {
      key: 'facebook',
      label: isAr ? 'فيسبوك' : 'Facebook',
      href: 'https://www.facebook.com/share/1A4wuVUJRi/',
      bg: '#3b5998',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H8v3.2h2.8V22h2.7z" />
        </svg>
      ),
    },
    {
      key: 'instagram',
      label: isAr ? 'إنستغرام' : 'Instagram',
      href: 'https://www.instagram.com/drrubaalmokdad?bqrl=MWE3MW9zdXN3M3UycQ==',
      bg: 'linear-gradient(135deg, #f58529 0%, #dd2a7b 55%, #8134af 100%)',
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 stroke-current"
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
      key: 'whatsapp',
      label: isAr ? 'واتساب' : 'WhatsApp',
      href: 'https://wa.me/963991343556',
      bg: '#25d366',
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.14 6.44 2.14 11.9c0 1.75.46 3.45 1.33 4.95L2 22l5.3-1.39a9.86 9.86 0 0 0 4.74 1.2h.01c5.46 0 9.9-4.44 9.9-9.9 0-2.64-1.03-5.13-2.9-7A9.83 9.83 0 0 0 12.04 2zm5.76 14.03c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.15-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.83 2.03.9 2.18.08.15.13.32.03.52-.1.2-.15.32-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.13 1.01 2.09 1.32 2.39 1.47.3.15.48.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.34.08.13.08.74-.16 1.42z" />
        </svg>
      ),
    },
    {
      key: 'phone',
      label: isAr ? 'اتصال مباشر' : 'Call Center',
      href: 'tel:+963991343556',
      bg: '#0f5c78',
      icon: <Phone className="h-4 w-4 text-white" />,
    },
  ];

  return (
    <aside
      aria-label={isAr ? 'روابط التواصل السريعة' : 'Quick Social Links'}
      className={`fixed top-28 z-40 flex flex-col overflow-hidden rounded-lg border border-white/25 shadow-2xl ${
        isAr ? 'right-0 rounded-r-none' : 'left-0 rounded-l-none'
      }`}
    >
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target={item.key === 'phone' ? undefined : '_blank'}
          rel={item.key === 'phone' ? undefined : 'noreferrer'}
          title={item.label}
          aria-label={item.label}
          style={{ background: item.bg }}
          className="flex h-11 w-11 items-center justify-center text-white transition hover:w-12 hover:brightness-110"
        >
          {item.icon}
        </a>
      ))}
    </aside>
  );
};

export const WelcomeGate: React.FC<WelcomeGateProps> = ({ isDark, onToggleTheme }) => {
  const {
    language,
    toggleLanguage,
    specialties,
    selectedSpecialtyId,
    setSelectedSpecialtyId,
    doctors,
    patients,
    hasAdminAccount,
    registerAdminAccount,
    loginWithAccount,
    enterAsPatientGuest,
  } = useMedical();

  const [screen, setScreen] = useState<GateScreen>('WELCOME');
  const [selectedEntry, setSelectedEntry] = useState<EntryOption | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [localDark, setLocalDark] = useState<boolean>(() => {
    if (typeof isDark === 'boolean') return isDark;
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (typeof isDark === 'boolean') {
      setLocalDark(isDark);
    }
  }, [isDark]);

  const darkModeActive = typeof isDark === 'boolean' ? isDark : localDark;
  const isAr = language === 'ar';

  const effectiveSpecialties = useMemo<SpecialtyDisplayItem[]>(() => {
    const source = specialties.length > 0 ? specialties : FALLBACK_SPECIALTIES;
    const uniqueByBucket: SpecialtyDisplayItem[] = [];
    const seenBuckets = new Set<string>();

    for (const s of source) {
      const bucket = normalizeSpecialtyBucket(s.id, `${s.name?.ar || ''} ${s.name?.en || ''}`);
      if (!seenBuckets.has(bucket)) {
        seenBuckets.add(bucket);
        uniqueByBucket.push({
          id: s.id,
          name: {
            ar: s.name?.ar || '',
            en: s.name?.en || s.name?.ar || '',
          },
          description: {
            ar: s.description?.ar || '',
            en: s.description?.en || s.description?.ar || '',
          },
        });
      }
      if (uniqueByBucket.length === 5) break;
    }

    for (const fb of FALLBACK_SPECIALTIES) {
      if (uniqueByBucket.length >= 5) break;
      const bucket = normalizeSpecialtyBucket(fb.id, fb.name.ar);
      if (!seenBuckets.has(bucket)) {
        seenBuckets.add(bucket);
        uniqueByBucket.push(fb);
      }
    }

    return uniqueByBucket.slice(0, 5);
  }, [specialties]);

  const getDoctorsForSpecialty = (spec: SpecialtyDisplayItem) => {
    const targetBucket = normalizeSpecialtyBucket(
      spec.id,
      `${spec.name?.ar || ''} ${spec.name?.en || ''}`
    );
    const map = new Map<string, (typeof doctors)[number]>();

    for (const doc of doctors) {
      const byId = doc.specialtyId === spec.id;
      const docBucket = normalizeSpecialtyBucket(doc.specialtyId || '', '');
      const byBucket = docBucket === targetBucket;

      if (byId || byBucket) {
        map.set(doc.id, doc);
      }
    }

    return Array.from(map.values());
  };

  const handleToggleThemeClick = () => {
    const nextDark = !darkModeActive;
    setLocalDark(nextDark);
    applyThemeToDom(nextDark);
    onToggleTheme?.();
  };

  const handleLanguageSelect = (targetLang: 'ar' | 'en') => {
    if (language !== targetLang) {
      toggleLanguage();
    }
  };

  const [bookingSpecialtyId, setBookingSpecialtyId] = useState<string>(
    () => selectedSpecialtyId || effectiveSpecialties[0]?.id || ''
  );

  const filteredDoctors = useMemo(() => {
    if (!bookingSpecialtyId) return doctors;
    const matchedSpec = effectiveSpecialties.find((s) => s.id === bookingSpecialtyId);
    if (matchedSpec) {
      const bySpec = getDoctorsForSpecialty(matchedSpec);
      if (bySpec.length > 0) return bySpec;
    }
    return doctors.filter((d) => d.specialtyId === bookingSpecialtyId);
  }, [doctors, bookingSpecialtyId, effectiveSpecialties]);

  const [bookingDoctorId, setBookingDoctorId] = useState<string>(
    () => filteredDoctors[0]?.id || ''
  );

  const selectedDoctor = useMemo(
    () => filteredDoctors.find((d) => d.id === bookingDoctorId) || filteredDoctors[0] || null,
    [filteredDoctors, bookingDoctorId]
  );

  const doctorScheduleText = useMemo(() => {
    if (!selectedDoctor) return '';
    const sched = selectedDoctor.schedule as unknown;
    if (typeof sched === 'string') return sched;
    if (sched && typeof sched === 'object') {
      const obj = sched as { ar?: string; en?: string };
      return obj[language] || obj.ar || obj.en || '';
    }
    return '';
  }, [selectedDoctor, language]);

  const suggestedDates = useMemo(
    () => getSuggestedDatesForSchedule(doctorScheduleText, 6),
    [doctorScheduleText]
  );

  const [bookingDate, setBookingDate] = useState<string>(
    () => suggestedDates[0] || new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    if (selectedSpecialtyId && selectedSpecialtyId !== bookingSpecialtyId) {
      setBookingSpecialtyId(selectedSpecialtyId);
    }
  }, [selectedSpecialtyId, bookingSpecialtyId]);

  useEffect(() => {
    if (!filteredDoctors.some((d) => d.id === bookingDoctorId)) {
      setBookingDoctorId(filteredDoctors[0]?.id || '');
    }
  }, [filteredDoctors, bookingDoctorId]);

  useEffect(() => {
    if (suggestedDates.length > 0 && !suggestedDates.includes(bookingDate)) {
      setBookingDate(suggestedDates[0]);
    }
  }, [suggestedDates, bookingDate]);

  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [localHasAdmin, setLocalHasAdmin] = useState<boolean | null>(null);
  const [isRegisterAdminMode, setIsRegisterAdminMode] = useState(false);
  const [adminFullNameAr, setAdminFullNameAr] = useState('');
  const [adminFullNameEn, setAdminFullNameEn] = useState('');

  const effectiveHasAdmin = localHasAdmin !== null ? localHasAdmin : hasAdminAccount;
  const isAdminPortalWithoutAdmin = selectedEntry?.role === 'ADMIN' && !effectiveHasAdmin;

  useEffect(() => {
    let active = true;
    const checkAdminStatus = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/admin-status`);
        const data = await res.json();
        if (active && res.ok && typeof data.hasAdmin === 'boolean') {
          setLocalHasAdmin(data.hasAdmin);
          if (data.hasAdmin) {
            setIsRegisterAdminMode(false);
          }
        }
      } catch {
        if (active) setLocalHasAdmin(true);
      }
    };
    checkAdminStatus();
    return () => {
      active = false;
    };
  }, [screen, hasAdminAccount]);

  const openAboutPage = () => {
    setErrorMsg(null);
    setScreen('ABOUT');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const persistBookingSlot = () => {
    try {
      sessionStorage.setItem('selected_portal_role', 'PATIENT');
      if (bookingSpecialtyId) {
        sessionStorage.setItem('prefill_specialty_id', bookingSpecialtyId);
      }
      if (selectedDoctor?.id) {
        sessionStorage.setItem('prefill_doctor_id', selectedDoctor.id);
      }
      if (bookingDate) {
        sessionStorage.setItem('prefill_booking_date', bookingDate);
      }
      sessionStorage.setItem('fixed_deposit_syp', String(FIXED_DEPOSIT_SYP));
    } catch {
      // ignore
    }
  };

  const openDirectRolePage = (option: EntryOption) => {
    setErrorMsg(null);
    setIsRegisterAdminMode(false);
    if (!option.requiresCredentials) {
      persistBookingSlot();
      enterAsPatientGuest();
      return;
    }

    setSelectedEntry(option);
    setUsername('');
    setPassword('');
    setAdminFullNameAr('');
    setAdminFullNameEn('');
    setScreen('LOGIN');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry) return;
    setSubmitting(true);
    setErrorMsg(null);

    const targetRole: UserRole = selectedEntry.role;

    if (targetRole === 'ADMIN' && !effectiveHasAdmin && isRegisterAdminMode) {
      const cleanUser = username.trim().toLowerCase();
      const res = await registerAdminAccount({
        username: cleanUser,
        password,
        fullNameAr: adminFullNameAr.trim() || cleanUser,
        fullNameEn: adminFullNameEn.trim() || adminFullNameAr.trim() || cleanUser,
      });
      setSubmitting(false);

      if (!res.ok) {
        setErrorMsg(
          res.error ||
            (isAr ? 'تعذر إنشاء حساب المدير العام' : 'Failed to create admin account')
        );
        return;
      }

      setLocalHasAdmin(true);
      setIsRegisterAdminMode(false);
      try {
        sessionStorage.setItem('selected_portal_role', 'ADMIN');
      } catch {
        // ignore
      }
      return;
    }

    const res = await loginWithAccount(username.trim(), password, targetRole);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(
        res.error ||
          (isAr
            ? 'هذا الحساب غير مخوّل للدخول من هذه البوابة أو البيانات غير صحيحة'
            : 'Account is not authorized for this portal or credentials are invalid')
      );
      return;
    }

    try {
      sessionStorage.setItem('selected_portal_role', targetRole);
    } catch {
      // ignore
    }
  };

  const handleProceedToPatientBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingSpecialtyId || !selectedDoctor || !bookingDate) {
      setStatusFeedback(
        isAr
          ? 'يرجى اختيار التخصص والطبيب وتحديد التاريخ أولاً.'
          : 'Please select specialty, doctor, and appointment date first.'
      );
      return;
    }
    setStatusFeedback(null);
    persistBookingSlot();
    enterAsPatientGuest();
  };

  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const triageCount = patients.filter((p) => p.journeyStage === 'TRIAGED').length;
  const confirmedCount = patients.filter((p) => p.journeyStage !== 'BOOKED').length;

  const deepBurgundy = '#4a0e1c';
  const midBurgundy = '#7f1d32';
  const lightBurgundy = '#a8324c';

  const outerBg = darkModeActive ? '#000000' : '#f1e4e7';
  const shellBg = darkModeActive ? '#121212' : '#ffffff';
  const panelBg = darkModeActive ? '#171717' : '#fdf2f4';
  const rowTint = darkModeActive ? '#0a0a0a' : '#fdf2f4';
  const borderCol = darkModeActive ? '#262626' : '#e3a7b5';

  const textPrimary = darkModeActive ? '#fafafa' : '#0f172a';
  const textSecondary = darkModeActive ? '#e5e5e5' : '#1e293b';
  const textMuted = darkModeActive ? '#a3a3a3' : '#334155';
  const accentColor = darkModeActive ? '#e3a7b5' : midBurgundy;

  const heroSurfaceStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(90deg, #0a0a0a 0%, #171717 55%, #2b0d16 100%)',
        color: '#fafafa',
        borderColor: borderCol,
      }
    : {
        background: `linear-gradient(90deg, ${deepBurgundy} 0%, ${midBurgundy} 52%, ${lightBurgundy} 100%)`,
        color: '#ffffff',
        borderColor: borderCol,
      };

  const institutionalFooterStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(180deg, #1b090f 0%, #0d0608 100%)',
        borderColor: borderCol,
      }
    : {
        background: `linear-gradient(180deg, ${midBurgundy} 0%, ${deepBurgundy} 100%)`,
        borderColor: '#3b0814',
      };

  const priorityBadgeStyle: React.CSSProperties = {
    backgroundColor: darkModeActive ? '#000000' : '#ffffff',
    borderColor: darkModeActive ? '#262626' : '#e3a7b5',
  };

  const primaryActionBtnStyle: React.CSSProperties = {
    backgroundColor: midBurgundy,
    backgroundImage: `linear-gradient(90deg, ${deepBurgundy} 0%, ${midBurgundy} 55%, ${lightBurgundy} 100%)`,
    border: '1px solid #3b0814',
    color: '#ffffff',
  };

  const themeBtnStyle: React.CSSProperties = darkModeActive
    ? {
        backgroundColor: '#171717',
        color: '#f9dce2',
        borderColor: '#262626',
      }
    : {
        backgroundColor: '#fdf2f4',
        color: '#5c1222',
        borderColor: '#d89aa8',
      };

  const navItems = [
    {
      id: 'dashboard',
      labelAr: 'لوحة التحكم',
      labelEn: 'Dashboard',
      icon: LayoutDashboard,
      href: '#hero-banner',
      onClick: () => setScreen('WELCOME'),
      active: screen === 'WELCOME',
    },
    {
      id: 'specialties',
      labelAr: 'التخصصات والأطباء',
      labelEn: 'Specialties & Doctors',
      icon: Layers,
      href: '#specialties-doctors',
      onClick: () => setScreen('WELCOME'),
      active: false,
    },
    {
      id: 'schedule',
      labelAr: 'رحلة المريض',
      labelEn: 'Patient Journey',
      icon: Route,
      href: '#journey-section',
      onClick: () => setScreen('WELCOME'),
      active: false,
    },
    {
      id: 'shamcash',
      labelAr: 'تحديد الموعد والحجز',
      labelEn: 'Slot & Booking',
      icon: Wallet,
      href: '#shamcash-section',
      onClick: () => setScreen('WELCOME'),
      active: false,
    },
    {
      id: 'portals',
      labelAr: 'بوابات الدخول',
      labelEn: 'Role Portals',
      icon: Settings,
      href: '#portals-section',
      onClick: () => setScreen('WELCOME'),
      active: false,
    },
  ];

  const inputStyle: React.CSSProperties = {
    backgroundColor: darkModeActive ? '#000000' : '#ffffff',
    color: textPrimary,
    borderColor: darkModeActive ? '#262626' : '#94a3b8',
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        backgroundColor: outerBg,
        color: textPrimary,
      }}
      className="flex min-h-screen w-full flex-col text-xs transition-colors"
    >
      <header
        style={
          darkModeActive
            ? {
                background: 'linear-gradient(90deg, #000000 0%, #121212 52%, #1f070e 100%)',
                borderColor: borderCol,
              }
            : {
                background: 'linear-gradient(90deg, #fdf2f4 0%, #f9dce2 52%, #e3a7b5 100%)',
                borderColor: '#d89aa8',
              }
        }
        className="sticky top-0 z-30 border-b"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div
              style={priorityBadgeStyle}
              className="center-brand-logo flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border p-1 shadow-xs"
            >
              <img
                src={CENTER_LOGO_IMG}
                alt={CENTER_INFO.name[language]}
                className="h-full w-full rounded-lg object-contain"
              />
            </div>

            <div>
              <div
                style={{ color: darkModeActive ? '#fafafa' : '#3b0814' }}
                className="text-sm font-black sm:text-base"
              >
                {CENTER_INFO.name[language]}
              </div>
              <div
                style={{ color: darkModeActive ? '#e3a7b5' : '#6b1427' }}
                className="text-xs font-bold"
              >
                {isAr ? 'إشراف عام وإدارة طبية متكاملة' : 'Integrated Clinical Management'}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleToggleThemeClick}
              style={themeBtnStyle}
              aria-label={
                darkModeActive
                  ? isAr
                    ? 'تفعيل الوضع الفاتح'
                    : 'Switch to Light Mode'
                  : isAr
                  ? 'تفعيل الوضع الداكن'
                  : 'Switch to Dark Mode'
              }
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-black transition hover:brightness-105"
            >
              {darkModeActive ? (
                <>
                  <Sun style={{ color: accentColor }} className="h-3.5 w-3.5" />
                  <span>{isAr ? 'الوضع الفاتح' : 'Light'}</span>
                </>
              ) : (
                <>
                  <Moon style={{ color: accentColor }} className="h-3.5 w-3.5" />
                  <span>{isAr ? 'الوضع الداكن' : 'Dark'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              style={themeBtnStyle}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-black transition hover:brightness-105"
            >
              <Languages style={{ color: accentColor }} className="h-3.5 w-3.5" />
              <span>{isAr ? 'AR  EN' : 'EN  AR'}</span>
            </button>

            <button
              type="button"
              onClick={() => openDirectRolePage(STAFF_PORTALS[0])}
              style={primaryActionBtnStyle}
              className="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-black transition hover:brightness-105"
            >
              {isAr ? 'بوابة الإدارة' : 'ADMINISTRATOR'}
            </button>
          </div>
        </div>

        <div
          style={{
            backgroundColor: darkModeActive
              ? 'rgba(0, 0, 0, 0.85)'
              : 'rgba(253, 242, 244, 0.78)',
            borderColor: borderCol,
          }}
          className="border-t"
        >
          <div className="mx-auto flex max-w-7xl flex-nowrap items-center gap-5 overflow-x-auto px-4 py-2 sm:px-6">
            {navItems.map((nav) => {
              const Icon = nav.icon;
              return (
                <a
                  key={nav.id}
                  href={nav.href}
                  onClick={nav.onClick}
                  style={{
                    color: nav.active ? accentColor : textSecondary,
                    borderColor: nav.active ? accentColor : 'transparent',
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 pb-1 text-xs font-extrabold transition"
                >
                  <Icon
                    style={{ color: nav.active ? accentColor : textSecondary }}
                    className="h-3.5 w-3.5"
                  />
                  <span>{isAr ? nav.labelAr : nav.labelEn}</span>
                </a>
              );
            })}

            <button
              type="button"
              onClick={openAboutPage}
              style={{
                color: screen === 'ABOUT' ? accentColor : textSecondary,
                borderColor: screen === 'ABOUT' ? accentColor : 'transparent',
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 pb-1 text-xs font-extrabold transition"
            >
              <Sparkles
                style={{ color: screen === 'ABOUT' ? accentColor : textSecondary }}
                className="h-3.5 w-3.5"
              />
              <span>{isAr ? 'نبذة عنا' : 'About Us'}</span>
            </button>
          </div>
        </div>
      </header>

      {screen === 'WELCOME' ? (
        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-3 sm:px-6 sm:py-4">
          <div
            style={{
              backgroundColor: shellBg,
              borderColor: borderCol,
            }}
            className="divide-y overflow-hidden rounded-2xl border shadow-xs"
          >
            <section
              id="hero-banner"
              style={heroSurfaceStyle}
              className="relative overflow-hidden border-b"
            >
              <div className="relative z-10 space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      style={priorityBadgeStyle}
                      className="center-brand-logo flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border p-1.5 shadow-xs"
                    >
                      <img
                        src={CENTER_LOGO_IMG}
                        alt={CENTER_INFO.name[language]}
                        className="h-full w-full rounded-lg object-contain"
                      />
                    </div>

                    <div>
                      <h1 style={{ color: '#ffffff' }} className="text-lg font-black sm:text-xl">
                        {isAr
                          ? `رعايتك الصحية أولويتنا — ${CENTER_INFO.name.ar}`
                          : 'Our Patient Care is Our Priority'}
                      </h1>
                      <p
                        style={{ color: darkModeActive ? '#f9dce2' : '#fdf2f4' }}
                        className="mt-0.5 text-xs font-semibold"
                      >
                        {isAr
                          ? 'اختر التخصص والطبيب وحدد التاريخ ثم انتقل لإكمال بيانات الحجز.'
                          : 'Select specialty and doctor, pick the appointment date, then proceed to booking.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDirectRolePage(PATIENT_OPTION)}
                    style={
                      darkModeActive
                        ? {
                            backgroundColor: '#000000',
                            color: '#f9dce2',
                            borderColor: '#a8324c',
                          }
                        : {
                            backgroundColor: '#ffffff',
                            color: deepBurgundy,
                            borderColor: '#e3a7b5',
                          }
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-black shadow-xs transition hover:brightness-105"
                  >
                    <span>{isAr ? 'حجز موعد سريع' : 'Quick Appointment'}</span>
                    <BackIcon className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div
                    style={{
                      backgroundColor: darkModeActive
                        ? 'rgba(0, 0, 0, 0.55)'
                        : 'rgba(59, 8, 20, 0.45)',
                      borderColor: 'rgba(249, 220, 226, 0.35)',
                    }}
                    className="rounded-lg border px-3 py-2"
                  >
                    <div style={{ color: '#fdf2f4' }} className="text-xs font-bold">
                      {isAr ? 'التخصصات النشطة' : 'Active Specialties'}
                    </div>
                    <div style={{ color: '#ffffff' }} className="mt-0.5 text-base font-black">
                      {effectiveSpecialties.length}
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: darkModeActive
                        ? 'rgba(0, 0, 0, 0.55)'
                        : 'rgba(59, 8, 20, 0.45)',
                      borderColor: 'rgba(249, 220, 226, 0.35)',
                    }}
                    className="rounded-lg border px-3 py-2"
                  >
                    <div style={{ color: '#fdf2f4' }} className="text-xs font-bold">
                      {isAr ? 'المواعيد المجدولة' : 'Scheduled Visits'}
                    </div>
                    <div style={{ color: '#ffffff' }} className="mt-0.5 text-base font-black">
                      {patients.length}
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: darkModeActive
                        ? 'rgba(0, 0, 0, 0.55)'
                        : 'rgba(59, 8, 20, 0.45)',
                      borderColor: 'rgba(249, 220, 226, 0.35)',
                    }}
                    className="rounded-lg border px-3 py-2"
                  >
                    <div style={{ color: '#fdf2f4' }} className="text-xs font-bold">
                      {isAr ? 'الدفعات المؤكدة' : 'Confirmed Deposits'}
                    </div>
                    <div style={{ color: '#ffffff' }} className="mt-0.5 text-base font-black">
                      {confirmedCount}
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: darkModeActive
                        ? 'rgba(0, 0, 0, 0.55)'
                        : 'rgba(59, 8, 20, 0.45)',
                      borderColor: 'rgba(249, 220, 226, 0.35)',
                    }}
                    className="rounded-lg border px-3 py-2"
                  >
                    <div style={{ color: '#fdf2f4' }} className="text-xs font-bold">
                      {isAr ? 'الفرز المباشر' : 'Live Triage'}
                    </div>
                    <div style={{ color: '#ffffff' }} className="mt-0.5 text-base font-black">
                      {triageCount}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section id="journey-section" className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 style={{ color: textPrimary }} className="text-sm font-black sm:text-base">
                    {isAr ? 'مراحل رحلة المريض' : 'Patient Journey Stages'}
                  </h2>
                  <p style={{ color: textMuted }} className="text-xs font-semibold">
                    {isAr
                      ? 'متابعة الحالة من الحجز وتأكيد العربون حتى الفرز والمعاينة والخروج.'
                      : 'Track progress from booking and deposit confirmation to triage, exam, and discharge.'}
                  </p>
                </div>
                <span
                  style={{
                    backgroundColor: rowTint,
                    color: textSecondary,
                    borderColor: borderCol,
                  }}
                  className="rounded-md border px-2.5 py-1 text-xs font-extrabold"
                >
                  {isAr ? `${patients.length} سجل مراجع` : `${patients.length} Patient Records`}
                </span>
              </div>

              <div
                style={{ borderColor: borderCol }}
                className="grid grid-cols-1 divide-y overflow-hidden rounded-xl border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-6"
              >
                {JOURNEY_STEPS.map((step, idx) => (
                  <div
                    key={step.titleEn}
                    style={{
                      backgroundColor: idx % 2 === 0 ? shellBg : rowTint,
                      borderColor: borderCol,
                    }}
                    className="p-3 sm:border-e last:border-e-0"
                  >
                    <div style={{ color: accentColor }} className="text-xs font-black">
                      {isAr ? step.titleAr : step.titleEn}
                    </div>
                    <div style={{ color: textPrimary }} className="mt-1 text-xs font-extrabold">
                      {isAr ? step.subAr : step.subEn}
                    </div>
                    <div style={{ color: textMuted }} className="mt-0.5 text-xs font-semibold">
                      {isAr ? step.itemAr : step.itemEn}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="shamcash-section" className="p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div
                  style={{
                    backgroundColor: panelBg,
                    borderColor: borderCol,
                  }}
                  className="rounded-xl border p-4 sm:p-5 lg:col-span-6"
                >
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 style={{ color: textPrimary }} className="text-base font-black sm:text-lg">
                        {isAr
                          ? 'تحديد التخصص والطبيب وتاريخ الموعد'
                          : 'Select Specialty, Doctor & Date'}
                      </h2>
                      <p style={{ color: textMuted }} className="mt-0.5 text-xs font-semibold">
                        {isAr
                          ? 'حدد الموعد المناسب هنا ثم انتقل إلى واجهة المريض لإدخال الاسم والرقم والعمر وشام كاش.'
                          : 'Pick your slot and date here, then continue to the Patient Portal for details & ShamCash.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDirectRolePage(PATIENT_OPTION)}
                      style={primaryActionBtnStyle}
                      className="rounded-lg px-3 py-1.5 text-xs font-black transition hover:brightness-105"
                    >
                      {isAr ? 'بوابة المريض' : 'Patient Portal'}
                    </button>
                  </div>

                  <form onSubmit={handleProceedToPatientBooking} className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          style={{ color: textSecondary }}
                          className="mb-1 block text-xs font-bold"
                        >
                          {isAr ? '1. اختر التخصص' : '1. Select Specialty'}
                        </label>
                        <select
                          value={bookingSpecialtyId}
                          onChange={(e) => {
                            const nextSpecId = e.target.value;
                            setBookingSpecialtyId(nextSpecId);
                            setSelectedSpecialtyId(nextSpecId);
                          }}
                          style={inputStyle}
                          className="w-full rounded-xl border px-3 py-2 text-xs font-bold"
                        >
                          {effectiveSpecialties.map((spec) => (
                            <option key={spec.id} value={spec.id}>
                              {spec.name[language]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          style={{ color: textSecondary }}
                          className="mb-1 block text-xs font-bold"
                        >
                          {isAr ? '2. اختر الطبيب' : '2. Select Doctor'}
                        </label>
                        <select
                          value={selectedDoctor?.id || ''}
                          onChange={(e) => setBookingDoctorId(e.target.value)}
                          style={inputStyle}
                          className="w-full rounded-xl border px-3 py-2 text-xs font-bold"
                        >
                          {filteredDoctors.map((doc) => (
                            <option key={doc.id} value={doc.id}>
                              {doc.name[language]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {selectedDoctor && (
                      <div
                        style={{ backgroundColor: shellBg, borderColor: borderCol }}
                        className="space-y-2 rounded-xl border p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                          <span
                            style={{ color: textPrimary }}
                            className="inline-flex items-center gap-1.5 font-black"
                          >
                            <Clock style={{ color: accentColor }} className="h-3.5 w-3.5" />
                            <span>
                              {isAr
                                ? `أوقات الحجز المناسبة لـ ${selectedDoctor.name[language]}: `
                                : `Suitable times for ${selectedDoctor.name[language]}: `}
                            </span>
                          </span>
                          <span style={{ color: accentColor }} className="font-black">
                            {doctorScheduleText ||
                              (isAr ? 'حسب مواعيد الطبيب' : 'Per doctor schedule')}
                          </span>
                        </div>

                        {suggestedDates.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {suggestedDates.map((dStr) => {
                              const activeDate = bookingDate === dStr;
                              return (
                                <button
                                  key={dStr}
                                  type="button"
                                  onClick={() => setBookingDate(dStr)}
                                  style={
                                    activeDate
                                      ? primaryActionBtnStyle
                                      : {
                                          backgroundColor: panelBg,
                                          color: textSecondary,
                                          borderColor: borderCol,
                                        }
                                  }
                                  className="rounded-md border px-2 py-1 font-mono text-xs font-bold transition"
                                >
                                  {dStr}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          style={{ color: textSecondary }}
                          className="mb-1 flex items-center gap-1 text-xs font-bold"
                        >
                          <Calendar style={{ color: accentColor }} className="h-3.5 w-3.5" />
                          <span>{isAr ? '3. حدد تاريخ الموعد' : '3. Appointment Date'}</span>
                        </label>
                        <input
                          type="date"
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                          style={inputStyle}
                          className="w-full rounded-xl border px-3 py-2 text-xs font-bold"
                        />
                      </div>

                      <div>
                        <label
                          style={{ color: textSecondary }}
                          className="mb-1 block text-xs font-bold"
                        >
                          {isAr ? 'مبلغ العربون (ثابت)' : 'Deposit Amount (Fixed)'}
                        </label>
                        <input
                          type="text"
                          readOnly
                          value={`${FIXED_DEPOSIT_SYP} ${isAr ? 'ل.س' : 'SYP'}`}
                          style={{
                            ...inputStyle,
                            fontWeight: 900,
                            cursor: 'not-allowed',
                          }}
                          className="w-full rounded-xl border px-3 py-2 text-xs font-black"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      style={primaryActionBtnStyle}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition hover:brightness-105"
                    >
                      <span>{isAr ? 'الانتقال إلى الحجز' : 'Proceed to Booking'}</span>
                      <BackIcon className="h-4 w-4" />
                    </button>

                    {statusFeedback && (
                      <div
                        style={
                          darkModeActive
                            ? {
                                backgroundColor: 'rgba(127, 29, 50, 0.25)',
                                borderColor: '#a8324c',
                                color: '#f9dce2',
                              }
                            : {
                                backgroundColor: '#f9dce2',
                                borderColor: midBurgundy,
                                color: '#4a0e1c',
                              }
                        }
                        className="rounded-xl border px-3 py-2 text-xs font-bold"
                      >
                        {statusFeedback}
                      </div>
                    )}
                  </form>
                </div>

                <div
                  id="specialties-doctors"
                  style={{
                    backgroundColor: shellBg,
                    borderColor: borderCol,
                  }}
                  className="rounded-xl border p-4 sm:p-5 lg:col-span-6"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div>
                      <h2 style={{ color: textPrimary }} className="text-sm font-black sm:text-base">
                        {isAr ? 'التخصصات والأطباء' : 'Specialties & Doctors'}
                      </h2>
                      <p style={{ color: textMuted }} className="text-xs font-semibold">
                        {isAr
                          ? 'اختر التخصص أو الطبيب لتحديث أوقات الحجز والتاريخ.'
                          : 'Select a specialty or doctor to update available slots and dates.'}
                      </p>
                    </div>
                    <span
                      style={{
                        backgroundColor: rowTint,
                        color: textSecondary,
                        borderColor: borderCol,
                      }}
                      className="rounded-md border px-2 py-0.5 text-[11px] font-extrabold"
                    >
                      {isAr ? '5 تخصصات' : '5 Specialties'}
                    </span>
                  </div>

                  <div
                    style={{ borderColor: borderCol }}
                    className="divide-y overflow-hidden rounded-lg border"
                  >
                    {effectiveSpecialties.map((spec, idx) => {
                      const isSelected = bookingSpecialtyId === spec.id;
                      const specDoctors = getDoctorsForSpecialty(spec);
                      return (
                        <div
                          key={spec.id}
                          onClick={() => {
                            setBookingSpecialtyId(spec.id);
                            setSelectedSpecialtyId(spec.id);
                            if (specDoctors[0]) {
                              setBookingDoctorId(specDoctors[0].id);
                            }
                          }}
                          style={{
                            backgroundColor: isSelected
                              ? darkModeActive
                                ? 'rgba(127, 29, 50, 0.25)'
                                : '#f9dce2'
                              : idx % 2 === 0
                              ? shellBg
                              : rowTint,
                            borderColor: borderCol,
                          }}
                          className="cursor-pointer p-3 transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div style={{ color: textPrimary }} className="text-xs font-black">
                              {spec.name[language]}
                            </div>
                            <span
                              style={{
                                backgroundColor: isSelected ? midBurgundy : rowTint,
                                color: isSelected ? '#ffffff' : textSecondary,
                                borderColor: borderCol,
                              }}
                              className="rounded border px-2 py-0.5 text-xs font-extrabold"
                            >
                              {specDoctors.length} {isAr ? 'أطباء' : 'Doctors'}
                            </span>
                          </div>
                          <p style={{ color: textMuted }} className="mt-1 text-xs font-semibold">
                            {spec.description[language]}
                          </p>
                          {specDoctors.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {specDoctors.map((doc) => {
                                const isDocSelected = selectedDoctor?.id === doc.id;
                                const docSchedText =
                                  typeof doc.schedule === 'string'
                                    ? doc.schedule
                                    : doc.schedule?.[language] ||
                                      doc.schedule?.ar ||
                                      doc.schedule?.en ||
                                      '';
                                return (
                                  <button
                                    key={doc.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setBookingSpecialtyId(spec.id);
                                      setSelectedSpecialtyId(spec.id);
                                      setBookingDoctorId(doc.id);
                                    }}
                                    style={
                                      isDocSelected
                                        ? primaryActionBtnStyle
                                        : {
                                            backgroundColor: shellBg,
                                            color: textSecondary,
                                            borderColor: borderCol,
                                          }
                                    }
                                    className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-bold transition"
                                  >
                                    <Clock className="h-3.5 w-3.5" />
                                    <span>{doc.name[language]}</span>
                                    {docSchedText && (
                                      <>
                                        <span>•</span>
                                        <span>{docSchedText}</span>
                                      </>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            <section id="portals-section" className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 style={{ color: textPrimary }} className="text-sm font-black sm:text-base">
                    {isAr ? 'بوابات الدخول المخصصة للأدوار' : 'Role Portals'}
                  </h2>
                  <p style={{ color: textMuted }} className="text-xs font-semibold">
                    {isAr
                      ? 'دخول مباشر إلى بوابة المريض أو تسجيل الدخول لحسابات الكادر.'
                      : 'Direct access to Patient Portal or sign in for staff accounts.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openDirectRolePage(PATIENT_OPTION)}
                  style={primaryActionBtnStyle}
                  className="rounded-lg px-3 py-1.5 text-xs font-black transition hover:brightness-105"
                >
                  {isAr ? 'الدخول كبوابة مريض' : 'Enter Patient Portal'}
                </button>
              </div>

              <div
                style={{ borderColor: borderCol }}
                className="grid grid-cols-1 divide-y overflow-hidden rounded-xl border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4"
              >
                {STAFF_PORTALS.map((portal, idx) => {
                  const Icon = portal.icon;
                  return (
                    <button
                      key={portal.role}
                      type="button"
                      onClick={() => openDirectRolePage(portal)}
                      style={{
                        backgroundColor: idx % 2 === 0 ? shellBg : rowTint,
                        borderColor: borderCol,
                      }}
                      className="flex flex-col justify-between p-3.5 text-start transition hover:brightness-105 sm:border-e last:border-e-0"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span style={{ color: textPrimary }} className="text-xs font-black">
                            {isAr ? portal.labelAr : portal.labelEn}
                          </span>
                          <span style={{ color: accentColor }} className="inline-flex shrink-0">
                            <Icon className="h-4 w-4" />
                          </span>
                        </div>
                        <p style={{ color: textMuted }} className="mt-1 text-xs font-semibold">
                          {isAr ? portal.descAr : portal.descEn}
                        </p>
                      </div>
                      <div
                        style={{ color: accentColor }}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-black"
                      >
                        <span>{isAr ? 'دخول' : 'Open'}</span>
                        <BackIcon className="h-3.5 w-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <footer
            id="footer-contact"
            style={institutionalFooterStyle}
            className="mt-4 overflow-hidden rounded-2xl border text-white shadow-lg"
          >
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 py-7 sm:grid-cols-2 lg:grid-cols-12">
              <div
                className={`flex flex-col items-center justify-between gap-3 lg:col-span-3 ${
                  isAr
                    ? 'lg:order-1 lg:border-e lg:border-white/20 lg:pe-5'
                    : 'lg:order-4 lg:border-s lg:border-white/20 lg:ps-5'
                }`}
              >
                <div className="flex w-full items-center justify-start gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-[#f9dce2]" />
                  <select
                    aria-label={isAr ? 'اختيار اللغة' : 'Select Language'}
                    value={language}
                    onChange={(e) => handleLanguageSelect(e.target.value as 'ar' | 'en')}
                    className="rounded-md border border-white/30 bg-[#2b0812] px-2.5 py-1 text-xs font-bold text-white outline-none"
                  >
                    <option value="ar">العربية</option>
                    <option value="en">English</option>
                  </select>
                </div>

                <div className="flex flex-col items-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/30 bg-white p-1.5 shadow-md">
                    <img
                      src={CENTER_LOGO_IMG}
                      alt={CENTER_INFO.name[language]}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="mt-2 text-sm font-black text-white">
                    {CENTER_INFO.name[language]}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-[#f9dce2]">
                    {isAr
                      ? 'إشراف عام وإدارة طبية متكاملة'
                      : 'Integrated Clinical Management'}
                  </div>
                </div>
              </div>

              <div
                className={`space-y-2.5 lg:col-span-3 ${
                  isAr
                    ? 'lg:order-2 lg:border-e lg:border-white/20 lg:pe-5'
                    : 'lg:order-3 lg:border-s lg:border-white/20 lg:ps-5'
                }`}
              >
                <h3 className="border-b border-white/20 pb-1.5 text-xs font-black text-[#f9dce2]">
                  {isAr ? 'معلومات التواصل' : 'Contact Details'}
                </h3>
                <div className="space-y-2 text-xs font-semibold text-white/90">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#f9dce2]" />
                    <span>{isAr ? 'سوريا — درعا / بصرى الشام' : 'Syria — Daraa / Bosra'}</span>
                  </div>
                  <a
                    href="mailto:dr_ruba_center@gmail.com"
                    className="flex items-center gap-2 transition hover:text-[#f9dce2]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#f9dce2]" />
                    <span dir="ltr" className="break-all">
                      dr_ruba_center@gmail.com
                    </span>
                  </a>
                  <a
                    href="tel:0991343556"
                    className="flex items-center gap-2 transition hover:text-[#f9dce2]"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[#f9dce2]" />
                    <span dir="ltr">{isAr ? 'اتصال: 0991343556' : 'Call: 0991343556'}</span>
                  </a>
                  <a
                    href="https://wa.me/963991343556"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 transition hover:text-[#f9dce2]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#f9dce2]" />
                    <span dir="ltr">
                      {isAr ? 'واتساب: +963991343556' : 'WhatsApp: +963991343556'}
                    </span>
                  </a>
                </div>

                <div className="flex items-center gap-2 pt-1.5">
                  <a
                    href="https://www.facebook.com/share/1A4wuVUJRi/"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Facebook"
                    className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 text-white transition hover:bg-white/25"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H8v3.2h2.8V22h2.7z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.instagram.com/drrubaalmokdad?bqrl=MWE3MW9zdXN3M3UycQ=="
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 text-white transition hover:bg-white/25"
                  >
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
                  </a>
                  <a
                    href="https://wa.me/963991343556"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="WhatsApp"
                    className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 text-white transition hover:bg-white/25"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                  <a
                    href="tel:+963991343556"
                    aria-label="Phone"
                    className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 text-white transition hover:bg-white/25"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                </div>
              </div>

              <div className={`space-y-2 lg:col-span-3 ${isAr ? 'lg:order-3' : 'lg:order-2'}`}>
                <h3 className="border-b border-white/20 pb-1.5 text-xs font-black text-[#f9dce2]">
                  {isAr ? 'روابط المركز' : 'Center Links'}
                </h3>
                <ul className="space-y-1.5 text-xs font-semibold text-white/90">
                  <li>
                    <button
                      type="button"
                      onClick={openAboutPage}
                      className="transition hover:text-[#f9dce2] hover:underline"
                    >
                      {isAr ? 'نبذة عنا' : 'About Us'}
                    </button>
                  </li>
                  <li>
                    <a
                      href="#specialties-doctors"
                      className="transition hover:text-[#f9dce2] hover:underline"
                    >
                      {isAr ? 'التخصصات والأطباء' : 'Specialties & Doctors'}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#journey-section"
                      className="transition hover:text-[#f9dce2] hover:underline"
                    >
                      {isAr ? 'رحلة المريض' : 'Patient Journey'}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#shamcash-section"
                      className="transition hover:text-[#f9dce2] hover:underline"
                    >
                      {isAr ? 'تحديد الموعد والحجز' : 'Slot & Booking'}
                    </a>
                  </li>
                </ul>
              </div>

              <div className={`space-y-2 lg:col-span-3 ${isAr ? 'lg:order-4' : 'lg:order-1'}`}>
                <h3 className="border-b border-white/20 pb-1.5 text-xs font-black text-[#f9dce2]">
                  {isAr ? 'بوابات النظام' : 'System Portals'}
                </h3>
                <ul className="space-y-1.5 text-xs font-semibold text-white/90">
                  <li>
                    <button
                      type="button"
                      onClick={() => openDirectRolePage(PATIENT_OPTION)}
                      className="transition hover:text-[#f9dce2] hover:underline"
                    >
                      {isAr ? 'بوابة المريض والحجز' : 'Patient Portal'}
                    </button>
                  </li>
                  {STAFF_PORTALS.map((portal) => (
                    <li key={portal.role}>
                      <button
                        type="button"
                        onClick={() => openDirectRolePage(portal)}
                        className="transition hover:text-[#f9dce2] hover:underline"
                      >
                        {isAr ? portal.labelAr : portal.labelEn}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="border-t border-white/15 bg-black/25 px-4 py-2.5 text-center text-[11px] font-semibold text-[#f9dce2]">
              {isAr
                ? `جميع الحقوق محفوظة © ${new Date().getFullYear()} — ${CENTER_INFO.name.ar}`
                : `All rights reserved © ${new Date().getFullYear()} — ${CENTER_INFO.name.en}`}
            </div>
          </footer>
        </main>
      ) : screen === 'ABOUT' ? (
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
          <div
            style={{
              backgroundColor: shellBg,
              borderColor: borderCol,
            }}
            className="overflow-hidden rounded-2xl border shadow-xl"
          >
            <div
              style={heroSurfaceStyle}
              className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6"
            >
              <div className="flex items-center gap-3">
                <div
                  style={priorityBadgeStyle}
                  className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border p-1.5"
                >
                  <img
                    src={CENTER_LOGO_IMG}
                    alt={CENTER_INFO.name[language]}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <h1 className="text-lg font-black text-white sm:text-xl">
                    {isAr ? 'نبذة عنا' : 'About Us'}
                  </h1>
                  <p className="mt-0.5 text-xs font-semibold text-[#f9dce2]">
                    {CENTER_INFO.name[language]}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDirectRolePage(PATIENT_OPTION)}
                  className="rounded-lg bg-white px-3.5 py-2 text-xs font-black text-[#4a0e1c] transition hover:brightness-95"
                >
                  {isAr ? 'حجز موعد' : 'Book Appointment'}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('WELCOME')}
                  className="rounded-lg border border-white/30 bg-black/25 px-3.5 py-2 text-xs font-black text-white transition hover:bg-black/40"
                >
                  {isAr ? 'العودة للرئيسية' : 'Back to Home'}
                </button>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-7">
              <div
                style={{ backgroundColor: panelBg, borderColor: borderCol }}
                className="rounded-xl border p-4 sm:p-5"
              >
                <h2 style={{ color: textPrimary }} className="text-sm font-black sm:text-base">
                  {isAr ? 'من نحن' : 'Who We Are'}
                </h2>
                <p
                  style={{ color: textSecondary }}
                  className="mt-2 text-xs font-semibold leading-relaxed sm:text-sm"
                >
                  {isAr
                    ? 'مركز طبي تخصصي متكامل يضم نخبة من الأطباء الاستشاريين والأخصائيين في مجالات متعددة، يهدف إلى تقديم رعاية صحية دقيقة ومتابعة مستمرة لرحلة المريض من لحظة الحجز وتأكيد الدفع وحتى الفرز والمعاينة والتعافي التام.'
                    : 'An integrated multi-specialty medical center featuring experienced physicians dedicated to delivering accurate care and seamless patient journey tracking from booking and deposit confirmation to triage, consultation, and full recovery.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div
                  style={{ backgroundColor: shellBg, borderColor: borderCol }}
                  className="rounded-xl border p-4"
                >
                  <div className="flex items-center gap-2">
                    <Award style={{ color: accentColor }} className="h-4 w-4" />
                    <h3 style={{ color: textPrimary }} className="text-sm font-black">
                      {isAr ? 'رؤيتنا' : 'Our Vision'}
                    </h3>
                  </div>
                  <p
                    style={{ color: textMuted }}
                    className="mt-2 text-xs font-semibold leading-relaxed"
                  >
                    {isAr
                      ? 'أن نكون المرجع الطبي الأكثر موثوقية في تقديم الرعاية التخصصية الرقمية والسريرية وفق أعلى معايير الجودة والسلامة.'
                      : 'To be the most trusted medical reference for clinical and digital specialty care under the highest safety standards.'}
                  </p>
                </div>

                <div
                  style={{ backgroundColor: shellBg, borderColor: borderCol }}
                  className="rounded-xl border p-4"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles style={{ color: accentColor }} className="h-4 w-4" />
                    <h3 style={{ color: textPrimary }} className="text-sm font-black">
                      {isAr ? 'رسالتنا' : 'Our Mission'}
                    </h3>
                  </div>
                  <p
                    style={{ color: textMuted }}
                    className="mt-2 text-xs font-semibold leading-relaxed"
                  >
                    {isAr
                      ? 'تسهيل وصول المريض للطبيب المناسب، وتوثيق كل مرحلة علاجية بدقة وشفافية مع كادر تمريضي وإداري متعاون.'
                      : 'Connecting patients with the right specialists and documenting every care stage transparently.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  isAr ? 'كادر طبي واستشاري مؤهل' : 'Qualified specialist team',
                  isAr ? 'فرز وتمريض ومتابعة حيوية' : 'Live triage & vitals tracking',
                  isAr ? 'حجز مواعيد إلكتروني سريع' : 'Fast online appointment booking',
                  isAr ? 'سجل طبي وتقارير متكاملة' : 'Complete medical records & reports',
                ].map((point) => (
                  <div
                    key={point}
                    style={{ backgroundColor: panelBg, borderColor: borderCol }}
                    className="flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-bold"
                  >
                    <CheckCircle2 style={{ color: accentColor }} className="h-4 w-4 shrink-0" />
                    <span style={{ color: textPrimary }}>{point}</span>
                  </div>
                ))}
              </div>

              <div
                style={{ backgroundColor: panelBg, borderColor: borderCol }}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-bold"
              >
                <span className="inline-flex items-center gap-1.5" style={{ color: textMuted }}>
                  <Clock style={{ color: accentColor }} className="h-4 w-4" />
                  <span>{isAr ? 'أوقات الدوام الرسمي:' : 'Working Hours:'}</span>
                </span>
                <span style={{ color: textPrimary }} className="font-black">
                  {isAr ? 'السبت – الخميس | 9:00 ص – 8:00 م' : 'Sat – Thu | 9:00 AM – 8:00 PM'}
                </span>
              </div>
            </div>
          </div>
        </main>
      ) : (
        <div className="flex flex-1 flex-col justify-between">
          <main className="flex w-full flex-1 items-center justify-center px-4 py-8 sm:px-6">
            <div
              style={{
                backgroundColor: shellBg,
                borderColor: borderCol,
              }}
              className="w-full max-w-md overflow-hidden rounded-2xl border shadow-xl"
            >
              <div style={heroSurfaceStyle} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-2.5">
                  <img
                    src={CENTER_LOGO_IMG}
                    alt={CENTER_INFO.name[language]}
                    className="center-brand-logo h-9 w-9 rounded-lg border border-white/30 bg-white p-0.5 object-contain"
                  />
                  <div>
                    <div className="text-sm font-black text-white">
                      {selectedEntry
                        ? isAr
                          ? selectedEntry.labelAr
                          : selectedEntry.labelEn
                        : ''}
                    </div>
                    <div style={{ color: '#fdf2f4' }} className="text-xs font-semibold">
                      {isAr ? 'تسجيل الدخول إلى النظام' : 'System Sign In'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScreen('WELCOME');
                    setErrorMsg(null);
                  }}
                  style={
                    darkModeActive
                      ? {
                          backgroundColor: '#000000',
                          color: '#f9dce2',
                        }
                      : {
                          backgroundColor: '#ffffff',
                          color: deepBurgundy,
                        }
                  }
                  className="rounded-lg px-2.5 py-1 text-xs font-black transition hover:brightness-105"
                >
                  {isAr ? 'رجوع' : 'Back'}
                </button>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4 p-5 sm:p-6">
                {isAdminPortalWithoutAdmin && isRegisterAdminMode && (
                  <>
                    <div>
                      <label
                        style={{ color: textPrimary }}
                        className="mb-1 block text-xs font-black"
                      >
                        {isAr ? 'الاسم الكامل للمدير (عربي)' : 'Admin Full Name (AR)'}
                      </label>
                      <input
                        type="text"
                        required
                        value={adminFullNameAr}
                        onChange={(e) => setAdminFullNameAr(e.target.value)}
                        placeholder={isAr ? 'أدخل الاسم الكامل' : 'Enter full name'}
                        style={inputStyle}
                        className="w-full rounded-lg border px-3 py-2 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label
                        style={{ color: textPrimary }}
                        className="mb-1 block text-xs font-black"
                      >
                        {isAr ? 'الاسم الكامل للمدير (إنجليزي)' : 'Admin Full Name (EN)'}
                      </label>
                      <input
                        type="text"
                        value={adminFullNameEn}
                        onChange={(e) => setAdminFullNameEn(e.target.value)}
                        placeholder="Full Name (EN)"
                        style={inputStyle}
                        className="w-full rounded-lg border px-3 py-2 text-xs font-bold"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    style={{ color: textPrimary }}
                    className="mb-1 flex items-center gap-1.5 text-xs font-black"
                  >
                    <User style={{ color: accentColor }} className="h-3.5 w-3.5" />
                    <span>{isAr ? 'اسم المستخدم' : 'Username'}</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={isAr ? 'أدخل اسم المستخدم' : 'Enter username'}
                    style={inputStyle}
                    className="w-full rounded-lg border px-3 py-2 text-xs font-bold"
                  />
                </div>

                <div>
                  <label
                    style={{ color: textPrimary }}
                    className="mb-1 flex items-center gap-1.5 text-xs font-black"
                  >
                    <KeyRound style={{ color: accentColor }} className="h-3.5 w-3.5" />
                    <span>{isAr ? 'كلمة المرور' : 'Password'}</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    style={inputStyle}
                    className="w-full rounded-lg border px-3 py-2 text-xs font-bold"
                  />
                </div>

                {errorMsg && (
                  <div
                    style={
                      darkModeActive
                        ? {
                            backgroundColor: 'rgba(127, 29, 50, 0.45)',
                            borderColor: '#f87171',
                            color: '#fecaca',
                          }
                        : {
                            backgroundColor: '#fee2e2',
                            borderColor: '#dc2626',
                            color: '#7f1d1d',
                          }
                    }
                    className="rounded-lg border px-3.5 py-2.5 text-xs font-black"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={primaryActionBtnStyle}
                  className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-black transition hover:brightness-105 disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" />
                  <span>
                    {submitting
                      ? isAr
                        ? 'جاري المعالجة...'
                        : 'Processing...'
                      : isAdminPortalWithoutAdmin && isRegisterAdminMode
                      ? isAr
                        ? 'إنشاء حساب المدير والدخول'
                        : 'Create Admin & Sign In'
                      : isAr
                      ? 'دخول إلى البوابة'
                      : 'Sign In'}
                  </span>
                </button>

                {isAdminPortalWithoutAdmin && (
                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setIsRegisterAdminMode((prev) => !prev);
                      }}
                      style={{ color: accentColor }}
                      className="text-xs font-black hover:underline"
                    >
                      {isRegisterAdminMode
                        ? isAr
                          ? 'العودة إلى تسجيل الدخول'
                          : 'Back to Sign In'
                        : isAr
                        ? 'لا يوجد حساب مدير بعد؟ إعداد حساب المدير الأول'
                        : 'No admin yet? Setup first director account'}
                    </button>
                  </div>
                )}
              </form>
            </div>
          </main>

          <footer
            style={institutionalFooterStyle}
            className="mt-auto w-full border-t px-4 py-3 text-center text-white"
          >
            <div className="text-xs font-black sm:text-sm">
              {CENTER_INFO.name[language]}
            </div>
            <div className="mt-0.5 text-[11px] font-semibold text-[#f9dce2]">
              {isAr
                ? 'إشراف عام وإدارة طبية متكاملة'
                : 'Integrated Clinical Management & Supervision'}
            </div>
          </footer>
        </div>
      )}

      {(screen === 'WELCOME' || screen === 'ABOUT') && <FloatingSocialBar isAr={isAr} />}
    </div>
  );
};
