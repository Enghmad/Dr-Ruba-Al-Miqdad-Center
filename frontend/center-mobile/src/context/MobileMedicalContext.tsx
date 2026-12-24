import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';
import type {
  ActiveSession,
  Doctor,
  FinancialRecord,
  JourneyStage,
  Language,
  Patient,
  Specialty,
  UserRole,
  VitalSigns,
} from '../types/medical';

const SESSION_STORAGE_KEY = '@rsmc_session_v1';
const PATIENTS_BACKUP_KEY = '@rsmc_patients_backup_v1';

interface RegisterAdminInput {
  username: string;
  password: string;
  fullNameAr: string;
  fullNameEn: string;
}

interface NewSpecialtyInput {
  id?: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  colorTheme?: Specialty['colorTheme'];
}

interface NewBookingInput {
  fullName: string;
  age: number;
  phone: string;
  specialtyId: string;
  assignedDoctorId?: string;
  symptoms: string;
  priority?: Patient['priority'];
  depositAmount?: number;
}

interface MobileMedicalContextValue {
  language: Language;
  toggleLanguage: () => void;
  loading: boolean;
  error: string | null;
  session: ActiveSession | null;
  hasAdminAccount: boolean;
  specialties: Specialty[];
  doctors: Doctor[];
  patients: Patient[];
  financials: FinancialRecord[];
  refreshBootstrap: () => Promise<void>;
  loginWithAccount: (
    username: string,
    password: string,
    expectedRole?: UserRole
  ) => Promise<{ ok: boolean; error?: string }>;
  registerAdminAccount: (input: RegisterAdminInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  addSpecialty: (input: NewSpecialtyInput) => Promise<{ ok: boolean; error?: string }>;
  deleteSpecialty: (specialtyId: string) => Promise<{ ok: boolean; error?: string }>;
  createPatientBooking: (
    input: NewBookingInput
  ) => Promise<{ ok: boolean; error?: string; patient?: Patient }>;
  updatePatientStage: (
    patientId: string,
    journeyStage: JourneyStage
  ) => Promise<{ ok: boolean; error?: string }>;
  updatePatientVitals: (
    patientId: string,
    vitals: VitalSigns
  ) => Promise<{ ok: boolean; error?: string }>;
}

const MobileMedicalContext = createContext<MobileMedicalContextValue | null>(null);

function normalizeSpecialty(raw: any): Specialty {
  const id = String(raw?.id || `spec-${Date.now()}`);
  const ar = String(raw?.name?.ar ?? raw?.name_ar ?? raw?.name ?? id);
  const en = String(raw?.name?.en ?? raw?.name_en ?? ar);
  const descAr = String(raw?.description?.ar ?? raw?.description_ar ?? '');
  const descEn = String(raw?.description?.en ?? raw?.description_en ?? descAr);
  return {
    id,
    name: { ar, en },
    description: { ar: descAr, en: descEn },
    colorTheme: raw?.colorTheme ?? raw?.color_theme ?? 'teal',
  };
}

function normalizeDoctor(raw: any): Doctor {
  return {
    id: String(raw?.id || ''),
    name: {
      ar: String(raw?.name?.ar ?? raw?.name_ar ?? raw?.id ?? ''),
      en: String(raw?.name?.en ?? raw?.name_en ?? raw?.name_ar ?? raw?.id ?? ''),
    },
    specialtyId: String(raw?.specialtyId ?? raw?.specialty_id ?? ''),
    title: {
      ar: String(raw?.title?.ar ?? raw?.title_ar ?? 'طبيب اختصاصي'),
      en: String(raw?.title?.en ?? raw?.title_en ?? 'Specialist'),
    },
    schedule:
      raw?.schedule ??
      (raw?.schedule_ar || raw?.schedule_en
        ? { ar: String(raw.schedule_ar || ''), en: String(raw.schedule_en || '') }
        : undefined),
    status: raw?.status ?? 'AVAILABLE',
  };
}

function normalizeFinancial(raw: any): FinancialRecord {
  return {
    id: String(raw?.id || ''),
    date: String(raw?.date || ''),
    patientName: String(raw?.patientName ?? raw?.patient_name ?? ''),
    specialtyName: String(raw?.specialtyName ?? raw?.specialty_name ?? ''),
    type: String(raw?.type || 'CONSULTATION_INCOME'),
    amount: Number(raw?.amount) || 0,
    status: raw?.status === 'PENDING' ? 'PENDING' : 'PAID',
    doctorId: raw?.doctorId ?? raw?.doctor_id ?? undefined,
    doctorName: raw?.doctorName ?? raw?.doctor_name ?? undefined,
  };
}

export const MobileMedicalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('ar');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [hasAdminAccount, setHasAdminAccount] = useState(true);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [financials, setFinancials] = useState<FinancialRecord[]>([]);

  const buildAuthHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.username) headers['x-actor-username'] = session.username;
    if (session?.role) headers['x-user-role'] = session.role;
    return headers;
  }, [session]);

  const refreshBootstrap = useCallback(async () => {
    setError(null);
    try {
      const [bootRes, adminRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/bootstrap`),
        fetch(`${API_BASE_URL}/api/auth/admin-status`),
      ]);

      if (!bootRes.ok) {
        throw new Error(`Bootstrap failed (${bootRes.status})`);
      }
      const bootData = await bootRes.json();

      const nextSpecs = Array.isArray(bootData.specialties)
        ? bootData.specialties.map(normalizeSpecialty)
        : [];
      const nextDocs = Array.isArray(bootData.doctors)
        ? bootData.doctors.map(normalizeDoctor)
        : [];
      const nextPatients = Array.isArray(bootData.patients) ? bootData.patients : [];
      const nextFinancials = Array.isArray(bootData.financials)
        ? bootData.financials.map(normalizeFinancial)
        : [];

      setSpecialties(nextSpecs);
      setDoctors(nextDocs);
      setPatients(nextPatients);
      setFinancials(nextFinancials);
      await AsyncStorage.setItem(PATIENTS_BACKUP_KEY, JSON.stringify(nextPatients));

      if (adminRes.ok) {
        const adminData = await adminRes.json();
        if (typeof adminData.hasAdmin === 'boolean') {
          setHasAdminAccount(adminData.hasAdmin);
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'تعذر الاتصال بالخادم';
      setError(msg);
      const backupRaw = await AsyncStorage.getItem(PATIENTS_BACKUP_KEY);
      if (backupRaw) {
        try {
          setPatients(JSON.parse(backupRaw));
        } catch {
          // ignore
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const savedSession = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
        if (savedSession) {
          setSession(JSON.parse(savedSession));
        }
      } catch {
        // ignore
      }
      await refreshBootstrap();
    })();
  }, [refreshBootstrap]);

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const loginWithAccount = useCallback(
    async (username: string, password: string, expectedRole?: UserRole) => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password, expectedRole }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.session) {
          return { ok: false, error: data.error || 'بيانات الدخول غير صحيحة' };
        }
        setSession(data.session);
        await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data.session));
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم' };
      }
    },
    []
  );

  const registerAdminAccount = useCallback(async (input: RegisterAdminInput) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.session) {
        return { ok: false, error: data.message || data.error || 'تعذر إنشاء الحساب' };
      }
      setHasAdminAccount(true);
      setSession(data.session);
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data.session));
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم' };
    }
  }, []);

  const logout = useCallback(async () => {
    setSession(null);
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
  }, []);

  const addSpecialty = useCallback(
    async (input: NewSpecialtyInput) => {
      try {
        const id = input.id?.trim() || `spec-${Date.now()}`;
        const res = await fetch(`${API_BASE_URL}/api/specialties`, {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify({
            id,
            name: { ar: input.nameAr.trim(), en: (input.nameEn || input.nameAr).trim() },
            description: {
              ar: input.descriptionAr.trim(),
              en: (input.descriptionEn || input.descriptionAr).trim(),
            },
            colorTheme: input.colorTheme || 'teal',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'فشل حفظ التخصص' };
        }
        await refreshBootstrap();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم' };
      }
    },
    [buildAuthHeaders, refreshBootstrap]
  );

  const deleteSpecialty = useCallback(
    async (specialtyId: string) => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/specialties/${encodeURIComponent(specialtyId)}`, {
          method: 'DELETE',
          headers: buildAuthHeaders(),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'فشل حذف التخصص' };
        }
        await refreshBootstrap();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم' };
      }
    },
    [buildAuthHeaders, refreshBootstrap]
  );

  const createPatientBooking = useCallback(
    async (input: NewBookingInput) => {
      try {
        const patientId = `p-${Date.now()}`;
        const res = await fetch(`${API_BASE_URL}/api/patients`, {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify({
            id: patientId,
            fullName: input.fullName.trim(),
            age: Number(input.age) || 0,
            phone: input.phone.trim(),
            specialtyId: input.specialtyId,
            assignedDoctorId: input.assignedDoctorId || null,
            registeredByUsername: session?.username || 'mobile_guest',
            symptoms: input.symptoms.trim(),
            priority: input.priority || 'ROUTINE',
            journeyStage: 'BOOKED',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'فشل تسجيل الحجز' };
        }

        const specName =
          specialties.find((s) => s.id === input.specialtyId)?.name.ar || input.specialtyId;
        const doc = doctors.find((d) => d.id === input.assignedDoctorId);
        await fetch(`${API_BASE_URL}/api/financials`, {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify({
            patientName: input.fullName.trim(),
            specialtyName: specName,
            type: 'DEPOSIT_INCOME',
            amount: Number(input.depositAmount ?? 100),
            status: 'PAID',
            doctorId: doc?.id || null,
            doctorName: doc?.name.ar || null,
          }),
        });

        await refreshBootstrap();
        return { ok: true, patient: data.patient };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم' };
      }
    },
    [buildAuthHeaders, doctors, refreshBootstrap, session?.username, specialties]
  );

  const updatePatientStage = useCallback(
    async (patientId: string, journeyStage: JourneyStage) => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/patients/${encodeURIComponent(patientId)}`, {
          method: 'PATCH',
          headers: buildAuthHeaders(),
          body: JSON.stringify({ journeyStage }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'فشل تحديث المرحلة' };
        }
        await refreshBootstrap();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم' };
      }
    },
    [buildAuthHeaders, refreshBootstrap]
  );

  const updatePatientVitals = useCallback(
    async (patientId: string, vitals: VitalSigns) => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/patients/${encodeURIComponent(patientId)}`, {
          method: 'PATCH',
          headers: buildAuthHeaders(),
          body: JSON.stringify({
            vitals: { ...vitals, updatedAt: new Date().toISOString() },
            journeyStage: 'TRIAGED',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'فشل حفظ العلامات الحيوية' };
        }
        await refreshBootstrap();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم' };
      }
    },
    [buildAuthHeaders, refreshBootstrap]
  );

  const value = useMemo<MobileMedicalContextValue>(
    () => ({
      language,
      toggleLanguage,
      loading,
      error,
      session,
      hasAdminAccount,
      specialties,
      doctors,
      patients,
      financials,
      refreshBootstrap,
      loginWithAccount,
      registerAdminAccount,
      logout,
      addSpecialty,
      deleteSpecialty,
      createPatientBooking,
      updatePatientStage,
      updatePatientVitals,
    }),
    [
      language,
      toggleLanguage,
      loading,
      error,
      session,
      hasAdminAccount,
      specialties,
      doctors,
      patients,
      financials,
      refreshBootstrap,
      loginWithAccount,
      registerAdminAccount,
      logout,
      addSpecialty,
      deleteSpecialty,
      createPatientBooking,
      updatePatientStage,
      updatePatientVitals,
    ]
  );

  return <MobileMedicalContext.Provider value={value}>{children}</MobileMedicalContext.Provider>;
};

export function useMobileMedical(): MobileMedicalContextValue {
  const ctx = useContext(MobileMedicalContext);
  if (!ctx) {
    throw new Error('useMobileMedical must be used within MobileMedicalProvider');
  }
  return ctx;
}
