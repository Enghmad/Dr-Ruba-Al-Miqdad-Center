import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  Language,
  UserRole,
  ClinicalContext,
  Specialty,
  Doctor,
  StaffMember,
  Patient,
  FinancialRecord,
  TreatmentVisit,
  JourneyStage,
  VitalSigns,
  UserAccount,
  ActiveSession,
} from '../types/medical';
import type { NewWalkInPatientInput } from '../components/ReceptionSection';
import { INITIAL_SPECIALTIES } from '../data/initialData';

const API_BASE_URL =
  (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || '';
const PATIENTS_STORAGE_KEY = 'medical_center_patients_v1';
const SESSION_STORAGE_KEY = 'mc_active_session_v1';

export interface AuditLogEntry {
  id: string;
  actor_username: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details: string;
  created_at: string;
}

function safeText(val: unknown, fallback = ''): string {
  if (typeof val === 'string') {
    const t = val.trim();
    return t || fallback;
  }
  return fallback;
}

function normalizeLocalized(
  obj: any,
  arKey: string,
  enKey: string,
  fallback = ''
): { ar: string; en: string } {
  const ar = safeText(obj?.[arKey] ?? obj?.ar, fallback);
  const en = safeText(obj?.[enKey] ?? obj?.en, ar || fallback);
  return { ar: ar || fallback, en: en || ar || fallback };
}

function normalizeShift(rawShift: unknown): 'MORNING' | 'EVENING' | 'NIGHT' {
  const val = String(rawShift || 'MORNING').toUpperCase();
  if (val === 'EVENING' || val === 'NIGHT' || val === 'MORNING') {
    return val;
  }
  return 'MORNING';
}

function readStoredPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(PATIENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function readStoredSession(): ActiveSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.role) {
      const fullName = normalizeLocalized(
        parsed.fullName,
        'ar',
        'en',
        safeText(parsed.username, 'User')
      );
      return {
        ...parsed,
        fullName,
      } as ActiveSession;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredSession(nextSession: ActiveSession | null) {
  try {
    if (nextSession) {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    } else {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // تجاهل أخطاء التخزين
  }
}

function mapServerPatient(raw: any): Patient {
  return {
    id: String(raw?.id ?? ''),
    fullName: safeText(raw?.fullName ?? raw?.full_name, 'مريض'),
    age: Number(raw?.age) || 0,
    phone: safeText(raw?.phone, ''),
    specialtyId: safeText(raw?.specialtyId ?? raw?.specialty_id, 'dentistry'),
    assignedDoctorId: raw?.assignedDoctorId ?? raw?.assigned_doctor_id ?? undefined,
    symptoms: safeText(raw?.symptoms, ''),
    priority: raw?.priority ?? 'ROUTINE',
    journeyStage: raw?.journeyStage ?? raw?.journey_stage ?? 'BOOKED',
    createdAt: safeText(raw?.createdAt ?? raw?.created_at, new Date().toISOString().slice(0, 10)),
    aiTriageSuggestion: raw?.aiTriageSuggestion ?? raw?.ai_triage_suggestion,
    vitals: raw?.vitals ?? undefined,
    visits: Array.isArray(raw?.visits) ? raw.visits : [],
  };
}

export interface MedicalContextType {
  language: Language;
  toggleLanguage: () => void;
  session: ActiveSession | null;
  hasAdminAccount: boolean;
  accounts: UserAccount[];
  auditLogs: AuditLogEntry[];
  refreshAuditLogs: () => Promise<void>;
  refreshSpecialties: () => Promise<void>;
  registerAdminAccount: (data: {
    username: string;
    password: string;
    fullNameAr: string;
    fullNameEn?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginWithAccount: (
    username: string,
    password: string,
    expectedRole?: UserRole
  ) => Promise<{ ok: boolean; error?: string }>;
  enterAsPatientGuest: (patientId?: string) => void;
  logoutToWelcome: () => void;
  addAccount: (
    acc: Omit<UserAccount, 'id'> & { specialtyId?: string; staffId?: string | null }
  ) => Promise<{ ok: boolean; error?: string }>;
  role: UserRole;
  doctorSpecialtyId: string | null;
  clinicalContext: ClinicalContext;
  setClinicalContext: (ctx: ClinicalContext) => void;
  selectedSpecialtyId: string;
  setSelectedSpecialtyId: (id: string) => void;
  specialties: Specialty[];
  doctors: Doctor[];
  staff: StaffMember[];
  patients: Patient[];
  financials: FinancialRecord[];
  addSpecialty: (spec: Omit<Specialty, 'id'> & { notes?: string }) => Promise<Specialty>;
  updateSpecialty: (
    id: string,
    spec: Partial<Omit<Specialty, 'id'>> & {
      name?: { ar: string; en: string };
      description?: { ar?: string; en?: string };
      notes?: string;
    }
  ) => Promise<Specialty>;
  deleteSpecialty: (specialtyId: string) => Promise<void>;
  addDoctor: (doc: Omit<Doctor, 'id'>) => string;
  deleteDoctor: (doctorId: string) => Promise<void>;
  addStaff: (member: Omit<StaffMember, 'id'>) => void;
  addPatientBooking: (data: {
    fullName: string;
    age: number;
    phone: string;
    specialtyId: string;
    assignedDoctorId?: string;
    symptoms: string;
  }) => Patient;
  registerWalkInPatient: (input: NewWalkInPatientInput) => Patient;
  deletePatientRecord: (patientId: string) => void;
  updatePatientStage: (patientId: string, stage: JourneyStage) => void;
  updatePatientVitals: (patientId: string, vitals: VitalSigns) => void;
  addTreatmentVisit: (
    patientId: string,
    visit: Omit<TreatmentVisit, 'id' | 'date'>
  ) => void;
  addFinancialRecord: (rec: Omit<FinancialRecord, 'id' | 'date'>) => FinancialRecord;
}

const MedicalContext = createContext<MedicalContextType | undefined>(undefined);

function runSmartTriage(
  symptomsText: string,
  specialtyId: string,
  clinicalContext: ClinicalContext
): {
  priority: 'ROUTINE' | 'URGENT' | 'EMERGENCY';
  suggestedSpecialtyId: string;
  suggestion: { ar: string; en: string };
} {
  const s = (symptomsText || '').toLowerCase();

  const emergencyKeywords = [
    'صدر',
    'chest',
    'تنفس',
    'breath',
    'إغماء',
    'faint',
    'نزيف',
    'bleed',
    'جلطة',
    'stroke',
    'تشنج',
    'seizure',
    'حروق',
    'burn',
    'حادث',
    'trauma',
  ];

  const urgentKeywords = [
    'حمى',
    'fever',
    'حرارة',
    'ألم حاد',
    'severe pain',
    'ضرس',
    'tooth',
    'صداع',
    'headache',
    'دوخة',
    'dizziness',
    'قيء',
    'vomit',
  ];

  let suggestedSpecialtyId = specialtyId;
  if (s.includes('قلب') || s.includes('صدر') || s.includes('heart') || s.includes('chest')) {
    suggestedSpecialtyId = 'cardiology';
  } else if (
    s.includes('سن') ||
    s.includes('ضرس') ||
    s.includes('لثة') ||
    s.includes('tooth') ||
    s.includes('dental')
  ) {
    suggestedSpecialtyId = 'dentistry';
  } else if (
    s.includes('عصب') ||
    s.includes('صداع') ||
    s.includes('neuro') ||
    s.includes('headache')
  ) {
    suggestedSpecialtyId = 'neurology';
  } else if (
    s.includes('سكري') ||
    s.includes('ضغط') ||
    s.includes('باطن') ||
    s.includes('diabetes') ||
    s.includes('internal')
  ) {
    suggestedSpecialtyId = 'internal-medicine';
  } else if (
    s.includes('بشرة') ||
    s.includes('جلد') ||
    s.includes('ليزر') ||
    s.includes('skin') ||
    s.includes('cosmetic')
  ) {
    suggestedSpecialtyId = 'cosmetic';
  }

  const isEmergencyKeyword = emergencyKeywords.some((k) => s.includes(k));
  const isUrgentKeyword = urgentKeywords.some((k) => s.includes(k));

  if (clinicalContext === 'EMERGENCY' || isEmergencyKeyword) {
    return {
      priority: 'EMERGENCY',
      suggestedSpecialtyId,
      suggestion: {
        ar: 'تنبيه فرز عالي الخطورة (إسعافي): يُنصح بالتقييم الفوري من التمريض والطبيب المختص وتفعيل المسار الإسعافي.',
        en: 'High-Priority Emergency Triage: Immediate nursing vitals, physician evaluation, and emergency track recommended.',
      },
    };
  }

  if (isUrgentKeyword) {
    return {
      priority: 'URGENT',
      suggestedSpecialtyId,
      suggestion: {
        ar: 'فرز متوسط إلى عاجل: يُوصى بتسجيل المؤشرات الحيوية وإدراج الحالة ضمن الأولوية القريبة.',
        en: 'Urgent Triage: Vital signs check and priority queue assignment recommended.',
      },
    };
  }

  return {
    priority: 'ROUTINE',
    suggestedSpecialtyId,
    suggestion: {
      ar: 'فرز روتيني: الحالة مناسبة لحجز موعد منتظم واستكمال الفرز التمريضي والمعاينة.',
      en: 'Routine Triage: Suitable for scheduled appointment, nursing check, and consultation.',
    },
  };
}

export const MedicalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('ar');
  const [hasAdminAccount, setHasAdminAccount] = useState<boolean>(false);
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [session, setSessionState] = useState<ActiveSession | null>(() => readStoredSession());
  const [clinicalContext, setClinicalContext] = useState<ClinicalContext>('ROUTINE');
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<string>('dentistry');

  const [specialties, setSpecialties] = useState<Specialty[]>(INITIAL_SPECIALTIES);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [patients, setPatients] = useState<Patient[]>(() => readStoredPatients());
  const [financials, setFinancials] = useState<FinancialRecord[]>([]);

  const setSession = useCallback((nextSession: ActiveSession | null) => {
    if (!nextSession) {
      setSessionState(null);
      writeStoredSession(null);
      return;
    }
    const normalized: ActiveSession = {
      ...nextSession,
      fullName: normalizeLocalized(
        nextSession.fullName,
        'ar',
        'en',
        safeText(nextSession.username, 'User')
      ),
    };
    setSessionState(normalized);
    writeStoredSession(normalized);
  }, []);

  const getActorHeaders = useCallback((): Record<string, string> => {
    return {
      'Content-Type': 'application/json',
      'x-actor-username': session?.username || 'guest',
      'x-user-role': session?.role || 'PATIENT',
    };
  }, [session]);

  const refreshAuditLogs = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/audit-logs?limit=60`);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.logs)) {
        setAuditLogs(data.logs);
      }
    } catch {
      // تجاهل أخطاء الشبكة المؤقتة
    }
  }, []);

  const persistPatientsLocal = (nextList: Patient[]) => {
    try {
      localStorage.setItem(PATIENTS_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  };

  const syncPatientCreateToDb = (patient: Patient, clientTempId?: string) => {
    const { id: _ignoredId, ...payloadWithoutId } = patient;
    fetch(`${API_BASE_URL}/api/patients`, {
      method: 'POST',
      headers: getActorHeaders(),
      body: JSON.stringify({
        ...payloadWithoutId,
        registeredByUsername: session?.username || 'guest',
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const saved = data?.patient ? mapServerPatient(data.patient) : null;
        if (saved && clientTempId) {
          setPatients((prev) => {
            const next = prev.map((p) => (p.id === clientTempId ? saved : p));
            persistPatientsLocal(next);
            return next;
          });
        }
        if (session?.role === 'ADMIN') refreshAuditLogs();
      })
      .catch(() => {});
  };

  const syncPatientUpdateToDb = (patientId: string, patch: Partial<Patient>) => {
    fetch(`${API_BASE_URL}/api/patients/${encodeURIComponent(patientId)}`, {
      method: 'PATCH',
      headers: getActorHeaders(),
      body: JSON.stringify(patch),
    })
      .then(() => {
        if (session?.role === 'ADMIN') refreshAuditLogs();
      })
      .catch(() => {});
  };

  const syncPatientDeleteToDb = (patientId: string) => {
    fetch(`${API_BASE_URL}/api/patients/${encodeURIComponent(patientId)}`, {
      method: 'DELETE',
      headers: {
        'x-actor-username': session?.username || 'admin',
        'x-user-role': session?.role || 'ADMIN',
      },
    })
      .then(() => {
        if (session?.role === 'ADMIN') refreshAuditLogs();
      })
      .catch(() => {});
  };

  const applyBootstrapPayload = useCallback((data: any) => {
    if (!data?.ok) return;

    if (Array.isArray(data.specialties)) {
      setSpecialties(
        data.specialties.filter(Boolean).map((s: any, idx: number) => ({
          id: String(s.id ?? idx),
          name: {
            ar: safeText(s.name_ar ?? s.name?.ar, String(s.id ?? '')),
            en: safeText(s.name_en ?? s.name?.en, safeText(s.name_ar, String(s.id ?? ''))),
          },
          description: {
            ar: safeText(s.description_ar ?? s.description?.ar, ''),
            en: safeText(s.description_en ?? s.description?.en, ''),
          },
          notes: safeText(s.notes, ''),
          colorTheme:
            s.color_theme ||
            INITIAL_SPECIALTIES[idx % INITIAL_SPECIALTIES.length]?.colorTheme ||
            'teal',
          dynamicFields: {
            ar: Array.isArray(s.dynamic_fields_ar) ? s.dynamic_fields_ar : [],
            en: Array.isArray(s.dynamic_fields_en) ? s.dynamic_fields_en : [],
          },
        })) as Specialty[]
      );
    }

    if (Array.isArray(data.doctors)) {
      setDoctors(
        data.doctors.filter(Boolean).map((d: any) => {
          const fallbackName = safeText(d.username, 'طبيب');
          return {
            id: String(d.id ?? ''),
            name: {
              ar: safeText(d.name_ar ?? d.name?.ar, fallbackName),
              en: safeText(d.name_en ?? d.name?.en, safeText(d.name_ar, fallbackName)),
            },
            specialtyId: safeText(d.specialty_id ?? d.specialtyId, 'dentistry'),
            title: {
              ar: safeText(d.title_ar ?? d.title?.ar, 'طبيب اختصاصي'),
              en: safeText(d.title_en ?? d.title?.en, 'Specialist'),
            },
            schedule: {
              ar: safeText(d.schedule_ar ?? d.schedule?.ar, 'يومياً (9 ص - 5 م)'),
              en: safeText(d.schedule_en ?? d.schedule?.en, 'Daily (9 AM - 5 PM)'),
            },
            status:
              d.status === 'BUSY' || d.status === 'ON_LEAVE' || d.status === 'AVAILABLE'
                ? d.status
                : 'AVAILABLE',
          };
        })
      );
    }

    const combinedStaff: StaffMember[] = [];
    if (Array.isArray(data.receptionists)) {
      for (const r of data.receptionists.filter(Boolean)) {
        const fallbackName = safeText(r.username, 'موظف استقبال');
        combinedStaff.push({
          id: String(r.id ?? ''),
          name: {
            ar: safeText(r.name_ar ?? r.name?.ar, fallbackName),
            en: safeText(r.name_en ?? r.name?.en, safeText(r.name_ar, fallbackName)),
          },
          position: {
            ar: safeText(r.desk_name_ar, 'موظف استقبال'),
            en: safeText(r.desk_name_en, 'Receptionist'),
          },
          department: {
            ar: safeText(r.desk_name_ar, 'الاستقبال والمواعيد'),
            en: safeText(r.desk_name_en, 'Reception & Appointments'),
          },
          phone: safeText(r.phone, '—'),
          shift: normalizeShift(r.shift),
          permissions: {
            ar: ['حجز المواعيد', 'استقبال المراجعين'],
            en: ['Appointments', 'Patient Check-In'],
          },
        });
      }
    }
    if (Array.isArray(data.nurses)) {
      for (const n of data.nurses.filter(Boolean)) {
        const fallbackName = safeText(n.username, 'ممرض');
        combinedStaff.push({
          id: String(n.id ?? ''),
          name: {
            ar: safeText(n.name_ar ?? n.name?.ar, fallbackName),
            en: safeText(n.name_en ?? n.name?.en, safeText(n.name_ar, fallbackName)),
          },
          position: {
            ar: safeText(n.unit_name_ar, 'ممرض / فرز طبي'),
            en: safeText(n.unit_name_en, 'Triage Nurse'),
          },
          department: {
            ar: safeText(n.unit_name_ar, 'التمريض والفرز'),
            en: safeText(n.unit_name_en, 'Nursing & Triage'),
          },
          phone: safeText(n.phone, '—'),
          shift: normalizeShift(n.shift),
          permissions: {
            ar: ['تسجيل العلامات الحيوية', 'الفرز الأولي'],
            en: ['Vital Signs', 'Initial Triage'],
          },
        });
      }
    }
    setStaff(combinedStaff);

    if (Array.isArray(data.financials)) {
      const mappedFin: FinancialRecord[] = data.financials.filter(Boolean).map((f: any) => ({
        id: String(f.id ?? ''),
        date: safeText(f.date, new Date().toISOString().slice(0, 10)),
        patientName: safeText(f.patient_name ?? f.patientName, '—'),
        specialtyName: safeText(f.specialty_name ?? f.specialtyName, 'عام'),
        type: f.type,
        amount: Number(f.amount) || 0,
        status: f.status === 'PENDING' ? 'PENDING' : 'PAID',
        doctorId: f.doctor_id || undefined,
        doctorName: f.doctor_name || undefined,
      }));
      setFinancials(mappedFin);
    }

    if (Array.isArray(data.patients)) {
      const serverPatients = data.patients.filter(Boolean).map(mapServerPatient);
      setPatients(serverPatients);
      persistPatientsLocal(serverPatients);
    }
  }, []);

  const refreshSpecialties = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (session?.role) headers['x-user-role'] = session.role;
      if (session?.username) headers['x-actor-username'] = session.username;
      const res = await fetch(`${API_BASE_URL}/api/bootstrap`, { headers });
      if (!res.ok) return;
      const data = await res.json();
      applyBootstrapPayload(data);
    } catch {
      // تجاهل أخطاء الشبكة المؤقتة
    }
  }, [applyBootstrapPayload, session]);

  useEffect(() => {
    persistPatientsLocal(patients);
  }, [patients]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/auth/admin-status`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (typeof data?.hasAdmin === 'boolean') {
          setHasAdminAccount(data.hasAdmin);
        }
      })
      .catch(() => {});

    fetch(`${API_BASE_URL}/api/bootstrap`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => applyBootstrapPayload(data))
      .catch(() => {});
  }, [applyBootstrapPayload]);

  useEffect(() => {
    if (!session) return;

    fetch(`${API_BASE_URL}/api/bootstrap`, {
      headers: {
        'x-user-role': session.role,
        'x-actor-username': session.username || '',
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => applyBootstrapPayload(data))
      .catch(() => {});
  }, [session, applyBootstrapPayload]);

  useEffect(() => {
    if (session?.role !== 'ADMIN') return;

    fetch(`${API_BASE_URL}/api/users`, {
      headers: {
        'x-user-role': 'ADMIN',
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.users && Array.isArray(data.users)) {
          const mapped: UserAccount[] = data.users.filter(Boolean).map((u: any) => ({
            id: String(u.id ?? ''),
            username: safeText(u.username, ''),
            password: '',
            role: u.role,
            fullName: normalizeLocalized(
              u.fullName,
              'full_name_ar',
              'full_name_en',
              safeText(u.username, 'مستخدم')
            ),
            doctorId: u.doctor_id || undefined,
            patientId: u.patient_id || undefined,
          }));
          setAccounts(mapped);
        }
      })
      .catch(() => {});

    refreshAuditLogs();
  }, [session, refreshAuditLogs]);

  const role: UserRole = session?.role || 'PATIENT';

  const doctorSpecialtyId: string | null =
    role === 'DOCTOR'
      ? (session as any)?.specialtyId ||
        doctors.find((d) => d.id === session?.doctorId)?.specialtyId ||
        selectedSpecialtyId
      : null;

  useEffect(() => {
    if (role === 'DOCTOR' && doctorSpecialtyId) {
      setSelectedSpecialtyId(doctorSpecialtyId);
    }
  }, [role, doctorSpecialtyId]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  const registerAdminAccount = async (data: {
    username: string;
    password: string;
    fullNameAr: string;
    fullNameEn?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const cleanUser = data.username.trim().toLowerCase();
      const res = await fetch(`${API_BASE_URL}/api/auth/register-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUser,
          password: data.password,
          fullNameAr: data.fullNameAr.trim() || cleanUser,
          fullNameEn:
            (data.fullNameEn || '').trim() || data.fullNameAr.trim() || cleanUser,
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.session) {
        return {
          ok: false,
          error:
            payload?.message ||
            payload?.error ||
            (language === 'ar'
              ? 'تعذر إنشاء حساب المدير العام.'
              : 'Failed to create director account.'),
        };
      }

      setHasAdminAccount(true);
      setSession(payload.session);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error:
          language === 'ar'
            ? 'تعذر الاتصال بخادم قاعدة البيانات.'
            : 'Unable to reach database server.',
      };
    }
  };

  const loginWithAccount = async (
    username: string,
    password: string,
    expectedRole?: UserRole
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          password,
          expectedRole,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.session) {
        return {
          ok: false,
          error:
            data?.error ||
            data?.message ||
            (language === 'ar'
              ? 'هذا الحساب غير مخوّل لهذه البوابة أو البيانات غير صحيحة.'
              : 'Invalid credentials or unauthorized for this portal.'),
        };
      }

      const nextSession: ActiveSession = data.session;

      if (expectedRole && nextSession.role !== expectedRole) {
        return {
          ok: false,
          error:
            language === 'ar'
              ? `هذا الحساب بصلاحية (${nextSession.role}) ولا يمكنه الدخول من بوابة (${expectedRole}).`
              : `Account role (${nextSession.role}) cannot sign in through (${expectedRole}) portal.`,
        };
      }

      setSession(nextSession);

      const docSpec =
        (nextSession as any).specialtyId ||
        doctors.find((d) => d.id === nextSession.doctorId)?.specialtyId;
      if (nextSession.role === 'DOCTOR' && docSpec) {
        setSelectedSpecialtyId(docSpec);
      }

      return { ok: true };
    } catch {
      return {
        ok: false,
        error:
          language === 'ar'
            ? 'تعذر الاتصال بخادم قاعدة البيانات.'
            : 'Unable to reach database server.',
      };
    }
  };

  const enterAsPatientGuest = (patientId?: string) => {
    setSession({
      userId: 'guest-patient',
      username: 'guest',
      role: 'PATIENT',
      fullName: {
        ar: 'ضيفنا الكريم (مريض / زائر)',
        en: 'Valued Guest (Patient / Visitor)',
      },
      patientId: patientId || patients[0]?.id,
    });
  };

  const logoutToWelcome = () => {
    setSession(null);
  };

  const addAccount = async (
    acc: Omit<UserAccount, 'id'> & { specialtyId?: string; staffId?: string | null }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (session?.role !== 'ADMIN') {
      return { ok: false, error: 'Unauthorized' };
    }

    try {
      const safeFullName = normalizeLocalized(
        acc.fullName,
        'ar',
        'en',
        safeText(acc.username, 'مستخدم')
      );
      const res = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': 'ADMIN',
          'x-actor-username': session?.username || 'admin',
        },
        body: JSON.stringify({
          username: acc.username.trim().toLowerCase(),
          password: acc.password,
          role: acc.role,
          fullName: safeFullName,
          specialtyId: acc.specialtyId || null,
          doctorId: acc.doctorId || null,
          staffId: acc.staffId || null,
          patientId: acc.patientId || null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      const createdPayload = data?.account || data?.user;

      if (!res.ok || !createdPayload) {
        return {
          ok: false,
          error:
            data?.error ||
            data?.message ||
            (language === 'ar'
              ? 'تعذر إنشاء الحساب (قد يكون اسم المستخدم مستخدماً مسبقاً).'
              : 'Failed to create account (username may already exist).'),
        };
      }

      const createdUser: UserAccount = {
        id: String(createdPayload.id ?? ''),
        username: safeText(createdPayload.username, acc.username),
        password: '',
        role: createdPayload.role || acc.role,
        fullName: normalizeLocalized(
          createdPayload.fullName,
          'ar',
          'en',
          safeFullName.ar
        ),
        doctorId: createdPayload.doctorId,
        patientId: createdPayload.patientId,
      };

      setAccounts((prev) => [createdUser, ...prev]);
      refreshAuditLogs();
      return { ok: true };
    } catch {
      return {
        ok: false,
        error:
          language === 'ar'
            ? 'تعذر الاتصال بخادم قاعدة البيانات أثناء حفظ الحساب.'
            : 'Failed to connect to database server while saving account.',
      };
    }
  };

  const addSpecialty = async (
    spec: Omit<Specialty, 'id'> & { notes?: string }
  ): Promise<Specialty> => {
    if (session?.role !== 'ADMIN') {
      throw new Error(
        language === 'ar'
          ? 'غير مخوّل لإضافة تخصص طبي.'
          : 'Unauthorized to add medical specialty.'
      );
    }

    const res = await fetch(`${API_BASE_URL}/api/specialties`, {
      method: 'POST',
      headers: getActorHeaders(),
      body: JSON.stringify({
        name_ar: safeText(spec.name?.ar, ''),
        name_en: safeText(spec.name?.en, safeText(spec.name?.ar, '')),
        description_ar: safeText(spec.description?.ar, ''),
        description_en: safeText(spec.description?.en, ''),
        notes: spec.notes ?? '',
        color_theme: spec.colorTheme || 'teal',
      }),
    });

    const data = await res.json().catch(() => ({}));
    const s = data?.specialty;
    if (!res.ok || data?.ok === false || !s) {
      throw new Error(
        data?.error ||
          data?.message ||
          (language === 'ar'
            ? `فشل حفظ التخصص في قاعدة البيانات (${res.status}).`
            : `Failed to save specialty to database (${res.status}).`)
      );
    }

    const created = {
      id: String(s.id),
      name: {
        ar: safeText(s.name_ar, spec.name.ar),
        en: safeText(s.name_en, spec.name.en),
      },
      description: {
        ar: safeText(s.description_ar, spec.description?.ar || ''),
        en: safeText(s.description_en, spec.description?.en || ''),
      },
      notes: safeText(s.notes, spec.notes ?? ''),
      colorTheme: s.color_theme || spec.colorTheme || 'teal',
      dynamicFields: spec.dynamicFields || { ar: [], en: [] },
    } as Specialty;

    setSpecialties((prev) =>
      prev.some((item) => item.id === created.id) ? prev : [...prev, created]
    );
    void refreshAuditLogs();
    return created;
  };

  const updateSpecialty = async (
    id: string,
    spec: Partial<Omit<Specialty, 'id'>> & {
      name?: { ar: string; en: string };
      description?: { ar?: string; en?: string };
      notes?: string;
    }
  ): Promise<Specialty> => {
    if (session?.role !== 'ADMIN') {
      throw new Error(
        language === 'ar'
          ? 'غير مخوّل لتعديل تخصص طبي.'
          : 'Unauthorized to update medical specialty.'
      );
    }

    const existing = specialties.find((s) => s.id === id) as
      | (Specialty & { notes?: string })
      | undefined;
    const nameAr = safeText(spec.name?.ar, existing?.name?.ar ?? id);
    const nameEn = safeText(spec.name?.en, existing?.name?.en ?? nameAr);
    const descAr = safeText(spec.description?.ar, existing?.description?.ar ?? '');
    const descEn = safeText(spec.description?.en, existing?.description?.en ?? '');
    const nextNotes = spec.notes !== undefined ? spec.notes : existing?.notes ?? '';

    const res = await fetch(`${API_BASE_URL}/api/specialties/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getActorHeaders(),
      body: JSON.stringify({
        name_ar: nameAr,
        name_en: nameEn,
        description_ar: descAr,
        description_en: descEn,
        notes: nextNotes,
        color_theme: spec.colorTheme ?? existing?.colorTheme ?? 'teal',
      }),
    });

    const data = await res.json().catch(() => ({}));
    const s = data?.specialty;
    if (!res.ok || data?.ok === false) {
      throw new Error(
        data?.error ||
          data?.message ||
          (language === 'ar'
            ? `فشل تعديل التخصص (${res.status}).`
            : `Failed to update specialty (${res.status}).`)
      );
    }

    const updated = {
      id,
      name: {
        ar: safeText(s?.name_ar, nameAr),
        en: safeText(s?.name_en, nameEn),
      },
      description: {
        ar: safeText(s?.description_ar, descAr),
        en: safeText(s?.description_en, descEn),
      },
      notes: safeText(s?.notes, nextNotes),
      colorTheme: s?.color_theme ?? spec.colorTheme ?? existing?.colorTheme ?? 'teal',
      dynamicFields: existing?.dynamicFields || { ar: [], en: [] },
    } as Specialty;

    setSpecialties((prev) => prev.map((item) => (item.id === id ? updated : item)));
    void refreshAuditLogs();
    return updated;
  };

  const deleteSpecialty = async (specialtyId: string): Promise<void> => {
    if (session?.role !== 'ADMIN') {
      throw new Error(
        language === 'ar'
          ? 'غير مخوّل لحذف تخصص طبي.'
          : 'Unauthorized to delete medical specialty.'
      );
    }

    const res = await fetch(`${API_BASE_URL}/api/specialties/${encodeURIComponent(specialtyId)}`, {
      method: 'DELETE',
      headers: getActorHeaders(),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      throw new Error(
        data?.error ||
          data?.message ||
          (language === 'ar'
            ? `فشل حذف التخصص (${res.status}).`
            : `Failed to delete specialty (${res.status}).`)
      );
    }

    setSpecialties((prev) => {
      const next = prev.filter((item) => item.id !== specialtyId);
      if (selectedSpecialtyId === specialtyId) {
        setSelectedSpecialtyId(next[0]?.id || 'dentistry');
      }
      return next;
    });
    void refreshAuditLogs();
  };

  const addDoctor = (doc: Omit<Doctor, 'id'>): string => {
    const tempId = `tmp-doc-${Date.now()}`;
    if (session?.role !== 'ADMIN') return tempId;

    const safeName = normalizeLocalized(doc.name, 'ar', 'en', 'طبيب');
    const safeTitle = normalizeLocalized(doc.title, 'ar', 'en', 'طبيب اختصاصي');
    const safeSchedule = normalizeLocalized(doc.schedule, 'ar', 'en', 'يومياً (9 ص - 5 م)');

    const created: Doctor = {
      ...doc,
      id: tempId,
      name: safeName,
      title: safeTitle,
      schedule: safeSchedule,
      status: doc.status || 'AVAILABLE',
    };
    setDoctors((prev) => [...prev, created]);

    fetch(`${API_BASE_URL}/api/doctors`, {
      method: 'POST',
      headers: getActorHeaders(),
      body: JSON.stringify({
        name_ar: safeName.ar,
        name_en: safeName.en,
        specialty_id: doc.specialtyId || 'dentistry',
        title_ar: safeTitle.ar,
        title_en: safeTitle.en,
        schedule_ar: safeSchedule.ar,
        schedule_en: safeSchedule.en,
        status: doc.status || 'AVAILABLE',
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const d = data?.doctor;
        if (d?.id) {
          setDoctors((prev) =>
            prev.map((item) =>
              item.id === tempId
                ? {
                    ...item,
                    id: String(d.id),
                    name: {
                      ar: safeText(d.name_ar, safeName.ar),
                      en: safeText(d.name_en, safeName.en),
                    },
                  }
                : item
            )
          );
        }
        refreshAuditLogs();
      })
      .catch(() => {});

    return tempId;
  };

  const deleteDoctor = async (doctorId: string): Promise<void> => {
  if (session?.role !== 'ADMIN') return;

  const previousDoctors = doctors;
  setDoctors((prev) => prev.filter((d) => d.id !== doctorId));

  try {
    const res = await fetch(`${API_BASE_URL}/api/doctors/${encodeURIComponent(doctorId)}`, {
      method: 'DELETE',
      headers: getActorHeaders(),
    });

    if (!res.ok && res.status !== 404) {
      // استرجاع الحالة إذا فشل الحذف لأسباب غير 404
      setDoctors(previousDoctors);
      throw new Error(`DELETE_DOCTOR_FAILED_${res.status}`);
    }

    void refreshAuditLogs();
  } catch (err) {
    // إذا كان خطأ شبكة فعلياً (وليس 404)، أعد القائمة أو أظهر تنبيهاً حسب حاجتك
    if (err instanceof Error && err.message.startsWith('DELETE_DOCTOR_FAILED_')) {
      throw err;
    }
  }
};


  const addStaff = (member: Omit<StaffMember, 'id'>) => {
    if (session?.role !== 'ADMIN') return;
    const tempId = `tmp-st-${Date.now()}`;
    const safeName = normalizeLocalized(member.name, 'ar', 'en', 'موظف');
    const created: StaffMember = { ...member, id: tempId, name: safeName };
    setStaff((prev) => [...prev, created]);

    fetch(`${API_BASE_URL}/api/staff`, {
      method: 'POST',
      headers: getActorHeaders(),
      body: JSON.stringify({
        name_ar: safeName.ar,
        name_en: safeName.en,
        phone: member.phone,
        shift: member.shift,
      }),
    }).catch(() => {});
  };

  const addPatientBooking = (data: {
    fullName: string;
    age: number;
    phone: string;
    specialtyId: string;
    assignedDoctorId?: string;
    symptoms: string;
  }): Patient => {
    const triage = runSmartTriage(data.symptoms, data.specialtyId, clinicalContext);
    const defaultDoc =
      data.assignedDoctorId ||
      doctors.find((d) => d.specialtyId === triage.suggestedSpecialtyId)?.id ||
      doctors[0]?.id;

    const tempId = `tmp-${Date.now()}`;
    const newPatient: Patient = {
      id: tempId,
      fullName: data.fullName,
      age: data.age,
      phone: data.phone,
      specialtyId: triage.suggestedSpecialtyId,
      assignedDoctorId: defaultDoc,
      symptoms: data.symptoms,
      priority: triage.priority,
      journeyStage: 'BOOKED',
      createdAt: new Date().toISOString().slice(0, 10),
      aiTriageSuggestion: triage.suggestion,
      visits: [],
    };

    setPatients((prev) => {
      const next = [newPatient, ...prev];
      persistPatientsLocal(next);
      return next;
    });

    const isReceptionistOrAdmin =
      session?.role === 'RECEPTIONIST' || session?.role === 'ADMIN';
    const isGuestOrPatient =
      !session || session.userId === 'guest-patient' || session.role === 'PATIENT';

    if (isReceptionistOrAdmin || isGuestOrPatient) {
      syncPatientCreateToDb(newPatient, tempId);
    }

    if (triage.priority === 'EMERGENCY') {
      setClinicalContext('EMERGENCY');
    }
    return newPatient;
  };

  const registerWalkInPatient = (input: NewWalkInPatientInput): Patient => {
    const triage = runSmartTriage(input.symptoms, input.specialtyId, clinicalContext);
    const defaultDoc =
      doctors.find((d) => d.specialtyId === triage.suggestedSpecialtyId)?.id ||
      doctors[0]?.id;

    const tempId = `tmp-${Date.now()}`;
    const newPatient: Patient = {
      id: tempId,
      fullName: input.fullName,
      age: input.age,
      phone: input.phone,
      specialtyId: triage.suggestedSpecialtyId,
      assignedDoctorId: defaultDoc,
      symptoms: input.symptoms,
      priority: triage.priority,
      journeyStage: input.journeyStage,
      createdAt: new Date().toISOString().slice(0, 10),
      aiTriageSuggestion: triage.suggestion,
      visits: [],
    };

    setPatients((prev) => {
      const next = [newPatient, ...prev];
      persistPatientsLocal(next);
      return next;
    });

    const isReceptionistOrAdmin =
      session?.role === 'RECEPTIONIST' || session?.role === 'ADMIN';
    const isGuestOrPatient =
      !session || session.userId === 'guest-patient' || session.role === 'PATIENT';
    const depositPaid = Boolean(input.depositConfirmed);

    if (isReceptionistOrAdmin || (isGuestOrPatient && depositPaid)) {
      syncPatientCreateToDb(newPatient, tempId);
    }

    if (triage.priority === 'EMERGENCY') {
      setClinicalContext('EMERGENCY');
    }
    return newPatient;
  };

  const deletePatientRecord = (patientId: string) => {
    setPatients((prev) => {
      const next = prev.filter((p) => p.id !== patientId);
      persistPatientsLocal(next);
      return next;
    });
    syncPatientDeleteToDb(patientId);
  };

  const updatePatientStage = (patientId: string, stage: JourneyStage) => {
    if (!session) return;
    if (session.role !== 'RECEPTIONIST' && session.role !== 'DOCTOR' && session.role !== 'ADMIN') {
      return;
    }
    setPatients((prev) => {
      const next = prev.map((p) => (p.id === patientId ? { ...p, journeyStage: stage } : p));
      persistPatientsLocal(next);
      return next;
    });
    syncPatientUpdateToDb(patientId, { journeyStage: stage });
  };

  const updatePatientVitals = (patientId: string, vitals: VitalSigns) => {
    if (!session) return;
    if (session.role !== 'NURSE' && session.role !== 'ADMIN') return;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let updatedVitalsPayload: VitalSigns | undefined;
    let updatedStage: JourneyStage | undefined;

    setPatients((prev) => {
      const next = prev.map((p) => {
        if (p.id !== patientId) return p;
        const mergedVitals: VitalSigns = { ...p.vitals, ...vitals, updatedAt: timestamp };
        const nextStage: JourneyStage = p.journeyStage === 'BOOKED' ? 'CHECKED_IN' : p.journeyStage;
        updatedVitalsPayload = mergedVitals;
        updatedStage = nextStage;
        return {
          ...p,
          vitals: mergedVitals,
          journeyStage: nextStage,
        };
      });
      persistPatientsLocal(next);
      return next;
    });

    if (updatedVitalsPayload) {
      syncPatientUpdateToDb(patientId, {
        vitals: updatedVitalsPayload,
        ...(updatedStage ? { journeyStage: updatedStage } : {}),
      });
    }
  };

  const addTreatmentVisit = (
    patientId: string,
    visit: Omit<TreatmentVisit, 'id' | 'date'>
  ) => {
    if (!session) return;
    if (session.role !== 'DOCTOR' && session.role !== 'ADMIN') return;

    const tempVisitId = `tmp-v-${Date.now()}`;
    const newVisit: TreatmentVisit = {
      ...visit,
      id: tempVisitId,
      date: new Date().toISOString().slice(0, 10),
    };

    let nextVisitsList: TreatmentVisit[] = [newVisit];
    setPatients((prev) => {
      const next = prev.map((p) => {
        if (p.id !== patientId) return p;
        nextVisitsList = [...p.visits, newVisit];
        return {
          ...p,
          journeyStage: 'TREATMENT_PLAN' as JourneyStage,
          visits: nextVisitsList,
        };
      });
      persistPatientsLocal(next);
      return next;
    });

    syncPatientUpdateToDb(patientId, {
      journeyStage: 'TREATMENT_PLAN',
      visits: nextVisitsList,
    });
  };

  const addFinancialRecord = (rec: Omit<FinancialRecord, 'id' | 'date'>): FinancialRecord => {
    const tempId = `tmp-f-${Date.now()}`;
    const newRecord: FinancialRecord = {
      ...rec,
      id: tempId,
      date: new Date().toISOString().slice(0, 10),
    };

    if (session?.role === 'ADMIN' || session?.role === 'RECEPTIONIST') {
      setFinancials((prev) => [newRecord, ...prev]);

      fetch(`${API_BASE_URL}/api/financials`, {
        method: 'POST',
        headers: getActorHeaders(),
        body: JSON.stringify({
          date: newRecord.date,
          patientName: newRecord.patientName,
          specialtyName: newRecord.specialtyName,
          type: newRecord.type,
          amount: newRecord.amount,
          status: newRecord.status,
          doctorId: newRecord.doctorId || null,
          doctorName: newRecord.doctorName || null,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.record?.id) {
            setFinancials((prev) =>
              prev.map((f) => (f.id === tempId ? { ...f, id: String(data.record.id) } : f))
            );
          }
          if (session?.role === 'ADMIN') refreshAuditLogs();
        })
        .catch(() => {});
    }

    return newRecord;
  };

  return (
    <MedicalContext.Provider
      value={{
        language,
        toggleLanguage,
        session,
        hasAdminAccount,
        accounts,
        auditLogs,
        refreshAuditLogs,
        refreshSpecialties,
        registerAdminAccount,
        loginWithAccount,
        enterAsPatientGuest,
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
        addDoctor,
        deleteDoctor,
        addStaff,
        addPatientBooking,
        registerWalkInPatient,
        deletePatientRecord,
        updatePatientStage,
        updatePatientVitals,
        addTreatmentVisit,
        addFinancialRecord,
      }}
    >
      {children}
    </MedicalContext.Provider>
  );
};

export const useMedical = (): MedicalContextType => {
  const ctx = useContext(MedicalContext);
  if (!ctx) throw new Error('useMedical must be used inside MedicalProvider');
  return ctx;
};
