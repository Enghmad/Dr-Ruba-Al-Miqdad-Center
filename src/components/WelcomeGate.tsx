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
} from 'lucide-react';
import { useMedical } from '../context/MedicalContext';
import { CENTER_INFO } from '../data/initialData';
import type { UserRole } from '../types/medical';

interface WelcomeGateProps {
  isDark?: boolean;
  onToggleTheme?: () => void;
}

type GateScreen = 'WELCOME' | 'LOGIN';

interface EntryOption {
  role: UserRole;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  requiresCredentials: boolean;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}

const API_BASE =
  (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL ||
  'http://localhost:4000';

const FIXED_DEPOSIT_SYP = 100;
const CENTER_LOGO_IMG = '/center.png';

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

  const [showAllSpecialties, setShowAllSpecialties] = useState(false);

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

  const handleToggleThemeClick = () => {
    const nextDark = !darkModeActive;
    setLocalDark(nextDark);
    applyThemeToDom(nextDark);
    onToggleTheme?.();
  };

  const [bookingSpecialtyId, setBookingSpecialtyId] = useState<string>(
    () => selectedSpecialtyId || specialties[0]?.id || ''
  );

  const filteredDoctors = useMemo(() => {
    if (!bookingSpecialtyId) return doctors;
    return doctors.filter((d) => d.specialtyId === bookingSpecialtyId);
  }, [doctors, bookingSpecialtyId]);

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

  const isAr = language === 'ar';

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
  const specialtyList = showAllSpecialties ? specialties : specialties.slice(0, 6);
  const triageCount = patients.filter((p) => p.journeyStage === 'TRIAGED').length;
  const confirmedCount = patients.filter((p) => p.journeyStage !== 'BOOKED').length;

  const deepBurgundy = '#4a0e1c';
  const midBurgundy = '#7f1d32';
  const lightBurgundy = '#a8324c';

  const outerBg = darkModeActive ? '#000000' : '#e2e8f0';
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
      className="flex min-h-screen flex-col justify-between text-xs transition-colors"
    >
      <div>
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

            <div className="flex items-center gap-2">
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
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-black transition hover:brightness-105"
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
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-black transition hover:brightness-105"
              >
                <Languages style={{ color: accentColor }} className="h-3.5 w-3.5" />
                <span>{isAr ? 'AR  EN' : 'EN  AR'}</span>
              </button>

              <button
                type="button"
                onClick={() => openDirectRolePage(STAFF_PORTALS[0])}
                style={primaryActionBtnStyle}
                className="rounded-lg px-3 py-1.5 text-xs font-black transition hover:brightness-105"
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
            <div className="mx-auto flex max-w-7xl items-center gap-5 overflow-x-auto px-4 py-2 sm:px-6">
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
                    className="inline-flex shrink-0 items-center gap-1.5 border-b-2 pb-1 text-xs font-extrabold transition"
                  >
                    <Icon
                      style={{ color: nav.active ? accentColor : textSecondary }}
                      className="h-3.5 w-3.5"
                    />
                    <span>{isAr ? nav.labelAr : nav.labelEn}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </header>

        {screen === 'WELCOME' ? (
          <main className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-4">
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
                        {specialties.length}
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
                            {specialties.map((spec) => (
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
                        <span>
                          {isAr ? 'الانتقال إلى الحجز' : 'Proceed to Booking'}
                        </span>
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
                      {specialties.length > 6 && (
                        <button
                          type="button"
                          onClick={() => setShowAllSpecialties((prev) => !prev)}
                          style={{
                            backgroundColor: rowTint,
                            color: textPrimary,
                            borderColor: borderCol,
                          }}
                          className="rounded-lg border px-2.5 py-1 text-xs font-extrabold transition hover:brightness-105"
                        >
                          {showAllSpecialties
                            ? isAr
                              ? 'عرض الأقل'
                              : 'Show Less'
                            : isAr
                            ? 'عرض الكل'
                            : 'Show All'}
                        </button>
                      )}
                    </div>

                    <div
                      style={{ borderColor: borderCol }}
                      className="divide-y overflow-hidden rounded-lg border"
                    >
                      {specialtyList.map((spec, idx) => {
                        const isSelected = bookingSpecialtyId === spec.id;
                        const specDoctors = doctors.filter((d) => d.specialtyId === spec.id);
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
                                      <span>•</span>
                                      <span>{doc.schedule[language]}</span>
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
          </main>
        ) : (
          <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
            <div
              style={{
                backgroundColor: shellBg,
                borderColor: borderCol,
              }}
              className="overflow-hidden rounded-2xl border shadow-xs"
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

              <form onSubmit={handleLoginSubmit} className="space-y-3.5 p-5">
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
                            backgroundColor: 'rgba(127, 29, 29, 0.45)',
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
        )}
      </div>

      <footer
        style={{
          backgroundColor: shellBg,
          borderColor: borderCol,
          color: textSecondary,
        }}
        className="border-t py-2.5 text-center text-xs font-bold"
      >
        {CENTER_INFO.name[language]}
      </footer>
    </div>
  );
};
