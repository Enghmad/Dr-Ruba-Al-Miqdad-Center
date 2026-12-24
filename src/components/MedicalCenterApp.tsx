import React, { useState, useEffect } from 'react';
import { FileText, Clock, BellRing, X, Timer } from 'lucide-react';
import type { UserRole, Patient } from '../types/medical';
import { useMedical } from '../context/MedicalContext';
import { useMedicalCenterData, parseDoctorSlots } from '../hooks/useMedicalCenterData';
import { useBackNavigation } from '../hooks/useBackNavigation';
import { CENTER_INFO } from '../data/initialData';
import { WelcomeGate } from './WelcomeGate';
import { AppHeader } from './AppHeader';
import { PatientBookingSection } from './PatientBookingSection';
import { ReceptionSection } from './ReceptionSection';
import { NursingSection } from './NursingSection';
import { DoctorSection } from './DoctorSection';
import { ManagementSection } from './ManagementSection';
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

const NOTIFICATION_TTL_MS = 60 * 1000;
const THEME_STORAGE_KEY = 'mc_theme_mode';
const SCREEN_HISTORY_KEY = 'mc_screen_history';
const SPECIALTY_STORAGE_KEY = 'mc_selected_specialty_id';
const REPORT_ID_STORAGE_KEY = 'mc_selected_report_id';
const EMERGENCY_STORAGE_KEY = 'mc_emergency_notice';

interface OptionalContextAction {
  (...args: unknown[]): unknown;
}

type ManagedDoctor = ReturnType<typeof useMedicalCenterData>['activeDoctors'][number];
type ManagementPersonItem = Parameters<
  React.ComponentProps<typeof ManagementSection>['onSelectProfileCard']
>[0];
type ExpirableNotif = ReturnType<typeof useMedicalCenterData>['liveNotifications'][number];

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
    addDoctor,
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

  const { showExitConfirm, cancelExit, confirmExit } = useBackNavigation({
    currentScreenKey,
    canGoBackInApp,
    onStepBack: handleStepBack,
    onConfirmExit: handleLogoutEverywhere,
  });

  const [adminOverviewTab] = useState<
    'ALL' | 'PATIENT' | 'NURSE' | 'RECEPTIONIST' | 'DOCTOR' | 'MANAGEMENT' | 'FINANCE'
  >('ALL');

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

  const activeDoctorsList: ManagedDoctor[] = data.activeDoctors || [];
  const specialtyDoctors = activeDoctorsList.filter((d) => d.specialtyId === activeSpecialty.id);
  const selectedBookingDoctor =
    specialtyDoctors.find((d) => d.id === data.preferredDoctorId) || specialtyDoctors[0];

  useEffect(() => {
    if (!selectedBookingDoctor) return;
    const slots = data.getDoctorAvailableSlots
      ? data.getDoctorAvailableSlots(selectedBookingDoctor)
      : parseDoctorSlots(data.getDoctorSchedule(selectedBookingDoctor), isAr);
    if (slots.length > 0 && !slots.includes(data.preferredSlot)) {
      data.setPreferredSlot(slots[0]);
    }
  }, [
    selectedBookingDoctor,
    data.getDoctorAvailableSlots,
    data.getDoctorSchedule,
    data.preferredSlot,
    data.setPreferredSlot,
    isAr,
  ]);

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

  const burgundyBtnStyle: React.CSSProperties = {
    background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
    color: '#ffffff',
  };

  const exitConfirmModal = showExitConfirm ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className={`w-full max-w-sm p-5 text-center ${cardClasses}`}
      >
        <h3 className="text-base font-black">
          {isAr ? 'تنبيه الخروج' : 'Exit Confirmation'}
        </h3>
        <p className="mt-2 text-xs font-bold opacity-90">
          {isAr ? 'هل تريد الخروج من الموقع؟' : 'Do you want to exit the site?'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={confirmExit}
            style={burgundyBtnStyle}
            className="flex-1 rounded-xl px-4 py-2 text-xs font-black hover:brightness-105 transition"
          >
            {isAr ? 'نعم' : 'Yes'}
          </button>
          <button
            type="button"
            onClick={cancelExit}
            className={`flex-1 rounded-xl border px-4 py-2 text-xs font-black transition ${
              isDark
                ? 'border-[#3a3a3a] bg-[#1a1a1a] text-white hover:bg-[#242424]'
                : 'border-slate-300 bg-white text-black hover:bg-slate-100'
            }`}
          >
            {isAr ? 'لا' : 'No'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (!session) {
    return (
      <>
        <WelcomeGate isDark={isDark} onToggleTheme={toggleTheme} />
        {exitConfirmModal}
      </>
    );
  }

  const currencyLabel = (curr: 'SYP' | 'USD') => (curr === 'SYP' ? (isAr ? 'ل.س' : 'SYP') : '$');
  const privatePatientRecords =
    activeViewRole === 'PATIENT' ? patients.filter((p) => data.ownPatientIds.includes(p.id)) : [];
  const currentPatientRecord =
    privatePatientRecords.find((p) => p.id === data.myPatientId) || privatePatientRecords[0] || null;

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
        (opts?.includeAllDoctors ? 'جميع أطباء المركز' : session.fullName[language]),
      targetDocTitle:
        opts?.doctorTitle ||
        (opts?.includeAllDoctors ? ROLE_LABELS.ADMIN[language] : ROLE_LABELS.DOCTOR[language]),
      includeAllDoctors: opts?.includeAllDoctors,
      issuerName: session.fullName.ar,
      issuerRole: activeViewRole,
      activeSpecialtyId: activeSpecialty.id,
      activeDoctors: activeDoctorsList,
      patients,
      allFinancialEntries: data.allFinancialEntries,
      isShamCashOrSypRecord: data.isShamCashOrSypRecord,
      currencyLabel,
    });

  const notifications: ExpirableNotif[] = data.liveNotifications || [];

  return (
    <div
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
        <AppHeader
          language={language}
          isDark={isDark}
          centerName={CENTER_INFO.name[language]}
          roleBadge={ROLE_LABELS[activeViewRole][language]}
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

        <main className="mx-auto w-full max-w-7xl min-w-0 space-y-3 px-2.5 py-3 sm:space-y-4 sm:px-6 sm:py-4">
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

          {(activeViewRole === 'PATIENT' ||
            (activeViewRole === 'ADMIN' && ['ALL', 'PATIENT'].includes(adminOverviewTab))) && (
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
              lastBookingNote={data.lastBookingNote}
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
                schedule: data.getDoctorSchedule(d),
                slots: data.getDoctorAvailableSlots
                  ? data.getDoctorAvailableSlots(d)
                  : undefined,
              }))}
              selectedBookingDoctorId={selectedBookingDoctor?.id || ''}
              onChangePreferredDoctorId={data.setPreferredDoctorId}
              availableSlots={
                selectedBookingDoctor && data.getDoctorAvailableSlots
                  ? data.getDoctorAvailableSlots(selectedBookingDoctor)
                  : undefined
              }
              onJoinWaitlist={data.handleJoinWaitlist}
              waitlistCount={data.waitlistEntries.length}
              symptoms={data.symptoms}
              onChangeSymptoms={data.setSymptoms}
              onSubmitBookingRequest={(e) =>
                data.handleSubmitBookingRequest(e, selectedBookingDoctor)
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
          )}

          {(activeViewRole === 'RECEPTIONIST' ||
            (activeViewRole === 'ADMIN' && ['ALL', 'RECEPTIONIST'].includes(adminOverviewTab))) && (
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
                specialtyId: doc.specialtyId,
                schedule: data.getDoctorSchedule(doc),
                status: doc.status,
                slots: data.getDoctorAvailableSlots
                  ? data.getDoctorAvailableSlots(doc)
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
              pendingBookingRequests={data.pendingRequests}
              canConfirmDeposit={canConfirmShamCashDeposit}
              onApproveBookingRequest={data.handleApproveBooking}
              onRejectBookingRequest={(id) => {
                const next = data.pendingRequests.filter((i) => i.requestId !== id);
                data.setPendingRequests(next);
                void data.syncCollection('pending_shamcash_requests', next);
              }}
            />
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
                    doctorName: session.fullName[language],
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
                  doctorName:
                    activeDoctorForPortal?.name[language] || session.fullName[language],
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
              doctorDisplayName={
                activeDoctorForPortal?.name[language] || session.fullName[language]
              }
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
            <ManagementSection
              language={language}
              isDark={isDark}
              centerName={CENTER_INFO.name[language]}
              cardClasses={cardClasses}
              subCardClasses={subCardClasses}
              compactInputClasses={compactInputClasses}
              roleLabels={ROLE_LABELS}
              staffAccountRoles={STAFF_ACCOUNT_ROLES}
              specialties={specialties}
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
              onCreateAccount={async (e) => {
                e.preventDefault();
                const cleanUsername = accUsername.trim();
                const cleanAr = accFullNameAr.trim();
                if (!cleanUsername || !accPassword.trim() || !cleanAr) return;

                const cleanEn = accFullNameEn.trim() || cleanAr;
                const isDoctor = accRole === 'DOCTOR';

                const docId = isDoctor
                  ? addDoctor({
                      name: { ar: cleanAr, en: cleanEn },
                      specialtyId: accSpecialtyId,
                      title: { ar: 'طبيب اختصاصي', en: 'Specialist' },
                      schedule: {
                        ar: accSchedule.trim() || 'يومياً (9 ص - 5 م)',
                        en: accSchedule.trim() || 'Daily (9 AM - 5 PM)',
                      },
                      status: 'AVAILABLE',
                    })
                  : addStaff({
                      name: { ar: cleanAr, en: cleanEn },
                      position: { ar: ROLE_LABELS[accRole].ar, en: ROLE_LABELS[accRole].en },
                      department: {
                        ar: accRole === 'NURSE' ? 'قسم التمريض' : 'مكتب الاستقبال',
                        en: accRole === 'NURSE' ? 'Nursing' : 'Reception',
                      },
                      phone: accPhone.trim() || '—',
                      shift: 'MORNING',
                      permissions: { ar: ['متابعة الحالات'], en: ['Case Tracking'] },
                    });

                const createdAcc = await addAccount({
                  username: cleanUsername,
                  password: accPassword,
                  role: accRole,
                  fullName: { ar: cleanAr, en: cleanEn },
                  specialtyId: isDoctor ? accSpecialtyId : undefined,
                  doctorId: isDoctor && typeof docId === 'string' ? docId : undefined,
                });

                if (createdAcc?.ok) {
                  setAccUsername('');
                  setAccPassword('');
                  setAccFullNameAr('');
                  setAccFullNameEn('');
                  setAccPhone('');
                }
              }}
              unifiedPeopleList={data.unifiedPeopleList}
              getDoctorFinancialSummary={data.getDoctorFinancialSummary}
              editingScheduleKey={editingScheduleKey}
              draftScheduleValue={draftScheduleValue}
              onChangeDraftScheduleValue={setDraftScheduleValue}
              onStartEditSchedule={(person) => {
                setEditingScheduleKey(person.key);
                setDraftScheduleValue(person.schedule || '');
              }}
              onSaveDoctorSchedule={(person, newSched) => {
                const normKey = `name:${person.name.trim().toLowerCase()}`;
                const next = {
                  ...data.scheduleOverrides,
                  ...(person.doctorId ? { [person.doctorId]: newSched } : {}),
                  [person.key]: newSched,
                  [normKey]: newSched,
                };
                data.setScheduleOverrides(next);
                void data.syncCollection('schedule_overrides', next);
                setEditingScheduleKey(null);
              }}
              onSelectProfileCard={setSelectedProfileCard}
              onDeletePerson={(person) => {
                const normKey = `name:${person.name.trim().toLowerCase()}`;
                const next = {
                  ...data.deletedKeys,
                  [person.key]: true,
                  [normKey]: true,
                  ...(person.doctorId ? { [person.doctorId]: true } : {}),
                  ...(person.staffId ? { [person.staffId]: true } : {}),
                  ...(person.accountId ? { [person.accountId]: true } : {}),
                };
                data.setDeletedKeys(next);
                void data.syncCollection('deleted_staff_keys', next);
                if (person.doctorId) ctxActions.deleteDoctor?.(person.doctorId);
                if (person.staffId) ctxActions.deleteStaff?.(person.staffId);
                if (person.accountId) ctxActions.deleteAccount?.(person.accountId);
              }}
            />
          )}

          {activeViewRole === 'ADMIN' && ['ALL', 'FINANCE'].includes(adminOverviewTab) && (
            <FinanceSection
              language={language}
              cardClasses={cardClasses}
              subCardClasses={subCardClasses}
              compactInputClasses={compactInputClasses}
              currencyLabel={currencyLabel}
              reportMonth={reportMonth}
              onChangeReportMonth={setReportMonth}
              onDownloadAdminMonthlyReport={() => triggerMonthlyPdf({ includeAllDoctors: true })}
              totalIncome={data.allFinancialEntries
                .filter((f) => f.type !== 'OPERATIONAL_EXPENSE' && !data.isShamCashOrSypRecord(f))
                .reduce((a, b) => a + Number(b.amount || 0), 0)}
              totalExpenses={data.allFinancialEntries
                .filter(
                  (f) => f.type === 'OPERATIONAL_EXPENSE' && !data.isShamCashOrSypRecord(f)
                )
                .reduce((a, b) => a + Number(b.amount || 0), 0)}
              totalSypConfirmed={data.allFinancialEntries
                .filter((f) => f.type !== 'OPERATIONAL_EXPENSE' && data.isShamCashOrSypRecord(f))
                .reduce((a, b) => a + Number(b.amount || 0), 0)}
              byDoctor={activeDoctorsList.map((doc) => ({
                doctorId: doc.id,
                doctorName: doc.name[language],
                ...data.getDoctorFinancialSummary(doc.id, doc.name[language]),
              }))}
              netCenterProfit={data.allFinancialEntries.reduce(
                (s, e) =>
                  s +
                  (e.type === 'OPERATIONAL_EXPENSE'
                    ? -Number(e.amount || 0)
                    : Number(e.amount || 0)),
                0
              )}
              activeDoctors={activeDoctorsList}
              finDoctorId={finDoctorId}
              onChangeFinDoctorId={setFinDoctorId}
              finPatient={finPatient}
              onChangeFinPatient={setFinPatient}
              finAmount={finAmount}
              onChangeFinAmount={setFinAmount}
              finCurrency={finCurrency}
              onChangeFinCurrency={setFinCurrency}
              finType={finType}
              onChangeFinType={setFinType}
              onAddFinancial={(e) => {
                e.preventDefault();
                const amt = Number(finAmount);
                if (finPatient.trim() && amt) {
                  const doc = doctors.find((d) => d.id === finDoctorId);
                  const created = addFinancialRecord({
                    patientName: finPatient.trim(),
                    specialtyName: activeSpecialty.name[language],
                    type: finType,
                    amount: amt,
                    status: 'PAID',
                    doctorId: doc?.id,
                    doctorName: doc?.name[language],
                  });
                  if (created?.id && finCurrency === 'SYP') {
                    const next = { ...data.sypFinancialRecordIds, [created.id]: true };
                    data.setSypFinancialRecordIds(next);
                    void data.syncCollection('syp_financial_ids', next);
                  }
                  setFinPatient('');
                  setFinAmount('');
                }
              }}
              allFinancialEntries={data.allFinancialEntries}
              isShamCashOrSypRecord={data.isShamCashOrSypRecord}
            />
          )}

          {activeViewRole === 'PATIENT' && specialtyDoctors.length > 0 && (
            <section className={`overflow-hidden ${cardClasses}`}>
              <div style={burgundyBannerStyle} className="px-3.5 py-3 sm:px-5">
                <h2 className="text-sm font-black text-white">
                  {isAr
                    ? `أطباء قسم ${activeSpecialty.name.ar}`
                    : `${activeSpecialty.name.en} Specialists`}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-3 sm:p-5">
                {specialtyDoctors.map((doc) => (
                  <div key={doc.id} className={`p-3 text-xs sm:p-3.5 ${subCardClasses}`}>
                    <div className="text-sm font-black wrap-break-word">{doc.name[language]}</div>
                    <div
                      className={`mt-0.5 font-black wrap-break-word ${
                        isDark ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                      }`}
                    >
                      {doc.title[language]}
                    </div>
                    <div
                      className={`mt-2 flex items-start gap-1.5 font-semibold ${
                        isDark ? 'text-white' : 'text-black'
                      }`}
                    >
                      <Clock
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isDark ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                        }`}
                      />
                      <span className="wrap-break-word">{data.getDoctorSchedule(doc)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedProfileCard({
                          key: doc.id,
                          name: doc.name[language],
                          roleLabel: ROLE_LABELS.DOCTOR[language],
                          position: doc.title[language],
                          schedule: data.getDoctorSchedule(doc),
                          doctorId: doc.id,
                          isDoctor: true,
                        } as ManagementPersonItem)
                      }
                      style={burgundyBtnStyle}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-black hover:brightness-105 transition sm:w-auto sm:justify-start sm:py-1.5"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      <span>{isAr ? 'عرض الملف التعريفي' : 'View Profile'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      <PatientJourneyModal
        patient={selectedReportPatient}
        onClose={() => setSelectedPatientReportId(null)}
        language={language}
        isDark={isDark}
        subCardClasses={subCardClasses}
        specialtyName={
          selectedReportPatient
            ? specialties.find((s) => s.id === selectedReportPatient.specialtyId)?.name[language]
            : undefined
        }
        stageLabel={
          selectedReportPatient ? STAGE_LABELS[selectedReportPatient.journeyStage][language] : ''
        }
        stageLabels={STAGE_LABELS}
        stagesOrder={JOURNEY_STEPS_ORDER}
        sessions={
          selectedReportPatient ? data.getPatientSessionsTimeline(selectedReportPatient) : []
        }
        confirmedPayment={
          selectedReportPatient ? data.confirmedPaymentsMap[selectedReportPatient.id] : undefined
        }
        currencyLabel={currencyLabel}
        onPrintReport={(pt) =>
          printPatientJourneyReport({
            patient: pt,
            specialtyName: specialties.find((s) => s.id === pt.specialtyId)?.name.ar || '',
            sessions: data.getPatientSessionsTimeline(pt),
            confirmedPay: data.confirmedPaymentsMap[pt.id],
            replyInfo: data.receptionRepliesMap[pt.id],
          })
        }
      />

      <ProfileDetailsModal
        profile={selectedProfileCard}
        onClose={() => setSelectedProfileCard(null)}
        language={language}
        isDark={isDark}
        activeViewRole={activeViewRole}
        currentDoctorId={currentDoctorProfile?.id || session.doctorId}
        currentSessionName={session.fullName[language]}
        getDoctorFinancialSummary={data.getDoctorFinancialSummary}
        onDownloadMonthlyReportPdf={triggerMonthlyPdf}
      />

      {exitConfirmModal}

      <footer
        className={`border-t px-3 py-3 text-center text-xs font-bold wrap-break-word transition-colors sm:px-6 ${
          isDark
            ? 'border-[#262626] bg-[#121212] text-white'
            : 'border-[#d89aa8] bg-white text-black'
        }`}
      >
        {CENTER_INFO.name[language]}
      </footer>
    </div>
  );
};
