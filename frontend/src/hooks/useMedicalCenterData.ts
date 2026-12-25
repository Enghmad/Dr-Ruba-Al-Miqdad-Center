import { useState, useEffect, useCallback, useRef } from 'react';
import { persistToDatabase, fetchFromDatabase } from '../services/databaseSync';
import type { ReceptionReplyInfo, WaitlistEntryItem } from '../components/ReceptionSection';
import type { Patient, UserRole } from '../types/medical';
import type {
  PersonProfileCard,
  ExtraProfileDetails,
  PendingShamCashRequest,
  ConfirmedBookingPayment,
  LiveNotificationItem,
  FinancialEntryItem,
  DoctorCustomClinicalEntry,
  PatientSessionRecord,
} from '../types/medicalCenterUi';
import {
  SHAMCASH_ACCOUNT_ID,
  DEPOSIT_AMOUNT_SYP,
  STAGE_LABELS,
} from '../constants/medicalCenterConstants';

const PATIENTS_STORAGE_KEY = 'medical_center_patients_v1';
const NOTIFICATION_TTL_MS = 60 * 1000;

export type ExpirableNotificationItem = LiveNotificationItem & { createdAtMs?: number };

export const resolveNotifTime = (item: ExpirableNotificationItem, fallback: number): number => {
  if (typeof item?.createdAtMs === 'number' && Number.isFinite(item.createdAtMs)) {
    return item.createdAtMs;
  }
  const match = String(item?.id || '').match(/notif-(\d+)/);
  return match?.[1] ? Number(match[1]) || fallback : fallback;
};

export const parseDoctorSlots = (scheduleText: string, _isAr: boolean): string[] => {
  const parts = (scheduleText || '')
    .split(/[،,|;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [];
};

type LocalizedInput =
  | { ar?: string; en?: string }
  | string
  | null
  | undefined;

const pickLocalized = (
  value: LocalizedInput,
  language: 'ar' | 'en',
  fallbackAr?: string,
  fallbackEn?: string,
  defaultText = ''
): string => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed) return trimmed;
  } else if (value && typeof value === 'object') {
    const preferred = language === 'ar' ? value.ar : value.en;
    const alt = language === 'ar' ? value.en : value.ar;
    if (typeof preferred === 'string' && preferred.trim()) return preferred.trim();
    if (typeof alt === 'string' && alt.trim()) return alt.trim();
  }
  const fb = language === 'ar' ? fallbackAr : fallbackEn;
  if (typeof fb === 'string' && fb.trim()) return fb.trim();
  const fbAlt = language === 'ar' ? fallbackEn : fallbackAr;
  if (typeof fbAlt === 'string' && fbAlt.trim()) return fbAlt.trim();
  return defaultText;
};

const pickArText = (value: LocalizedInput, fallbackAr?: string): string => {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (value && typeof value === 'object') {
    if (typeof value.ar === 'string' && value.ar.trim()) return value.ar.trim();
    if (typeof value.en === 'string' && value.en.trim()) return value.en.trim();
  }
  return typeof fallbackAr === 'string' ? fallbackAr.trim() : '';
};

interface UseMedicalCenterDataParams {
  language: 'ar' | 'en';
  activeViewRole: UserRole;
  session: {
    patientId?: string;
    doctorId?: string;
    role: UserRole;
    fullName?: { ar?: string; en?: string };
  };
  specialties: Array<{
    id: string;
    name?: { ar?: string; en?: string };
    name_ar?: string;
    name_en?: string;
  }>;
  doctors: Array<{
    id: string;
    name?: { ar?: string; en?: string };
    name_ar?: string;
    name_en?: string;
    title?: { ar?: string; en?: string };
    title_ar?: string;
    title_en?: string;
    specialtyId?: string;
    specialty_id?: string;
    schedule?: { ar?: string; en?: string };
    schedule_ar?: string;
    schedule_en?: string;
    status?: string;
  }>;
  staff: Array<{
    id: string;
    name?: { ar?: string; en?: string };
    name_ar?: string;
    name_en?: string;
    position?: { ar?: string; en?: string };
    department?: { ar?: string; en?: string };
    phone?: string;
  }>;
  accounts: Array<{
    id: string;
    username: string;
    role: UserRole;
    fullName?: { ar?: string; en?: string };
    full_name_ar?: string;
    full_name_en?: string;
    doctorId?: string;
  }>;
  patients: Patient[];
  financials: unknown[];
  activeSpecialtyId: string;
  activeSpecialtyName: string;
  activeDoctorName?: string;
  canConfirmShamCashDeposit: boolean;
  roleLabels: Record<UserRole, { ar: string; en: string }>;
  registerWalkInPatient: (input: {
    fullName: string;
    age: number;
    phone: string;
    specialtyId: string;
    symptoms: string;
    journeyStage: Patient['journeyStage'];
    depositConfirmed?: boolean;
    depositAmount?: number;
  }) => Patient;
  addFinancialRecord: (input: {
    patientName: string;
    specialtyName: string;
    type: 'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE';
    amount: number;
    status: 'PAID' | 'PENDING';
    doctorId?: string;
    doctorName?: string;
  }) => { id?: string } | void;
}

const sameStringArray = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((val, idx) => val === b[idx]);

export function useMedicalCenterData(params: UseMedicalCenterDataParams) {
  const {
    language,
    activeViewRole,
    session,
    specialties,
    doctors,
    staff,
    accounts,
    patients,
    financials,
    activeSpecialtyId,
    activeSpecialtyName,
    activeDoctorName,
    canConfirmShamCashDeposit,
    roleLabels,
    registerWalkInPatient,
    addFinancialRecord,
  } = params;

  const isAr = language === 'ar';

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('30');
  const [phone, setPhone] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [preferredDoctorId, setPreferredDoctorId] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [lastBookingNote, setLastBookingNote] = useState<string | null>(null);

  const [pendingRequests, setPendingRequests] = useState<PendingShamCashRequest[]>([]);
  const [confirmedPaymentsMap, setConfirmedPaymentsMap] = useState<
    Record<string, ConfirmedBookingPayment>
  >({});
  const [receptionRepliesMap, setReceptionRepliesMap] = useState<
    Record<string, ReceptionReplyInfo>
  >({});
  const [doctorSlotsMap, setDoctorSlotsMap] = useState<Record<string, string[]>>({});
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntryItem[]>([]);
  const [sypFinancialRecordIds, setSypFinancialRecordIds] = useState<Record<string, boolean>>({});
  const [liveNotifications, setLiveNotifications] = useState<ExpirableNotificationItem[]>([]);
  const [clockNowMs, setClockNowMs] = useState(() => Date.now());
  const [patientSessionsMap, setPatientSessionsMap] = useState<
    Record<string, PatientSessionRecord[]>
  >({});
  const [doctorCustomEntries, setDoctorCustomEntries] = useState<DoctorCustomClinicalEntry[]>([]);
  const [financialEdits, setFinancialEdits] = useState<
    Record<string, { patientName?: string; amount?: number; date?: string }>
  >({});
  const [profileDetailsMap, setProfileDetailsMap] = useState<Record<string, ExtraProfileDetails>>({});
  const [scheduleOverrides, setScheduleOverrides] = useState<Record<string, string>>({});
  const [deletedKeys, setDeletedKeys] = useState<Record<string, boolean>>({});
  const [ownPatientIds, setOwnPatientIds] = useState<string[]>(() =>
    session?.patientId ? [session.patientId] : []
  );
  const [myPatientId, setMyPatientId] = useState(session?.patientId || '');

  const syncCollection = useCallback(async <T,>(collection: string, data: T) => {
    await persistToDatabase(collection, data, 'POST');
  }, []);

  const prevNotifsJsonRef = useRef('');
  const lastPatientsSyncJsonRef = useRef('');
  const lastFinancialsSyncJsonRef = useRef('');
  const lastAccountsSyncJsonRef = useRef('');
  const lastDoctorsSyncJsonRef = useRef('');
  const lastStaffSyncJsonRef = useRef('');

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setClockNowMs(now);
      setLiveNotifications((prev) => {
        if (!prev.length) return prev;
        const remaining = prev.filter(
          (item) => now - resolveNotifTime(item, now) < NOTIFICATION_TTL_MS
        );
        if (remaining.length === prev.length) return prev;
        const json = JSON.stringify(remaining);
        if (json !== prevNotifsJsonRef.current) {
          prevNotifsJsonRef.current = json;
          void syncCollection('live_notifications', remaining);
        }
        return remaining;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [syncCollection]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [
        edits,
        customDocs,
        pending,
        confirmed,
        replies,
        sypIds,
        schedules,
        profiles,
        notifs,
        sessions,
        savedSlots,
        savedWaitlist,
      ] = await Promise.all([
        fetchFromDatabase<typeof financialEdits>('financial_edits', {}),
        fetchFromDatabase<DoctorCustomClinicalEntry[]>('doctor_custom_entries', []),
        fetchFromDatabase<PendingShamCashRequest[]>('pending_shamcash_requests', []),
        fetchFromDatabase<Record<string, ConfirmedBookingPayment>>('confirmed_payments', {}),
        fetchFromDatabase<Record<string, ReceptionReplyInfo>>('reception_replies', {}),
        fetchFromDatabase<Record<string, boolean>>('syp_financial_ids', {}),
        fetchFromDatabase<Record<string, string>>('schedule_overrides', {}),
        fetchFromDatabase<Record<string, ExtraProfileDetails>>('profile_details', {}),
        fetchFromDatabase<ExpirableNotificationItem[]>('live_notifications', []),
        fetchFromDatabase<Record<string, PatientSessionRecord[]>>('patient_journey_sessions', {}),
        fetchFromDatabase<Record<string, string[]>>('doctor_available_slots', {}),
        fetchFromDatabase<WaitlistEntryItem[]>('booking_waitlist', []),
      ]);
      if (!mounted) return;
      const now = Date.now();
      const activeNotifs = (Array.isArray(notifs) ? notifs : [])
        .map((n) => ({ ...n, createdAtMs: resolveNotifTime(n, now) }))
        .filter((n) => now - n.createdAtMs < NOTIFICATION_TTL_MS);

      setFinancialEdits(edits || {});
      setDoctorCustomEntries(Array.isArray(customDocs) ? customDocs : []);
      setPendingRequests(Array.isArray(pending) ? pending : []);
      setConfirmedPaymentsMap(confirmed || {});
      setReceptionRepliesMap(replies || {});
      setSypFinancialRecordIds(sypIds || {});
      setScheduleOverrides(schedules || {});
      setProfileDetailsMap(profiles || {});
      setLiveNotifications(activeNotifs);
      prevNotifsJsonRef.current = JSON.stringify(activeNotifs);
      setPatientSessionsMap(sessions || {});
      setDoctorSlotsMap(savedSlots || {});
      setWaitlistEntries(Array.isArray(savedWaitlist) ? savedWaitlist : []);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const safePatients = Array.isArray(patients) ? patients.filter(Boolean) : [];
  const safeFinancials = Array.isArray(financials) ? financials.filter(Boolean) : [];
  const safeAccounts = Array.isArray(accounts) ? accounts.filter(Boolean) : [];
  const safeDoctors = Array.isArray(doctors) ? doctors.filter(Boolean) : [];
  const safeStaff = Array.isArray(staff) ? staff.filter(Boolean) : [];
  const safeSpecialties = Array.isArray(specialties) ? specialties.filter(Boolean) : [];

  useEffect(() => {
    const json = JSON.stringify(safePatients);
    if (json === lastPatientsSyncJsonRef.current) return;
    lastPatientsSyncJsonRef.current = json;
    try {
      localStorage.setItem(PATIENTS_STORAGE_KEY, json);
    } catch {
      // ignore storage errors
    }
    void syncCollection('patients_registry', safePatients);
  }, [safePatients, syncCollection]);

  useEffect(() => {
    const json = JSON.stringify(safeFinancials);
    if (json === lastFinancialsSyncJsonRef.current) return;
    lastFinancialsSyncJsonRef.current = json;
    void syncCollection('financial_records_snapshot', safeFinancials);
  }, [safeFinancials, syncCollection]);

  useEffect(() => {
    const json = JSON.stringify(safeAccounts);
    if (json === lastAccountsSyncJsonRef.current) return;
    lastAccountsSyncJsonRef.current = json;
    void syncCollection('accounts_registry', safeAccounts);
  }, [safeAccounts, syncCollection]);

  useEffect(() => {
    const json = JSON.stringify(safeDoctors);
    if (json === lastDoctorsSyncJsonRef.current) return;
    lastDoctorsSyncJsonRef.current = json;
    void syncCollection('doctors_registry', safeDoctors);
  }, [safeDoctors, syncCollection]);

  useEffect(() => {
    const json = JSON.stringify(safeStaff);
    if (json === lastStaffSyncJsonRef.current) return;
    lastStaffSyncJsonRef.current = json;
    void syncCollection('staff_registry', safeStaff);
  }, [safeStaff, syncCollection]);

  const sessionNameAr = session?.fullName?.ar || '';
  const sessionNameEn = session?.fullName?.en || '';

  useEffect(() => {
    if (activeViewRole !== 'PATIENT') return;
    const matched: string[] = session?.patientId ? [session.patientId] : [];
    const norm = (sessionNameAr || sessionNameEn || '').trim().toLowerCase();
    if (norm) {
      safePatients.forEach((p) => {
        if ((p.fullName || '').trim().toLowerCase() === norm && !matched.includes(p.id)) {
          matched.push(p.id);
        }
      });
    }
    setOwnPatientIds((prev) => (sameStringArray(prev, matched) ? prev : matched));
    setMyPatientId((prev) => {
      const next = matched.includes(prev) ? prev : matched[0] || '';
      return prev === next ? prev : next;
    });
  }, [session?.patientId, sessionNameAr, sessionNameEn, activeViewRole, safePatients]);

  const getDoctorSchedule = useCallback(
    (doc: (typeof safeDoctors)[number]) => {
      const docNameAr = pickArText(doc?.name, doc?.name_ar).toLowerCase();
      return (
        scheduleOverrides[doc.id] ||
        (docNameAr ? scheduleOverrides[`name:${docNameAr}`] : '') ||
        pickLocalized(
          doc?.schedule,
          language,
          doc?.schedule_ar,
          doc?.schedule_en,
          isAr ? 'يومياً (9 ص - 5 م)' : 'Daily (9 AM - 5 PM)'
        )
      );
    },
    [scheduleOverrides, language, isAr]
  );

  const getDoctorAvailableSlots = useCallback(
    (doc: (typeof safeDoctors)[number]): string[] => {
      if (Array.isArray(doctorSlotsMap[doc.id])) {
        return doctorSlotsMap[doc.id];
      }
      return parseDoctorSlots(getDoctorSchedule(doc), isAr);
    },
    [doctorSlotsMap, getDoctorSchedule, isAr]
  );

  const updateDoctorAvailableSlots = useCallback(
    (doctorId: string, nextSlots: string[]) => {
      const cleaned = Array.from(new Set(nextSlots.map((s) => s.trim()).filter(Boolean)));
      const nextMap = { ...doctorSlotsMap, [doctorId]: cleaned };
      setDoctorSlotsMap(nextMap);
      void syncCollection('doctor_available_slots', nextMap);
    },
    [doctorSlotsMap, syncCollection]
  );

  const consumeDoctorSlot = useCallback(
    (doctorId: string | undefined, slot: string | undefined) => {
      if (!doctorId || !slot) return;
      const targetDoc = safeDoctors.find((d) => d.id === doctorId);
      const currentSlots = targetDoc ? getDoctorAvailableSlots(targetDoc) : doctorSlotsMap[doctorId] || [];
      const nextSlots = currentSlots.filter((s) => s !== slot);
      const nextMap = { ...doctorSlotsMap, [doctorId]: nextSlots };
      setDoctorSlotsMap(nextMap);
      void syncCollection('doctor_available_slots', nextMap);
    },
    [safeDoctors, getDoctorAvailableSlots, doctorSlotsMap, syncCollection]
  );

  const releaseDoctorSlot = useCallback(
    (doctorId: string | undefined, slot: string | undefined) => {
      if (!doctorId || !slot || slot.includes('تنسيق موعد لاحق')) return;
      const targetDoc = safeDoctors.find((d) => d.id === doctorId);
      const currentSlots = targetDoc ? getDoctorAvailableSlots(targetDoc) : doctorSlotsMap[doctorId] || [];
      if (currentSlots.includes(slot)) return;
      const nextSlots = [...currentSlots, slot];
      const nextMap = { ...doctorSlotsMap, [doctorId]: nextSlots };
      setDoctorSlotsMap(nextMap);
      void syncCollection('doctor_available_slots', nextMap);
    },
    [safeDoctors, getDoctorAvailableSlots, doctorSlotsMap, syncCollection]
  );

  const handleJoinWaitlist = useCallback(
    (input: {
      fullName: string;
      phone: string;
      doctorId?: string;
      doctorName: string;
      specialtyId: string;
      note?: string;
    }) => {
      const cleanName = input.fullName.trim();
      if (!cleanName) return;
      const entry: WaitlistEntryItem = {
        id: `wl-${Date.now()}`,
        fullName: cleanName,
        phone: input.phone.trim() || '—',
        doctorId: input.doctorId,
        doctorName: input.doctorName,
        specialtyId: input.specialtyId,
        note: input.note?.trim() || undefined,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const next = [entry, ...waitlistEntries];
      setWaitlistEntries(next);
      void syncCollection('booking_waitlist', next);
      setLastBookingNote(
        isAr
          ? `تمت إضافة "${cleanName}" إلى قائمة الانتظار مع ${input.doctorName}؛ سنحدّد المواعيد الجديدة قريباً.`
          : `"${cleanName}" added to the waitlist for ${input.doctorName}; new slots will be announced soon.`
      );
    },
    [waitlistEntries, syncCollection, isAr]
  );

  const handleRemoveWaitlistEntry = useCallback(
    (entryId: string) => {
      const next = waitlistEntries.filter((w) => w.id !== entryId);
      setWaitlistEntries(next);
      void syncCollection('booking_waitlist', next);
    },
    [waitlistEntries, syncCollection]
  );

  const activeDoctors = safeDoctors.filter((d) => {
    const docNameAr = pickArText(d?.name, d?.name_ar).toLowerCase();
    if (deletedKeys[d.id]) return false;
    if (docNameAr && deletedKeys[`name:${docNameAr}`]) return false;
    return true;
  });

  const getPatientSessionsTimeline = (pt: Patient): PatientSessionRecord[] => {
    if (patientSessionsMap[pt.id]?.length) return patientSessionsMap[pt.id];
    return (pt.visits || []).map((v, idx) => {
      const matchedSpec = safeSpecialties.find(
        (s) => s.id === (v.specialtyId || pt.specialtyId)
      );
      return {
        id: v.id || `legacy-${pt.id}-${idx}`,
        sessionNumber: idx + 1,
        date: v.date || new Date().toISOString().slice(0, 10),
        doctorName: v.doctorName || activeDoctorName || 'طبيب المركز',
        specialtyName: matchedSpec
          ? pickLocalized(
              matchedSpec.name,
              language,
              matchedSpec.name_ar,
              matchedSpec.name_en,
              activeSpecialtyName
            )
          : activeSpecialtyName,
        diagnosis: v.diagnosis || '—',
        healthStatus: STAGE_LABELS[pt.journeyStage]?.[language] || pt.journeyStage,
        medications: isAr ? 'لم يُذكر دواء مستقل في الجلسة' : 'No separate medication listed',
        notes: v.notes || '—',
        visualMarker: v.visualMarker,
      };
    });
  };

  const handleSubmitBookingRequest = (
    e: React.FormEvent,
    selectedDoc?: (typeof safeDoctors)[number]
  ) => {
    e.preventDefault();
    if (!fullName.trim() || !symptoms.trim()) return;
    const docLabel = selectedDoc
      ? pickLocalized(
          selectedDoc.name,
          language,
          selectedDoc.name_ar,
          selectedDoc.name_en,
          activeSpecialtyName
        )
      : activeSpecialtyName;
    const reqItem: PendingShamCashRequest = {
      requestId: `req-${Date.now()}`,
      fullName: fullName.trim(),
      age: Number(age) || 25,
      phone: phone.trim() || '0900-000000',
      specialtyId: activeSpecialtyId,
      specialtyName: activeSpecialtyName,
      doctorId: selectedDoc?.id,
      doctorName: docLabel,
      preferredSlot,
      symptoms: symptoms.trim(),
      depositAmount: DEPOSIT_AMOUNT_SYP,
      currency: 'SYP',
      accountId: SHAMCASH_ACCOUNT_ID,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const next = [reqItem, ...pendingRequests];
    setPendingRequests(next);
    void syncCollection('pending_shamcash_requests', next);
    setLastBookingNote(
      isAr
        ? `تم إرسال وحفظ طلب حجز "${reqItem.fullName}" في الموعد (${reqItem.preferredSlot}) مع ${reqItem.doctorName}. سيتم تثبيت وحذف الموعد فور تأكيد دفع العربون.`
        : `Booking request for "${reqItem.fullName}" (${reqItem.preferredSlot} with ${reqItem.doctorName}) saved. Slot will be locked and removed upon deposit confirmation.`
    );
    setFullName('');
    setPhone('');
    setSymptoms('');
  };

  const handleApproveBooking = (reqItem: PendingShamCashRequest) => {
    const nowMs = Date.now();
    const nowTime = new Date(nowMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const sessionName = pickLocalized(
      session?.fullName,
      language,
      session?.fullName?.ar,
      session?.fullName?.en,
      'مستخدم النظام'
    );
    const roleLabel = roleLabels[activeViewRole]?.[language] || activeViewRole;
    const approver = canConfirmShamCashDeposit ? `${sessionName} (${roleLabel})` : sessionName;

    const created = registerWalkInPatient({
      fullName: reqItem.fullName,
      age: reqItem.age,
      phone: reqItem.phone,
      specialtyId: reqItem.specialtyId,
      symptoms: reqItem.symptoms,
      journeyStage: 'BOOKED',
      depositConfirmed: true,
      depositAmount: reqItem.depositAmount,
    });
    const nextConfirmed = {
      ...confirmedPaymentsMap,
      [created.id]: {
        patientId: created.id,
        depositAmount: reqItem.depositAmount,
        currency: 'SYP' as const,
        paymentMethod: 'ShamCash (شام كاش)',
        accountId: reqItem.accountId,
        confirmedBy: approver,
        preferredSlot: reqItem.preferredSlot,
        doctorName: reqItem.doctorName,
        confirmedAt: nowTime,
      },
    };
    setConfirmedPaymentsMap(nextConfirmed);
    void syncCollection('confirmed_payments', nextConfirmed);

    if (reqItem.doctorId && reqItem.preferredSlot) {
      consumeDoctorSlot(reqItem.doctorId, reqItem.preferredSlot);
    }

    if (canConfirmShamCashDeposit) {
      const fin = addFinancialRecord({
        patientName: `${reqItem.fullName} — ${
          isAr ? 'دفعة شام كاش مؤكدة' : 'Verified ShamCash Payment'
        } (${reqItem.preferredSlot})`,
        specialtyName: reqItem.specialtyName,
        type: 'CONSULTATION_INCOME',
        amount: reqItem.depositAmount,
        status: 'PAID',
        doctorId: reqItem.doctorId,
        doctorName: reqItem.doctorName,
      });
      if (fin?.id) {
        const nextSyp = { ...sypFinancialRecordIds, [fin.id]: true };
        setSypFinancialRecordIds(nextSyp);
        void syncCollection('syp_financial_ids', nextSyp);
      }
      const notif: ExpirableNotificationItem = {
        id: `notif-${nowMs}`,
        createdAtMs: nowMs,
        time: nowTime,
        titleAr: 'تم تأكيد دفعة شام كاش وتثبيت الحجز',
        titleEn: 'ShamCash Payment Confirmed & Booking Locked',
        bodyAr: `تم تأكيد دفعة (${reqItem.depositAmount} ل.س) للمريض "${reqItem.fullName}" وحذف الموعد (${reqItem.preferredSlot}).`,
        bodyEn: `Confirmed ${reqItem.depositAmount} SYP for "${reqItem.fullName}" and removed slot (${reqItem.preferredSlot}).`,
      };
      const nextNotifs = [notif, ...liveNotifications].slice(0, 10);
      setLiveNotifications(nextNotifs);
      void syncCollection('live_notifications', nextNotifs);
    } else {
      setOwnPatientIds((prev) => (prev.includes(created.id) ? prev : [created.id, ...prev]));
      setMyPatientId(created.id);
    }
    const nextPending = pendingRequests.filter((i) => i.requestId !== reqItem.requestId);
    setPendingRequests(nextPending);
    void syncCollection('pending_shamcash_requests', nextPending);
  };

  const handleReceptionReplyToPatient = (patientId: string, reply: ReceptionReplyInfo) => {
    const nextReplies = { ...receptionRepliesMap, [patientId]: reply };
    setReceptionRepliesMap(nextReplies);
    void syncCollection('reception_replies', nextReplies);
    if (reply.suggestedSlot && confirmedPaymentsMap[patientId]) {
      const nextConfirmed = {
        ...confirmedPaymentsMap,
        [patientId]: {
          ...confirmedPaymentsMap[patientId],
          preferredSlot: reply.suggestedSlot,
        },
      };
      setConfirmedPaymentsMap(nextConfirmed);
      void syncCollection('confirmed_payments', nextConfirmed);
    }
  };

  const allFinancialEntries: FinancialEntryItem[] = (
    safeFinancials as unknown as FinancialEntryItem[]
  ).map((item) =>
    item.id && financialEdits[item.id] ? { ...item, ...financialEdits[item.id] } : item
  );

  const isShamCashOrSypRecord = (rec: FinancialEntryItem) =>
    Boolean(
      (rec.id && sypFinancialRecordIds[rec.id]) ||
        (rec.patientName || '').includes('شام كاش') ||
        (rec.patientName || '').toLowerCase().includes('shamcash')
    );

  const getDoctorFinancialSummary = (docId?: string, docName?: string) => {
    const entries = allFinancialEntries.filter(
      (item) =>
        (docId && item.doctorId === docId) ||
        (docName && item.doctorName?.trim().toLowerCase() === docName.trim().toLowerCase())
    );
    const income = entries
      .filter((e) => e.type !== 'OPERATIONAL_EXPENSE')
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const costs = entries
      .filter((e) => e.type === 'OPERATIONAL_EXPENSE')
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    return { entries, income, costs, net: income - costs };
  };

  const unifiedPeopleList: PersonProfileCard[] = (() => {
    const map = new Map<string, PersonProfileCard>();

    activeDoctors.forEach((doc) => {
      const docNameAr = pickArText(doc?.name, doc?.name_ar);
      if (!docNameAr) return;
      const normKey = `name:${docNameAr.toLowerCase()}`;
      const extra = profileDetailsMap[normKey] || {};
      const matchedSpec = safeSpecialties.find((s) => s.id === (doc.specialtyId || doc.specialty_id));
      const roleLabel = roleLabels?.DOCTOR?.[language] || 'طبيب';
      map.set(normKey, {
        key: doc.id,
        name: pickLocalized(doc?.name, language, doc?.name_ar, doc?.name_en, docNameAr),
        roleLabel,
        position: pickLocalized(doc?.title, language, doc?.title_ar, doc?.title_en, roleLabel),
        specialty: matchedSpec
          ? pickLocalized(matchedSpec.name, language, matchedSpec.name_ar, matchedSpec.name_en)
          : undefined,
        phone: extra.phone,
        residence: extra.residence,
        credentials: extra.credentials,
        bioNotes: extra.bioNotes,
        schedule: getDoctorSchedule(doc),
        doctorId: doc.id,
        isDoctor: true,
      });
    });

    safeStaff
      .filter((st) => {
        const stNameAr = pickArText(st?.name, st?.name_ar).toLowerCase();
        if (!stNameAr) return false;
        if (deletedKeys[st.id]) return false;
        return !deletedKeys[`name:${stNameAr}`];
      })
      .forEach((st) => {
        const stNameAr = pickArText(st?.name, st?.name_ar);
        const normKey = `name:${stNameAr.toLowerCase()}`;
        const ex = map.get(normKey);
        const deptLabel = pickLocalized(st?.department, language, undefined, undefined, 'كادر');
        map.set(normKey, {
          key: ex?.key || st.id,
          name: pickLocalized(st?.name, language, st?.name_ar, st?.name_en, stNameAr),
          roleLabel: ex?.roleLabel || deptLabel,
          position: pickLocalized(st?.position, language, undefined, undefined, deptLabel),
          phone: st.phone && st.phone !== '—' ? st.phone : ex?.phone,
          doctorId: ex?.doctorId,
          staffId: st.id,
          isDoctor: ex?.isDoctor || false,
          schedule: ex?.schedule,
        });
      });

    safeAccounts
      .filter((acc) => {
        const accNameAr = pickArText(acc?.fullName, acc?.full_name_ar).toLowerCase();
        if (!accNameAr) return false;
        if (deletedKeys[acc.id]) return false;
        return !deletedKeys[`name:${accNameAr}`];
      })
      .forEach((acc) => {
        const accNameAr = pickArText(acc?.fullName, acc?.full_name_ar);
        const normKey = `name:${accNameAr.toLowerCase()}`;
        const ex = map.get(normKey);
        const roleLabel = roleLabels?.[acc.role]?.[language] || acc.role;
        map.set(normKey, {
          key: ex?.key || acc.id,
          name: pickLocalized(
            acc?.fullName,
            language,
            acc?.full_name_ar,
            acc?.full_name_en,
            accNameAr
          ),
          roleLabel: ex?.roleLabel || roleLabel,
          position: ex?.position || roleLabel,
          username: acc.username,
          doctorId: ex?.doctorId,
          staffId: ex?.staffId,
          accountId: acc.id,
          isDoctor: acc.role === 'DOCTOR' || ex?.isDoctor || false,
          schedule: scheduleOverrides[normKey] || ex?.schedule,
        });
      });

    return Array.from(map.values());
  })();

  return {
    fullName,
    setFullName,
    age,
    setAge,
    phone,
    setPhone,
    symptoms,
    setSymptoms,
    preferredDoctorId,
    setPreferredDoctorId,
    preferredSlot,
    setPreferredSlot,
    lastBookingNote,
    pendingRequests,
    setPendingRequests,
    confirmedPaymentsMap,
    receptionRepliesMap,
    doctorSlotsMap,
    waitlistEntries,
    sypFinancialRecordIds,
    setSypFinancialRecordIds,
    liveNotifications,
    setLiveNotifications,
    clockNowMs,
    doctorCustomEntries,
    setDoctorCustomEntries,
    financialEdits,
    setFinancialEdits,
    scheduleOverrides,
    setScheduleOverrides,
    deletedKeys,
    setDeletedKeys,
    ownPatientIds,
    myPatientId,
    syncCollection,
    getDoctorSchedule,
    getDoctorAvailableSlots,
    updateDoctorAvailableSlots,
    consumeDoctorSlot,
    releaseDoctorSlot,
    handleJoinWaitlist,
    handleRemoveWaitlistEntry,
    activeDoctors,
    getPatientSessionsTimeline,
    handleSubmitBookingRequest,
    handleApproveBooking,
    handleReceptionReplyToPatient,
    allFinancialEntries,
    isShamCashOrSypRecord,
    getDoctorFinancialSummary,
    unifiedPeopleList,
  };
}
