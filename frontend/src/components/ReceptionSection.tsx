import React, { useEffect, useMemo, useState } from 'react';
import {
  UserCheck,
  UserPlus,
  IdCard,
  Printer,
  X,
  Trash2,
  CheckCircle2,
  CalendarClock,
  MessageSquareReply,
  AlertTriangle,
  Plus,
  RotateCcw,
  Clock,
  Users,
  Search,
  FileText,
} from 'lucide-react';
import type { Patient } from '../types/medical';
import type { PendingBookingRequestItem } from './PatientBookingSection';

export interface ReceptionSpecialtyOption {
  id: string;
  name: { ar: string; en: string };
}

export interface ReceptionDoctorOption {
  id: string;
  name: { ar: string; en: string } | string;
  specialtyId: string;
  schedule?: { ar?: string; en?: string } | string;
  scheduleAr?: string;
  scheduleEn?: string;
  status?: string;
  slots?: string[];
}

export interface ReceptionConfirmedPayment {
  depositAmount: number;
  preferredSlot: string;
}

export interface ReceptionReplyInfo {
  message: string;
  suggestedSlot?: string;
  status?: 'CAN_COME_NOW' | 'RESCHEDULE' | 'DOCTOR_UNAVAILABLE' | 'CONFIRMED';
  updatedAt?: string;
}

export interface NewWalkInPatientInput {
  fullName: string;
  age: number;
  phone: string;
  specialtyId: string;
  doctorId?: string;
  appointmentSlot?: string;
  receptionReply?: ReceptionReplyInfo;
  symptoms: string;
  journeyStage: Patient['journeyStage'];
  depositConfirmed?: boolean;
  depositAmount?: number;
}

export interface IssuedPatientCard {
  cardNumber: string;
  issuedAt: string;
  patient: Patient;
  doctorName?: string;
  appointmentSlot?: string;
  receptionReply?: string;
}

export interface WaitlistEntryItem {
  id: string;
  fullName: string;
  phone: string;
  age?: number;
  symptoms?: string;
  preferredSlot?: string;
  doctorId?: string;
  doctorName: string;
  specialtyId: string;
  note?: string;
  createdAt: string;
}

export interface WaitlistDepositOffer {
  entryId: string;
  doctorId: string;
  specialtyId: string;
  suggestedSlots: string[];
  selectedSlot: string;
  depositAmountSyp: number;
  message: string;
  status: 'DRAFT' | 'SENT' | 'PAID_CONFIRMED';
  paymentRef?: string;
  updatedAt: string;
}

export interface ReceptionSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  cardClasses: string;
  subCardClasses: string;
  compactInputClasses: string;
  patients: Patient[];
  specialties: ReceptionSpecialtyOption[];
  doctors?: ReceptionDoctorOption[];
  confirmedPaymentsMap: Record<string, ReceptionConfirmedPayment>;
  stageLabels: Record<Patient['journeyStage'], { ar: string; en: string }>;
  currencyLabel: (curr: 'SYP' | 'USD') => string;
  onSelectPatientReport: (patientId: string) => void;
  onUpdatePatientStage: (patientId: string, nextStage: Patient['journeyStage']) => void;
  onRegisterWalkInPatient?: (input: NewWalkInPatientInput) => Patient;
  onDeletePatient?: (patientId: string) => void;
  onReplyToPatient?: (patientId: string, reply: ReceptionReplyInfo) => void;
  doctorAvailableSlotsMap?: Record<string, string[]>;
  onUpdateDoctorAvailableSlots?: (doctorId: string, nextSlots: string[]) => void;
  onConsumeBookedSlot?: (doctorId: string, slot: string) => void;
  waitlistEntries?: WaitlistEntryItem[];
  onRemoveWaitlistEntry?: (entryId: string) => void;
  waitlistOffersMap?: Record<string, WaitlistDepositOffer>;
  onSendWaitlistDepositOffer?: (offer: WaitlistDepositOffer) => void;
  onConfirmWaitlistDepositAndBook?: (
    entry: WaitlistEntryItem,
    offer: WaitlistDepositOffer
  ) => void;
  pendingBookingRequests?: PendingBookingRequestItem[];
  canConfirmDeposit?: boolean;
  onApproveBookingRequest?: (reqItem: PendingBookingRequestItem) => void;
  onRejectBookingRequest?: (requestId: string) => void;
}

type ReplyStatus = NonNullable<ReceptionReplyInfo['status']>;

const WAITLIST_OFFERS_KEY = 'mc_waitlist_deposit_offers_v1';

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
  color: '#ffffff',
};

const escapeCardHtml = (value: string) =>
  String(value || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');

const normalizeSearchText = (value: string) =>
  String(value || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();

const getDoctorLabel = (doc: ReceptionDoctorOption, lang: 'ar' | 'en') =>
  typeof doc.name === 'string'
    ? doc.name
    : doc.name[lang] || doc.name.ar || doc.name.en || doc.id;

const getDoctorRawSchedule = (doc: ReceptionDoctorOption, lang: 'ar' | 'en') => {
  if (lang === 'ar' && doc.scheduleAr) return doc.scheduleAr;
  if (lang === 'en' && doc.scheduleEn) return doc.scheduleEn;
  if (typeof doc.schedule === 'string') return doc.schedule;
  if (doc.schedule && typeof doc.schedule === 'object') {
    return doc.schedule[lang] || doc.schedule.ar || doc.schedule.en || '';
  }
  return doc.scheduleAr || doc.scheduleEn || '';
};

const isDoctorDisabled = (status?: string) => {
  if (!status) return false;
  const s = status.toUpperCase();
  return ['OFF', 'UNAVAILABLE', 'BREAK', 'INACTIVE', 'معطل', 'إجازة', 'غير متاح'].some((k) =>
    s.includes(k)
  );
};

const extractDoctorDefaultSlots = (doc: ReceptionDoctorOption, lang: 'ar' | 'en'): string[] => {
  if (Array.isArray(doc.slots) && doc.slots.length > 0) return doc.slots.filter(Boolean);
  const raw = getDoctorRawSchedule(doc, lang).trim();
  if (!raw) return [];
  const parts = raw
    .split(/[،,|;\n]+/)
    .map((i) => i.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [raw];
};

const buildQuickReply = (type: ReplyStatus, slotText: string, isAr: boolean) => {
  if (type === 'CAN_COME_NOW') {
    return isAr
      ? `يمكنك المجيء الآن ضمن فترة دوام الطبيب (${slotText || 'المتاحة حالياً'}).`
      : `You can come in now during the doctor's schedule (${slotText || 'current slot'}).`;
  }
  if (type === 'DOCTOR_UNAVAILABLE') {
    return isAr
      ? 'نعتذر، الدكتور معطل حالياً. يمكنك الحضور في وقت آخر بعد التنسيق مع الاستقبال.'
      : 'Sorry, the doctor is currently unavailable. Please visit at another time.';
  }
  if (type === 'RESCHEDULE') {
    return isAr
      ? `تم اقتراح موعد بديل ضمن دوام الطبيب: ${slotText || 'يرجى التواصل لتأكيد الوقت'}.`
      : `An alternative slot within the doctor's schedule is suggested: ${slotText || 'please confirm'}.`;
  }
  return isAr
    ? `تم تثبيت موعدك ضمن جدول دوام الطبيب: ${slotText || 'حسب الجدول'}.`
    : `Your appointment is confirmed within the doctor's schedule: ${slotText || 'as scheduled'}.`;
};

const FormField: React.FC<{ label: React.ReactNode; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div>
    <label className="mb-1 flex items-center gap-1 text-xs font-black">{label}</label>
    {children}
  </div>
);

export const ReceptionSection: React.FC<ReceptionSectionProps> = ({
  language,
  isDark,
  cardClasses,
  subCardClasses,
  compactInputClasses,
  patients,
  specialties,
  doctors = [],
  confirmedPaymentsMap,
  stageLabels,
  currencyLabel,
  onSelectPatientReport,
  onUpdatePatientStage,
  onRegisterWalkInPatient,
  onDeletePatient,
  onReplyToPatient,
  doctorAvailableSlotsMap,
  onUpdateDoctorAvailableSlots,
  onConsumeBookedSlot,
  waitlistEntries = [],
  onRemoveWaitlistEntry,
  waitlistOffersMap,
  onSendWaitlistDepositOffer,
  onConfirmWaitlistDepositAndBook,
  pendingBookingRequests = [],
  canConfirmDeposit = true,
  onApproveBookingRequest,
  onRejectBookingRequest,
}) => {
  const isAr = language === 'ar';
  const defaultSpecialtyId = specialties[0]?.id ?? '';

  const darkModeActive =
    typeof isDark === 'boolean'
      ? isDark
      : cardClasses.includes('bg-[#121212]') ||
        cardClasses.includes('bg-slate-900') ||
        cardClasses.includes('dark') ||
        subCardClasses.includes('bg-[#171717]') ||
        subCardClasses.includes('bg-slate-800');

  const bannerStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(90deg, #121212 0%, #240b12 55%, #3b0814 100%)',
        color: '#ffffff',
      }
    : {
        background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 52%, #a8324c 100%)',
        color: '#ffffff',
      };

  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [showSlotsManager, setShowSlotsManager] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | Patient['journeyStage']>('ALL');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [specialtyId, setSpecialtyId] = useState(defaultSpecialtyId);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [appointmentSlot, setAppointmentSlot] = useState('');
  const [receptionReplyText, setReceptionReplyText] = useState('');
  const [receptionReplyType, setReceptionReplyType] = useState<ReplyStatus>('CAN_COME_NOW');
  const [symptoms, setSymptoms] = useState('');
  const [journeyStage, setJourneyStage] = useState<Patient['journeyStage']>('CHECKED_IN');
  const [depositConfirmed, setDepositConfirmed] = useState(true);
  const [depositAmount, setDepositAmount] = useState('100');
  const [formError, setFormError] = useState<string | null>(null);
  const [issuedCard, setIssuedCard] = useState<IssuedPatientCard | null>(null);

  const [localSlotsMap, setLocalSlotsMap] = useState<Record<string, string[]>>({});
  const [cancelledSlotsMap, setCancelledSlotsMap] = useState<Record<string, string[]>>({});
  const [slotDateInput, setSlotDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotTimeInput, setSlotTimeInput] = useState('');
  const [editingSlotIndex, setEditingSlotIndex] = useState<number | null>(null);
  const [editingSlotValue, setEditingSlotValue] = useState('');

  const [localReplies, setLocalReplies] = useState<Record<string, ReceptionReplyInfo>>({});
  const [activeReplyPatientId, setActiveReplyPatientId] = useState<string | null>(null);
  const [replyDraftText, setReplyDraftText] = useState('');
  const [replyDraftSlot, setReplyDraftSlot] = useState('');
  const [replyDraftType, setReplyDraftType] = useState<ReplyStatus>('CAN_COME_NOW');

  const [localOffers, setLocalOffers] = useState<Record<string, WaitlistDepositOffer>>(() => {
    try {
      const saved = sessionStorage.getItem(WAITLIST_OFFERS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const effectiveOffers = waitlistOffersMap || localOffers;

  const [editingWaitlistId, setEditingWaitlistId] = useState<string | null>(null);
  const [offerDoctorId, setOfferDoctorId] = useState<string>(doctors[0]?.id || '');
  const [offerSlot, setOfferSlot] = useState<string>('');
  const [offerDepositAmount, setOfferDepositAmount] = useState<string>('100');
  const [offerMessage, setOfferMessage] = useState<string>('');
  const [paymentRefInput, setPaymentRefInput] = useState<string>('');
  const [waitlistFeedback, setWaitlistFeedback] = useState<string | null>(null);

  const saveOfferState = (offer: WaitlistDepositOffer) => {
    setLocalOffers((prev) => {
      const next = { ...prev, [offer.entryId]: offer };
      try {
        sessionStorage.setItem(WAITLIST_OFFERS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    onSendWaitlistDepositOffer?.(offer);
  };

  const getDoctorSlotsForOffer = (docId: string): string[] => {
    const doc = doctors.find((d) => d.id === docId);
    if (!doc) return [];
    const customSlots = doctorAvailableSlotsMap?.[docId] || localSlotsMap[docId];
    if (Array.isArray(customSlots) && customSlots.length > 0) return customSlots;
    const defaultSlots = extractDoctorDefaultSlots(doc, language);
    if (defaultSlots.length > 0) return defaultSlots;
    return ['10:00 ص', '11:30 ص', '01:00 م', '03:00 م'];
  };

  const openEditWaitlistOffer = (entry: WaitlistEntryItem) => {
    const existing = effectiveOffers[entry.id];
    const defaultDocId =
      existing?.doctorId ||
      entry.doctorId ||
      doctors.find((d) => d.specialtyId === entry.specialtyId)?.id ||
      doctors[0]?.id ||
      '';
    const slots = getDoctorSlotsForOffer(defaultDocId);
    const defaultSlot = existing?.selectedSlot || slots[0] || entry.preferredSlot || 'اليوم';
    const defaultMsg =
      existing?.message ||
      (isAr
        ? `مرحباً ${entry.fullName}، بعد دفع العربون يتم تثبيت الحجز حسب مواعيد الدكتور المقربة إلى اختيارك (${defaultSlot}).`
        : `Hello ${entry.fullName}, after paying the deposit your booking will be confirmed using the doctor's slot closest to your choice (${defaultSlot}).`);

    setEditingWaitlistId(entry.id);
    setOfferDoctorId(defaultDocId);
    setOfferSlot(defaultSlot);
    setOfferDepositAmount(String(existing?.depositAmountSyp || 100));
    setOfferMessage(defaultMsg);
    setPaymentRefInput(existing?.paymentRef || '');
    setWaitlistFeedback(null);
  };

  const filteredPatients = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return patients.filter((pt) => {
      if (stageFilter !== 'ALL' && pt.journeyStage !== stageFilter) return false;
      if (!q) return true;
      const nameMatch = normalizeSearchText(pt.fullName || '').includes(q);
      const phoneMatch = normalizeSearchText(String(pt.phone || '')).includes(q);
      const idMatch = normalizeSearchText(String(pt.id || '')).includes(q);
      return nameMatch || phoneMatch || idMatch;
    });
  }, [patients, searchQuery, stageFilter]);

  useEffect(() => {
    if (filteredPatients.length === 0) {
      setSelectedPatientId(null);
      return;
    }
    if (!selectedPatientId || !filteredPatients.some((p) => p.id === selectedPatientId)) {
      setSelectedPatientId(filteredPatients[0].id);
    }
  }, [filteredPatients, selectedPatientId]);

  const selectedPatient = useMemo(() => {
    if (filteredPatients.length === 0) return null;
    return filteredPatients.find((p) => p.id === selectedPatientId) || filteredPatients[0];
  }, [filteredPatients, selectedPatientId]);

  const filteredDoctors = useMemo(() => {
    const targetSpec = specialtyId || defaultSpecialtyId;
    if (!targetSpec) return doctors;
    const matches = doctors.filter((d) => d.specialtyId === targetSpec);
    return matches.length > 0 ? matches : doctors;
  }, [doctors, specialtyId, defaultSpecialtyId]);

  const activeDoctor = useMemo(
    () => filteredDoctors.find((d) => d.id === selectedDoctorId) || filteredDoctors[0],
    [filteredDoctors, selectedDoctorId]
  );

  const getDoctorSlots = useMemo(() => {
    return (doc: ReceptionDoctorOption | undefined): string[] => {
      if (!doc) return [];
      if (doctorAvailableSlotsMap && Array.isArray(doctorAvailableSlotsMap[doc.id])) {
        return doctorAvailableSlotsMap[doc.id];
      }
      if (Array.isArray(localSlotsMap[doc.id])) {
        return localSlotsMap[doc.id];
      }
      return extractDoctorDefaultSlots(doc, language);
    };
  }, [doctorAvailableSlotsMap, localSlotsMap, language]);

  const setDoctorSlots = (docId: string, nextSlots: string[]) => {
    setLocalSlotsMap((prev) => ({ ...prev, [docId]: nextSlots }));
    onUpdateDoctorAvailableSlots?.(docId, nextSlots);
  };

  useEffect(() => {
    if (!activeDoctor) return;
    if (
      !(doctorAvailableSlotsMap && Array.isArray(doctorAvailableSlotsMap[activeDoctor.id])) &&
      !Array.isArray(localSlotsMap[activeDoctor.id])
    ) {
      const initial = extractDoctorDefaultSlots(activeDoctor, language);
      setLocalSlotsMap((prev) => ({ ...prev, [activeDoctor.id]: initial }));
      onUpdateDoctorAvailableSlots?.(activeDoctor.id, initial);
    }
  }, [activeDoctor, doctorAvailableSlotsMap, localSlotsMap, language, onUpdateDoctorAvailableSlots]);

  const availableSlots = useMemo(
    () => (activeDoctor ? getDoctorSlots(activeDoctor) : []),
    [activeDoctor, getDoctorSlots]
  );

  const cancelledSlots = useMemo(
    () => (activeDoctor ? cancelledSlotsMap[activeDoctor.id] || [] : []),
    [activeDoctor, cancelledSlotsMap]
  );

  const doctorDisabled = isDoctorDisabled(activeDoctor?.status);
  const noSlotsLeft = !doctorDisabled && availableSlots.length === 0;

  const effectiveSlot = useMemo(() => {
    if (availableSlots.length === 0) return '';
    return appointmentSlot && availableSlots.includes(appointmentSlot)
      ? appointmentSlot
      : availableSlots[0];
  }, [appointmentSlot, availableSlots]);

  const getPatientReply = (pt: Patient): ReceptionReplyInfo | undefined => {
    if (localReplies[pt.id]) return localReplies[pt.id];
    const anyPt = pt as unknown as {
      receptionReply?: ReceptionReplyInfo | string;
      reception_reply?: string;
    };
    if (typeof anyPt.receptionReply === 'object' && anyPt.receptionReply?.message) {
      return anyPt.receptionReply;
    }
    if (typeof anyPt.receptionReply === 'string' && anyPt.receptionReply.trim()) {
      return { message: anyPt.receptionReply };
    }
    if (typeof anyPt.reception_reply === 'string' && anyPt.reception_reply.trim()) {
      return { message: anyPt.reception_reply };
    }
    return undefined;
  };

  const getPatientSlot = (pt: Patient): string | undefined => {
    if (confirmedPaymentsMap[pt.id]?.preferredSlot) {
      return confirmedPaymentsMap[pt.id].preferredSlot;
    }
    const anyPt = pt as unknown as { appointmentSlot?: string; appointment_slot?: string };
    return anyPt.appointmentSlot || anyPt.appointment_slot;
  };

  const nowClock = () =>
    new Date().toLocaleTimeString(isAr ? 'ar-SY' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleAddReceptionSlot = () => {
    if (!activeDoctor) return;
    if (doctorDisabled) {
      setFormError(
        isAr
          ? 'لا يمكن إضافة مواعيد لطبيب معطل أو غير متاح حالياً.'
          : 'Cannot add slots while doctor is unavailable.'
      );
      return;
    }
    const cleanTime = slotTimeInput.trim();
    if (!cleanTime) return;
    const formattedSlot = slotDateInput ? `${slotDateInput} — ${cleanTime}` : cleanTime;
    if (availableSlots.includes(formattedSlot)) return;

    const nextSlots = [...availableSlots, formattedSlot];
    setDoctorSlots(activeDoctor.id, nextSlots);
    setAppointmentSlot(formattedSlot);
    setSlotTimeInput('');
    setFormError(null);
  };

  const handleSaveEditedSlot = (idx: number) => {
    if (!activeDoctor) return;
    const trimmed = editingSlotValue.trim();
    if (!trimmed) return;
    const nextSlots = availableSlots.map((s, i) => (i === idx ? trimmed : s));
    setDoctorSlots(activeDoctor.id, nextSlots);
    if (appointmentSlot === availableSlots[idx]) {
      setAppointmentSlot(trimmed);
    }
    setEditingSlotIndex(null);
    setEditingSlotValue('');
  };

  const handleReopenCancelledSlot = (slotToReopen: string) => {
    if (!activeDoctor) return;
    if (!availableSlots.includes(slotToReopen)) {
      setDoctorSlots(activeDoctor.id, [...availableSlots, slotToReopen]);
    }
    setCancelledSlotsMap((prev) => ({
      ...prev,
      [activeDoctor.id]: (prev[activeDoctor.id] || []).filter((s) => s !== slotToReopen),
    }));
  };

  const handleSubmitNewPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !onRegisterWalkInPatient) return;

    if (!depositConfirmed) {
      setFormError(
        isAr
          ? 'يجب تأكيد دفع العربون أولاً حتى يُحفظ المريض في قاعدة البيانات ويُحذف الموعد.'
          : 'Deposit payment must be confirmed to save the patient and consume the slot.'
      );
      return;
    }

    if (!doctorDisabled && !effectiveSlot) {
      setFormError(
        isAr
          ? 'تم حجز كافة المواعيد اليوم، يرجى الحجز في وقت آخر حسب المواعيد المعلنة — سنحدد المواعيد الجديدة قريباً.'
          : 'All appointments today are booked. Please book later according to announced schedules — new slots will be set soon.'
      );
      return;
    }

    setFormError(null);
    const chosenSlot = effectiveSlot || (isAr ? 'تنسيق موعد لاحق' : 'Later coordination');

    const replyObj: ReceptionReplyInfo = {
      message:
        receptionReplyText.trim() ||
        (doctorDisabled
          ? isAr
            ? 'الدكتور معطل حالياً؛ تم تسجيل الحجز بانتظار موعد بديل أو حضور في وقت آخر.'
            : 'Doctor is currently unavailable; booked pending an alternative time.'
          : isAr
          ? `تم تأكيد العربون وتثبيت الموعد (${chosenSlot}).`
          : `Deposit confirmed and appointment locked (${chosenSlot}).`),
      suggestedSlot: chosenSlot,
      status: doctorDisabled ? 'DOCTOR_UNAVAILABLE' : receptionReplyType,
      updatedAt: nowClock(),
    };

    const createdPatient = onRegisterWalkInPatient({
      fullName: fullName.trim(),
      age: Number(age) || 0,
      phone: phone.trim(),
      specialtyId: specialtyId || defaultSpecialtyId,
      doctorId: activeDoctor?.id,
      appointmentSlot: chosenSlot,
      receptionReply: replyObj,
      symptoms: symptoms.trim(),
      journeyStage,
      depositConfirmed: true,
      depositAmount: Number(depositAmount) || 100,
    });

    if (activeDoctor && effectiveSlot) {
      const remaining = availableSlots.filter((s) => s !== effectiveSlot);
      setDoctorSlots(activeDoctor.id, remaining);
      onConsumeBookedSlot?.(activeDoctor.id, effectiveSlot);
      setAppointmentSlot(remaining[0] || '');
    }

    setLocalReplies((prev) => ({ ...prev, [createdPatient.id]: replyObj }));
    onReplyToPatient?.(createdPatient.id, replyObj);
    setSelectedPatientId(createdPatient.id);
    setIssuedCard({
      cardNumber: `NBD-${Date.now().toString().slice(-6)}`,
      issuedAt: new Date().toLocaleString(isAr ? 'ar-SY' : 'en-US'),
      patient: createdPatient,
      doctorName: activeDoctor ? getDoctorLabel(activeDoctor, language) : undefined,
      appointmentSlot: chosenSlot,
      receptionReply: replyObj.message,
    });

    setFullName('');
    setAge('');
    setPhone('');
    setSymptoms('');
    setReceptionReplyText('');
    setDepositAmount('100');
    setDepositConfirmed(true);
    setJourneyStage('CHECKED_IN');
    setShowRegisterForm(false);
  };

  const handleSavePatientReply = (patientId: string) => {
    const cleanMsg = replyDraftText.trim();
    if (!cleanMsg) return;
    const payload: ReceptionReplyInfo = {
      message: cleanMsg,
      suggestedSlot: replyDraftSlot.trim() || undefined,
      status: replyDraftType,
      updatedAt: nowClock(),
    };
    setLocalReplies((prev) => ({ ...prev, [patientId]: payload }));
    onReplyToPatient?.(patientId, payload);
    setActiveReplyPatientId(null);
  };

  const handleDeletePatientClick = (pt: Patient) => {
    if (!onDeletePatient) return;
    const msg = isAr
      ? `هل أنت متأكد من حذف ملف المريض "${pt.fullName}" نهائياً؟`
      : `Permanently delete patient "${pt.fullName}"?`;
    if (!window.confirm(msg)) return;

    const ptSlot = getPatientSlot(pt);
    const anyPt = pt as unknown as { doctorId?: string; assignedDoctorId?: string };
    const targetDocId = anyPt.doctorId || anyPt.assignedDoctorId || activeDoctor?.id;

    if (targetDocId && ptSlot && !ptSlot.includes('تنسيق موعد لاحق')) {
      setCancelledSlotsMap((prev) => {
        const current = prev[targetDocId] || [];
        if (current.includes(ptSlot)) return prev;
        return { ...prev, [targetDocId]: [...current, ptSlot] };
      });
    }

    onDeletePatient(pt.id);
    if (issuedCard?.patient.id === pt.id) setIssuedCard(null);
    if (selectedPatientId === pt.id) setSelectedPatientId(null);
  };

  const handlePrintPatientCard = (card: IssuedPatientCard) => {
    const specText =
      specialties.find((s) => s.id === card.patient.specialtyId)?.name[language] ??
      card.patient.specialtyId ??
      '-';
    const stageText =
      stageLabels[card.patient.journeyStage]?.[language] ?? card.patient.journeyStage;
    const win = window.open('', '_blank', 'width=620,height=460');
    if (!win) return;
    win.document.write(`
      <html dir="${isAr ? 'rtl' : 'ltr'}" lang="${language}"><head><meta charset="utf-8" />
      <title>${isAr ? 'بطاقة مراجع' : 'Patient Card'} - ${escapeCardHtml(card.cardNumber)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:24px;background:#fdf2f4}.card{max-width:520px;margin:0 auto;background:#fff;border:2px solid #7f1d32;border-radius:16px;padding:20px}.header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e3a7b5;padding-bottom:12px;margin-bottom:14px}.badge{background:#7f1d32;color:#fff;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:bold}.row{margin:8px 0;font-size:14px}.label{font-weight:bold;color:#4a0e1c}</style></head><body>
      <div class="card">
        <div class="header"><div><h3 style="margin:0;color:#4a0e1c;">${isAr ? 'بطاقة تسجيل مراجع' : 'Patient Registration Card'}</h3><small style="color:#64748b;">${escapeCardHtml(card.issuedAt)}</small></div><span class="badge">${escapeCardHtml(card.cardNumber)}</span></div>
        <div class="row"><span class="label">${isAr ? 'الاسم الكامل:' : 'Full Name:'}</span> ${escapeCardHtml(card.patient.fullName)}</div>
        <div class="row"><span class="label">${isAr ? 'العمر:' : 'Age:'}</span> ${escapeCardHtml(String(card.patient.age))} ${isAr ? 'سنة' : 'yrs'}</div>
        <div class="row"><span class="label">${isAr ? 'رقم الهاتف:' : 'Phone:'}</span> ${escapeCardHtml(card.patient.phone || '-')}</div>
        <div class="row"><span class="label">${isAr ? 'القسم / الاختصاص:' : 'Specialty:'}</span> ${escapeCardHtml(specText)}</div>
        ${card.doctorName ? `<div class="row"><span class="label">${isAr ? 'الطبيب:' : 'Doctor:'}</span> ${escapeCardHtml(card.doctorName)}</div>` : ''}
        ${card.appointmentSlot ? `<div class="row"><span class="label">${isAr ? 'موعد الدوام المحدد:' : 'Scheduled Slot:'}</span> ${escapeCardHtml(card.appointmentSlot)}</div>` : ''}
        <div class="row"><span class="label">${isAr ? 'المرحلة الحالية:' : 'Stage:'}</span> ${escapeCardHtml(stageText)}</div>
        <div class="row"><span class="label">${isAr ? 'الأعراض / سبب الزيارة:' : 'Symptoms:'}</span> ${escapeCardHtml(card.patient.symptoms || '-')}</div>
        ${card.receptionReply ? `<div class="row"><span class="label">${isAr ? 'رد الاستقبال:' : 'Reception Reply:'}</span> ${escapeCardHtml(card.receptionReply)}</div>` : ''}
      </div><script>window.onload=function(){window.print();};</script></body></html>
    `);
    win.document.close();
  };

  const renderReplyQuickButtons = (
    slotVal: string,
    onPick: (type: ReplyStatus, text: string) => void
  ) => (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => onPick('CAN_COME_NOW', buildQuickReply('CAN_COME_NOW', slotVal, isAr))}
        className={`rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
          darkModeActive
            ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2] hover:bg-[#a8324c]/30'
            : 'border-[#d89aa8] bg-[#fdf2f4] text-[#3b0814] hover:bg-[#f9dce2]'
        }`}
      >
        {isAr ? 'يمكنه المجيء الآن' : 'Can Come Now'}
      </button>
      <button
        type="button"
        onClick={() =>
          onPick('DOCTOR_UNAVAILABLE', buildQuickReply('DOCTOR_UNAVAILABLE', slotVal, isAr))
        }
        className={`rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
          darkModeActive
            ? 'border-rose-500/45 bg-rose-950/65 text-rose-200 hover:bg-rose-900/75'
            : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100'
        }`}
      >
        {isAr ? 'الدكتور معطل / وقت آخر' : 'Doctor Off / Another Time'}
      </button>
    </div>
  );

  return (
    <section className={`overflow-hidden ${cardClasses}`}>
      <div
        style={bannerStyle}
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-6 ${
          darkModeActive ? 'border-[#262626]' : 'border-[#d89aa8]/70'
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              darkModeActive
                ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                : 'border-white/35 bg-white/15 text-white'
            }`}
          >
            <UserCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">
              {isAr ? 'الاستقبال ومتابعة مراحل المرضى' : 'Reception & Patient Stages'}
            </h2>
            <p
              className={`mt-0.5 text-[11px] font-semibold ${
                darkModeActive ? 'text-[#f9dce2]' : 'text-[#fdf2f4]'
              }`}
            >
              {isAr
                ? `إجمالي المراجعين المسجلين: ${patients.length} — تحديد المواعيد وتأكيد الدفع وإدارة الانتظار وحذف الموعد عند تأكيد العربون`
                : `Registered patients: ${patients.length} — Slot management, payment confirmation, waitlist & deposit-confirmed slot removal`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSlotsManager((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-black transition ${
              darkModeActive
                ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                : 'border-[#d89aa8] bg-white text-[#4a0e1c] hover:bg-[#fdf2f4]'
            }`}
          >
            <CalendarClock className="h-4 w-4" />
            <span>
              {isAr
                ? `إدارة المواعيد (${availableSlots.length})`
                : `Manage Slots (${availableSlots.length})`}
            </span>
          </button>

          {onRegisterWalkInPatient && (
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setShowRegisterForm((p) => !p);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition hover:brightness-105 active:scale-[0.99] ${
                darkModeActive
                  ? 'border border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                  : 'bg-white text-[#4a0e1c] shadow-2xs hover:bg-[#fdf2f4]'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {isAr ? 'تسجيل مريض جديد وإصدار بطاقة' : 'Register Walk-in & Issue Card'}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {canConfirmDeposit && pendingBookingRequests.length > 0 && (
          <div className={`mb-5 space-y-2.5 p-4 text-xs ${subCardClasses}`}>
            <div className="flex items-center justify-between gap-2">
              <h3
                className={`text-xs font-black tracking-wide ${
                  darkModeActive ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
                }`}
              >
                {isAr
                  ? `طلبات الحجز المعلقة (${pendingBookingRequests.length})`
                  : `Pending Booking Requests (${pendingBookingRequests.length})`}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {pendingBookingRequests.map((reqItem) => (
                <div
                  key={reqItem.requestId}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                    darkModeActive
                      ? 'border-[#262626] bg-[#121212] text-white'
                      : 'border-[#e3a7b5] bg-white text-[#3b0814]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black">{reqItem.fullName}</div>
                        <div className="mt-0.5 font-semibold">
                          {reqItem.specialtyName} • {reqItem.doctorName}
                        </div>
                        <div
                          className={`mt-1 font-black ${
                            darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                          }`}
                        >
                          {reqItem.preferredSlot} • {reqItem.depositAmount} {currencyLabel('SYP')}
                        </div>
                      </div>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[10px] font-black ${
                          darkModeActive
                            ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                            : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222]'
                        }`}
                      >
                        {reqItem.createdAt}
                      </span>
                    </div>

                    <p className="mt-2 font-semibold">{reqItem.symptoms}</p>
                    <div className="mt-1 text-[11px] font-bold">
                      {isAr ? 'الهاتف:' : 'Phone:'} {reqItem.phone || '—'} •{' '}
                      {isAr ? 'حساب شام كاش:' : 'ShamCash:'} {reqItem.accountId}
                    </div>
                  </div>

                  <div
                    className={`mt-3 flex flex-wrap items-center gap-2 border-t pt-2.5 ${
                      darkModeActive ? 'border-[#262626]' : 'border-[#e3a7b5]'
                    }`}
                  >
                    {onApproveBookingRequest && (
                      <button
                        type="button"
                        onClick={() => onApproveBookingRequest(reqItem)}
                        style={primaryBtnStyle}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black hover:brightness-105 transition"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isAr ? 'تأكيد الدفع وتثبيت الحجز' : 'Confirm & Lock'}</span>
                      </button>
                    )}

                    {onRejectBookingRequest && (
                      <button
                        type="button"
                        onClick={() => onRejectBookingRequest(reqItem.requestId)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-black transition ${
                          darkModeActive
                            ? 'border-rose-500/45 bg-rose-950/65 text-rose-200 hover:bg-rose-900/75'
                            : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                        }`}
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{isAr ? 'رفض' : 'Reject'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showSlotsManager && (
          <div className={`mb-5 space-y-4 p-4 sm:p-5 text-xs ${subCardClasses}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock
                  className={`h-4 w-4 ${darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'}`}
                />
                <h3 className="text-sm font-black">
                  {isAr
                    ? 'تحديد التواريخ والمواعيد المتاحة للطبيب المختص'
                    : 'Set Available Dates & Slots For Selected Doctor'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSlotsManager(false)}
                className="rounded-lg p-1 hover:opacity-80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-black">
                  {isAr ? 'الطبيب المختص' : 'Doctor'}
                </label>
                <select
                  value={activeDoctor?.id || ''}
                  onChange={(e) => {
                    setSelectedDoctorId(e.target.value);
                    setAppointmentSlot('');
                    setEditingSlotIndex(null);
                  }}
                  className={compactInputClasses}
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {getDoctorLabel(d, language)}
                      {isDoctorDisabled(d.status)
                        ? isAr
                          ? ' (غير متاح)'
                          : ' (Unavailable)'
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-black">
                  {isAr ? 'التاريخ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={slotDateInput}
                  onChange={(e) => setSlotDateInput(e.target.value)}
                  className={compactInputClasses}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-black">
                  {isAr ? 'الوقت / الفترة المتاحة' : 'Time / Slot'}
                </label>
                <input
                  type="text"
                  value={slotTimeInput}
                  onChange={(e) => setSlotTimeInput(e.target.value)}
                  placeholder={isAr ? 'مثال: 10:30 ص' : 'e.g. 10:30 AM'}
                  className={compactInputClasses}
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  disabled={!activeDoctor || doctorDisabled}
                  onClick={handleAddReceptionSlot}
                  style={primaryBtnStyle}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-xl px-3.5 py-2 text-xs font-black disabled:opacity-50 hover:brightness-105 transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isAr ? 'إضافة موعد متاح' : 'Add Slot'}</span>
                </button>
              </div>
            </div>

            {doctorDisabled && (
              <div
                className={`rounded-xl border p-3 text-xs font-black ${
                  darkModeActive
                    ? 'border-rose-500/45 bg-rose-950/65 text-rose-200'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                {isAr
                  ? 'الطبيب المختار غير متاح حالياً؛ يُرجى تفعيل توفره أو إسناد المواعيد لطبيب متاح.'
                  : 'Selected doctor is currently unavailable.'}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-black">
                {isAr ? 'المواعيد المتاحة حالياً:' : 'Currently Available Slots:'}
              </div>
              {availableSlots.length === 0 ? (
                <div
                  className={`rounded-xl border p-3 text-xs font-black ${
                    darkModeActive
                      ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2]'
                      : 'border-[#d89aa8] bg-[#fdf2f4] text-[#3b0814]'
                  }`}
                >
                  {isAr
                    ? 'تم حجز كافة المواعيد اليوم، يرجى الحجز في وقت آخر حسب المواعيد المعلنة — سنحدد المواعيد الجديدة قريباً.'
                    : 'All appointments today are booked. New slots will be set soon.'}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableSlots.map((slot, idx) => (
                    <div
                      key={`${slot}-${idx}`}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black ${
                        darkModeActive
                          ? 'border-[#262626] bg-[#121212] text-white'
                          : 'border-[#d89aa8] bg-white text-[#3b0814]'
                      }`}
                    >
                      {editingSlotIndex === idx ? (
                        <>
                          <input
                            type="text"
                            value={editingSlotValue}
                            onChange={(e) => setEditingSlotValue(e.target.value)}
                            className="rounded border border-[#7f1d32] bg-transparent px-2 py-0.5 text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditedSlot(idx)}
                            style={primaryBtnStyle}
                            className="rounded px-2 py-0.5 text-[11px] font-black"
                          >
                            {isAr ? 'حفظ' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSlotIndex(null)}
                            className="rounded px-1.5 py-0.5 text-[11px] font-black"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </>
                      ) : (
                        <>
                          <span>{slot}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSlotIndex(idx);
                              setEditingSlotValue(slot);
                            }}
                            className="rounded px-1.5 py-0.5 text-[11px] font-bold underline"
                          >
                            {isAr ? 'تعديل' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!activeDoctor) return;
                              setDoctorSlots(
                                activeDoctor.id,
                                availableSlots.filter((_, i) => i !== idx)
                              );
                            }}
                            className="rounded px-1 py-0.5 text-[11px] font-black text-rose-600 dark:text-rose-400"
                            title={isAr ? 'إزالة الموعد' : 'Remove slot'}
                          >
                            ×
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cancelledSlots.length > 0 && (
              <div className="space-y-2 border-t border-[#e3a7b5] pt-3 dark:border-[#262626]">
                <div className="text-xs font-black">
                  {isAr ? 'مواعيد ملغاة / محذوفة يمكن إعادة فتحها:' : 'Cancelled / Freed Slots:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {cancelledSlots.map((cSlot) => (
                    <button
                      key={cSlot}
                      type="button"
                      onClick={() => handleReopenCancelledSlot(cSlot)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                        darkModeActive
                          ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                          : 'border-[#d89aa8] bg-white text-[#4a0e1c] hover:bg-[#fdf2f4]'
                      }`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{isAr ? `إعادة فتح: ${cSlot}` : `Reopen: ${cSlot}`}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {waitlistEntries.length > 0 && (
          <div className={`mb-5 space-y-2.5 p-4 text-xs ${subCardClasses}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users
                  className={`h-4 w-4 ${darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'}`}
                />
                <h3 className="text-xs font-black">
                  {isAr
                    ? `قائمة الانتظار (Waitlist) (${waitlistEntries.length})`
                    : `Waitlist (${waitlistEntries.length})`}
                </h3>
              </div>
              {waitlistFeedback && (
                <span
                  className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-black ${
                    darkModeActive
                      ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {waitlistFeedback}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {waitlistEntries.map((entry) => {
                const offer = effectiveOffers[entry.id];
                const isEditing = editingWaitlistId === entry.id;
                const slotsForSelectedDoc = getDoctorSlotsForOffer(offerDoctorId);

                return (
                  <div
                    key={entry.id}
                    className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 ${
                      darkModeActive
                        ? 'border-[#262626] bg-[#121212] text-white'
                        : 'border-[#e3a7b5] bg-white text-[#3b0814]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-black">{entry.fullName}</div>
                        <div className="mt-0.5 text-[11px] font-semibold">
                          {entry.phone || '-'} • {entry.doctorName}
                          {entry.preferredSlot ? ` • ${entry.preferredSlot}` : ''}
                        </div>
                        {entry.note && <div className="mt-1 text-[11px] font-bold">{entry.note}</div>}

                        {offer && (
                          <div className="mt-2 space-y-1 rounded-lg border border-[#d89aa8]/45 bg-[#7f1d32]/10 p-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5 font-black">
                              <span className="rounded bg-[#7f1d32] px-2 py-0.5 text-[10px] text-white">
                                {offer.status === 'PAID_CONFIRMED'
                                  ? isAr
                                    ? 'تم دفع العربون وتثبيت الحجز'
                                    : 'Deposit Paid & Confirmed'
                                  : offer.status === 'SENT'
                                  ? isAr
                                    ? `تم إرسال طلب العربون (${offer.selectedSlot})`
                                    : `Deposit Offer Sent (${offer.selectedSlot})`
                                  : isAr
                                  ? 'مسودة عربون'
                                  : 'Draft'}
                              </span>
                              {offer.depositAmountSyp > 0 && (
                                <span>
                                  {offer.depositAmountSyp} {currencyLabel('SYP')}
                                </span>
                              )}
                            </div>
                            {offer.message && (
                              <div className="font-semibold wrap-break-word">{offer.message}</div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            isEditing ? setEditingWaitlistId(null) : openEditWaitlistOffer(entry)
                          }
                          className="rounded-lg border border-[#a8324c] px-2.5 py-1 text-[11px] font-black hover:bg-[#a8324c]/15 transition"
                        >
                          {isEditing
                            ? isAr
                              ? 'إغلاق'
                              : 'Close'
                            : isAr
                            ? 'تعديل وإرسال عربون'
                            : 'Edit & Send Deposit'}
                        </button>
                        {onRemoveWaitlistEntry && (
                          <button
                            type="button"
                            onClick={() => onRemoveWaitlistEntry(entry.id)}
                            className="rounded-lg border border-[#d89aa8] px-2.5 py-1 text-[11px] font-black dark:border-[#262626]"
                          >
                            {isAr ? 'إزالة' : 'Remove'}
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="space-y-2.5 rounded-xl border border-[#a8324c]/45 bg-[#fdf2f4]/60 p-3 dark:bg-[#171717]">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-[11px] font-black">
                              {isAr ? 'الدكتور' : 'Doctor'}
                            </label>
                            <select
                              value={offerDoctorId}
                              onChange={(e) => {
                                const nextDocId = e.target.value;
                                setOfferDoctorId(nextDocId);
                                const nextSlots = getDoctorSlotsForOffer(nextDocId);
                                setOfferSlot(nextSlots[0] || '');
                              }}
                              className={compactInputClasses}
                            >
                              {doctors.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {getDoctorLabel(d, language)}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-black">
                              {isAr ? 'الموعد المقرب من اختياره' : 'Closest Slot'}
                            </label>
                            <select
                              value={offerSlot}
                              onChange={(e) => setOfferSlot(e.target.value)}
                              className={compactInputClasses}
                            >
                              {slotsForSelectedDoc.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-black">
                              {isAr ? 'مبلغ العربون' : 'Deposit Amount'}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={offerDepositAmount}
                              onChange={(e) => setOfferDepositAmount(e.target.value)}
                              className={compactInputClasses}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-black">
                            {isAr ? 'رسالة العربون للمريض' : 'Deposit Message'}
                          </label>
                          <textarea
                            rows={2}
                            value={offerMessage}
                            onChange={(e) => setOfferMessage(e.target.value)}
                            className={compactInputClasses}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const docObj = doctors.find((d) => d.id === offerDoctorId);
                              const chosenSlot = offerSlot || entry.preferredSlot || 'اليوم';
                              const payload: WaitlistDepositOffer = {
                                entryId: entry.id,
                                doctorId: offerDoctorId,
                                specialtyId: docObj?.specialtyId || entry.specialtyId || 'dentistry',
                                suggestedSlots: slotsForSelectedDoc,
                                selectedSlot: chosenSlot,
                                depositAmountSyp: Number(offerDepositAmount) || 0,
                                message: offerMessage.trim(),
                                status: 'SENT',
                                updatedAt: new Date().toISOString(),
                              };
                              saveOfferState(payload);
                              setWaitlistFeedback(
                                isAr
                                  ? `تم إرسال رسالة العربون إلى ${entry.fullName}.`
                                  : `Deposit offer sent to ${entry.fullName}.`
                              );
                            }}
                            style={primaryBtnStyle}
                            className="rounded-lg px-3 py-1.5 text-[11px] font-black hover:brightness-105 transition"
                          >
                            {isAr ? 'إرسال الرسالة للمريض' : 'Send Offer'}
                          </button>

                          <input
                            type="text"
                            value={paymentRefInput}
                            onChange={(e) => setPaymentRefInput(e.target.value)}
                            placeholder={
                              isAr ? 'رقم إشعار الدفع (اختياري)' : 'Payment ref (optional)'
                            }
                            className={`${compactInputClasses} max-w-200px`}
                          />

                          <button
                            type="button"
                            onClick={() => {
                              const docObj = doctors.find((d) => d.id === offerDoctorId);
                              const chosenSlot = offerSlot || entry.preferredSlot || 'اليوم';
                              const confirmedOffer: WaitlistDepositOffer = {
                                entryId: entry.id,
                                doctorId: offerDoctorId,
                                specialtyId: docObj?.specialtyId || entry.specialtyId || 'dentistry',
                                suggestedSlots: slotsForSelectedDoc,
                                selectedSlot: chosenSlot,
                                depositAmountSyp: Number(offerDepositAmount) || 0,
                                message:
                                  offerMessage.trim() ||
                                  (isAr
                                    ? `تم دفع العربون وتثبيت الحجز على الموعد (${chosenSlot}).`
                                    : `Deposit paid and booking confirmed for (${chosenSlot}).`),
                                status: 'PAID_CONFIRMED',
                                paymentRef: paymentRefInput.trim() || undefined,
                                updatedAt: new Date().toISOString(),
                              };
                              saveOfferState(confirmedOffer);

                              if (onConfirmWaitlistDepositAndBook) {
                                onConfirmWaitlistDepositAndBook(entry, confirmedOffer);
                              } else if (onRegisterWalkInPatient) {
                                const created = onRegisterWalkInPatient({
                                  fullName: entry.fullName,
                                  age: Number(entry.age) || 25,
                                  phone: entry.phone,
                                  specialtyId:
                                    docObj?.specialtyId || entry.specialtyId || defaultSpecialtyId,
                                  doctorId: offerDoctorId,
                                  appointmentSlot: chosenSlot,
                                  receptionReply: {
                                    message: confirmedOffer.message,
                                    suggestedSlot: chosenSlot,
                                    status: 'CONFIRMED',
                                    updatedAt: nowClock(),
                                  },
                                  symptoms:
                                    entry.symptoms ||
                                    entry.note ||
                                    (isAr
                                      ? 'تثبيت من قائمة الانتظار بعد دفع العربون'
                                      : 'Confirmed from waitlist after deposit'),
                                  journeyStage: 'BOOKED',
                                  depositConfirmed: true,
                                  depositAmount: confirmedOffer.depositAmountSyp || 100,
                                });
                                if (offerDoctorId && chosenSlot) {
                                  const currentSlots = getDoctorSlotsForOffer(offerDoctorId);
                                  setDoctorSlots(
                                    offerDoctorId,
                                    currentSlots.filter((s) => s !== chosenSlot)
                                  );
                                  onConsumeBookedSlot?.(offerDoctorId, chosenSlot);
                                }
                                onReplyToPatient?.(created.id, {
                                  message: confirmedOffer.message,
                                  suggestedSlot: chosenSlot,
                                  status: 'CONFIRMED',
                                  updatedAt: nowClock(),
                                });
                                onRemoveWaitlistEntry?.(entry.id);
                              }

                              setEditingWaitlistId(null);
                              setWaitlistFeedback(
                                isAr
                                  ? `تم تأكيد العربون وتثبيت حجز ${entry.fullName} على الموعد (${chosenSlot}).`
                                  : `Deposit confirmed and booking locked for ${entry.fullName} (${chosenSlot}).`
                              );
                            }}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-black text-white hover:brightness-110 transition"
                          >
                            {isAr ? 'تأكيد دفع العربون وتثبيت الحجز' : 'Confirm Deposit & Book'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {showRegisterForm && onRegisterWalkInPatient && (
          <form
            onSubmit={handleSubmitNewPatient}
            className={`mb-5 p-4 sm:p-5 text-xs ${subCardClasses}`}
          >
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h3
                className={`text-sm font-black ${
                  darkModeActive ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
                }`}
              >
                {isAr
                  ? 'بيانات مراجع جديد (يُحذف الموعد تلقائياً عند تأكيد العربون)'
                  : 'New Patient Details (Slot Removed Upon Deposit Confirmation)'}
              </h3>
              <button
                type="button"
                onClick={() => setShowRegisterForm(false)}
                className="rounded-lg p-1 hover:opacity-80 transition"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div
                className={`mb-3 rounded-xl border px-3.5 py-2 text-xs font-black ${
                  darkModeActive
                    ? 'border-rose-500/45 bg-rose-950/65 text-rose-200'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                {formError}
              </div>
            )}

            {noSlotsLeft && (
              <div
                className={`mb-3 rounded-xl border px-3.5 py-2.5 text-xs font-black ${
                  darkModeActive
                    ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2]'
                    : 'border-[#d89aa8] bg-[#fdf2f4] text-[#3b0814]'
                }`}
              >
                {isAr
                  ? 'تم حجز كافة المواعيد اليوم، يرجى الحجز في وقت آخر حسب المواعيد المعلنة — سنحدد المواعيد الجديدة قريباً.'
                  : 'All appointments today are booked. Please book later according to announced schedules — new slots will be set soon.'}
              </div>
            )}

            {doctorDisabled && (
              <div
                className={`mb-3 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-black ${
                  darkModeActive
                    ? 'border-rose-500/45 bg-rose-950/65 text-rose-200'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                <AlertTriangle
                  className={`h-4 w-4 shrink-0 ${
                    darkModeActive ? 'text-rose-300' : 'text-rose-700'
                  }`}
                />
                <span>
                  {isAr
                    ? 'تنبيه: هذا الطبيب معطل/غير متاح حالياً؛ يمكنك إبلاغ المريض بالحضور في وقت آخر أو اقتراح موعد بديل.'
                    : 'Notice: This doctor is currently unavailable; advise visiting at another time or suggest an alternative slot.'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label={isAr ? 'الاسم الكامل *' : 'Full Name *'}>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isAr ? 'أدخل الاسم الثلاثي/الكامل' : 'Enter full name'}
                  className={compactInputClasses}
                />
              </FormField>
              <FormField label={isAr ? 'العمر' : 'Age'}>
                <input
                  type="number"
                  min={0}
                  max={130}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder={isAr ? 'مثال: 32' : 'e.g. 32'}
                  className={compactInputClasses}
                />
              </FormField>
              <FormField label={isAr ? 'رقم الهاتف' : 'Phone'}>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xxxxxxxx"
                  className={compactInputClasses}
                />
              </FormField>
              <FormField label={isAr ? 'الاختصاص الطبي' : 'Specialty'}>
                <select
                  value={specialtyId || defaultSpecialtyId}
                  onChange={(e) => {
                    setSpecialtyId(e.target.value);
                    setSelectedDoctorId('');
                    setAppointmentSlot('');
                  }}
                  className={compactInputClasses}
                >
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name[language]}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={isAr ? 'الطبيب المختص' : 'Assigned Doctor'}>
                <select
                  value={activeDoctor?.id || ''}
                  onChange={(e) => {
                    setSelectedDoctorId(e.target.value);
                    setAppointmentSlot('');
                  }}
                  className={compactInputClasses}
                >
                  {filteredDoctors.length === 0 ? (
                    <option value="">
                      {isAr ? 'الطبيب المناوب حسب القسم' : 'On-duty doctor'}
                    </option>
                  ) : (
                    filteredDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {getDoctorLabel(doc, language)}
                        {isDoctorDisabled(doc.status)
                          ? isAr
                            ? ' (معطل / غير متاح)'
                            : ' (Unavailable)'
                          : ''}
                      </option>
                    ))
                  )}
                </select>
              </FormField>
              <FormField
                label={
                  <>
                    <CalendarClock
                      className={`h-3.5 w-3.5 ${
                        darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                      }`}
                    />
                    <span>{isAr ? 'الموعد المتاح المحدد' : 'Available Schedule Slot'}</span>
                  </>
                }
              >
                {availableSlots.length > 0 ? (
                  <select
                    value={effectiveSlot}
                    onChange={(e) => setAppointmentSlot(e.target.value)}
                    className={compactInputClasses}
                  >
                    {availableSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    readOnly
                    value={
                      isAr
                        ? 'تم حجز كافة المواعيد اليوم — سنحدد المواعيد الجديدة قريباً'
                        : 'All slots booked today — new slots coming soon'
                    }
                    className={compactInputClasses}
                  />
                )}
              </FormField>
              <FormField label={isAr ? 'المرحلة الابتدائية' : 'Initial Stage'}>
                <select
                  value={journeyStage}
                  onChange={(e) => setJourneyStage(e.target.value as Patient['journeyStage'])}
                  className={compactInputClasses}
                >
                  {Object.entries(stageLabels).map(([key, lbl]) => (
                    <option key={key} value={key}>
                      {lbl[language]}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={isAr ? 'مبلغ العربون المدفوع' : 'Deposit Amount'}>
                <input
                  type="number"
                  min={1}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className={compactInputClasses}
                />
              </FormField>
              <FormField label={isAr ? 'الأعراض / سبب المراجعة' : 'Symptoms / Visit Reason'}>
                <input
                  type="text"
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder={isAr ? 'وصف مختصر للحالة' : 'Brief summary'}
                  className={compactInputClasses}
                />
              </FormField>
            </div>

            <div
              className={`mt-3.5 rounded-xl border p-3.5 ${
                darkModeActive
                  ? 'border-[#262626] bg-[#121212]'
                  : 'border-[#e3a7b5] bg-white'
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 font-black ${
                    darkModeActive ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
                  }`}
                >
                  <MessageSquareReply
                    className={`h-3.5 w-3.5 ${
                      darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  />
                  {isAr
                    ? 'رد / توجيه موظف الاستقبال للمريض'
                    : 'Receptionist Reply / Guidance to Patient'}
                </span>
                {renderReplyQuickButtons(effectiveSlot, (t, txt) => {
                  setReceptionReplyType(t);
                  setReceptionReplyText(txt);
                })}
              </div>
              <input
                type="text"
                value={receptionReplyText}
                onChange={(e) => setReceptionReplyText(e.target.value)}
                placeholder={
                  isAr
                    ? 'مثال: يمكنك المجيء الآن أو الدكتور معطل اليوم ويمكنك الحضور بغير وقت...'
                    : 'e.g. You can come now or doctor is off today, visit another time...'
                }
                className={compactInputClasses}
              />
            </div>

            <div
              className={`mt-3.5 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                darkModeActive
                  ? 'border-[#d89aa8]/40 bg-[#121212]'
                  : 'border-[#d89aa8] bg-[#fdf2f4]'
              }`}
            >
              <input
                id="deposit-confirmed-checkbox"
                type="checkbox"
                checked={depositConfirmed}
                onChange={(e) => setDepositConfirmed(e.target.checked)}
                className="h-4 w-4 rounded accent-[#7f1d32]"
              />
              <label
                htmlFor="deposit-confirmed-checkbox"
                className="flex cursor-pointer items-center gap-1.5 font-black"
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                  }`}
                />
                <span>
                  {isAr
                    ? 'تم دفع العربون وتأكيده من قِبل المراجع (شرط لحفظ المريض وحذف الموعد تلقائياً)'
                    : 'Deposit paid & confirmed (required to save patient and remove booked slot)'}
                </span>
              </label>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRegisterForm(false)}
                className={`rounded-lg border px-4 py-1.5 font-black transition ${
                  darkModeActive
                    ? 'border-[#262626] bg-[#121212] text-white hover:bg-[#171717]'
                    : 'border-[#d89aa8] bg-white text-[#4a0e1c] hover:bg-[#fdf2f4]'
                }`}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={noSlotsLeft && !doctorDisabled}
                style={primaryBtnStyle}
                className="rounded-lg px-4 py-1.5 font-black text-white disabled:opacity-50 hover:brightness-105 transition"
              >
                {isAr ? 'حفظ وإرفاق بطاقة المريض' : 'Save & Attach Card'}
              </button>
            </div>
          </form>
        )}

        {issuedCard && (
          <div
            className={`mb-5 border-2 p-4 sm:p-5 text-xs ${subCardClasses} ${
              darkModeActive ? 'border-[#d89aa8]/55' : 'border-[#7f1d32]'
            }`}
          >
            <div
              className={`mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
                darkModeActive ? 'border-[#262626]' : 'border-[#e3a7b5]'
              }`}
            >
              <div className="flex items-center gap-2">
                <IdCard
                  className={`h-4 w-4 ${
                    darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                  }`}
                />
                <span className="text-sm font-black">
                  {isAr ? 'بطاقة المريض الصادرة' : 'Issued Patient Card'}
                </span>
                <span
                  className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-black ${
                    darkModeActive
                      ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                      : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222]'
                  }`}
                >
                  {issuedCard.cardNumber}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintPatientCard(issuedCard)}
                  style={primaryBtnStyle}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-black hover:brightness-105 transition"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isAr ? 'طباعة البطاقة' : 'Print Card'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPatientReport(issuedCard.patient.id)}
                  className={`rounded-lg border px-3 py-1.5 font-black transition ${
                    darkModeActive
                      ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                      : 'border-[#d89aa8] bg-[#fdf2f4] text-[#4a0e1c] hover:bg-[#f9dce2]'
                  }`}
                >
                  {isAr ? 'فتح ملف الرحلة' : 'Open Journey'}
                </button>
                <button
                  type="button"
                  onClick={() => setIssuedCard(null)}
                  className="rounded-lg p-1 hover:opacity-80 transition"
                  aria-label="Dismiss card"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <span className="font-bold">{isAr ? 'الاسم: ' : 'Name: '}</span>
                <span className="font-black">{issuedCard.patient.fullName}</span>
              </div>
              <div>
                <span className="font-bold">{isAr ? 'العمر: ' : 'Age: '}</span>
                <span className="font-black">{issuedCard.patient.age}</span>
              </div>
              <div>
                <span className="font-bold">{isAr ? 'المرحلة: ' : 'Stage: '}</span>
                <span className="font-black">
                  {stageLabels[issuedCard.patient.journeyStage]?.[language] ??
                    issuedCard.patient.journeyStage}
                </span>
              </div>
              <div>
                <span className="font-bold">{isAr ? 'الموعد: ' : 'Slot: '}</span>
                <span className="font-black">
                  {issuedCard.appointmentSlot ||
                    confirmedPaymentsMap[issuedCard.patient.id]?.preferredSlot ||
                    '-'}
                </span>
              </div>
            </div>
          </div>
        )}

        <div
          className={`mb-4 flex flex-col gap-2.5 p-3 text-xs sm:flex-row sm:items-center sm:justify-between ${subCardClasses}`}
        >
          <div className="relative flex-1">
            <Search
              className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 ${
                isAr ? 'right-3' : 'left-3'
              } ${darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'}`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث باسم المريض، رقم الهاتف، أو رقم الملف...'
                  : 'Search by patient name, phone, or ID...'
              }
              className={`${compactInputClasses} ${isAr ? 'pr-9' : 'pl-9'}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | Patient['journeyStage'])}
              className={`${compactInputClasses} sm:w-44`}
            >
              <option value="ALL">{isAr ? 'كل المراحل' : 'All Stages'}</option>
              {Object.entries(stageLabels).map(([key, lbl]) => (
                <option key={key} value={key}>
                  {lbl[language]}
                </option>
              ))}
            </select>

            {(searchQuery || stageFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStageFilter('ALL');
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-black transition ${
                  darkModeActive
                    ? 'border-[#262626] bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                    : 'border-[#d89aa8] bg-white text-[#4a0e1c] hover:bg-[#fdf2f4]'
                }`}
              >
                {isAr ? 'مسح' : 'Clear'}
              </button>
            )}

            <span
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-black ${
                darkModeActive
                  ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                  : 'border-[#d89aa8] bg-white text-[#5c1222]'
              }`}
            >
              {isAr
                ? `النتائج: ${filteredPatients.length} / ${patients.length}`
                : `Showing: ${filteredPatients.length} / ${patients.length}`}
            </span>
          </div>
        </div>

        {filteredPatients.length === 0 ? (
          <div
            className={`rounded-xl border p-6 text-center text-xs font-black ${subCardClasses}`}
          >
            {isAr
              ? 'لا يوجد مراجع مطابق لبحثك الحالي.'
              : 'No patients match your current search or stage filter.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div
              className={`max-h-115 overflow-y-auto p-2.5 text-xs lg:col-span-5 ${subCardClasses}`}
            >
              <div className="mb-2 px-2 text-[11px] font-black opacity-80">
                {isAr
                  ? 'قائمة أسماء المرضى (اضغط لعرض البطاقة):'
                  : 'Patient Names (Click to view):'}
              </div>
              <div className="divide-y divide-[#e3a7b5]/50 dark:divide-[#262626]">
                {filteredPatients.map((pt) => {
                  const isSelected = selectedPatient?.id === pt.id;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => {
                        setSelectedPatientId(pt.id);
                        setActiveReplyPatientId(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start transition ${
                        isSelected
                          ? darkModeActive
                            ? 'rounded-lg bg-[#a8324c]/25 text-white ring-1 ring-[#d89aa8]/60'
                            : 'rounded-lg bg-[#7f1d32] text-white'
                          : darkModeActive
                          ? 'hover:bg-[#1f1f1f]'
                          : 'hover:bg-white/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black">{pt.fullName}</div>
                        <div
                          className={`truncate text-[10px] ${
                            isSelected ? 'opacity-90' : 'opacity-70'
                          }`}
                        >
                          {pt.phone || '-'} {pt.age ? `• ${pt.age}` : ''}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-black ${
                          isSelected
                            ? 'border-white/40 bg-white/15 text-white'
                            : darkModeActive
                            ? 'border-[#d89aa8]/35 bg-[#121212] text-[#f9dce2]'
                            : 'border-[#d89aa8] bg-white text-[#5c1222]'
                        }`}
                      >
                        {stageLabels[pt.journeyStage]?.[language] ?? pt.journeyStage}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              {selectedPatient &&
                (() => {
                  const pt = selectedPatient;
                  const ptSlot = getPatientSlot(pt);
                  const ptReply = getPatientReply(pt);
                  const isReplyingThis = activeReplyPatientId === pt.id;
                  const confirmedPayment = confirmedPaymentsMap[pt.id];

                  return (
                    <div className={`flex flex-col justify-between p-4 text-xs ${subCardClasses}`}>
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectPatientReport(pt.id)}
                              className="text-sm font-black underline hover:opacity-80"
                            >
                              {pt.fullName}
                            </button>
                            <div className="mt-0.5 font-semibold">
                              {isAr ? 'العمر:' : 'Age:'} {pt.age} • {pt.phone || '-'}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-black ${
                                darkModeActive
                                  ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                                  : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222]'
                              }`}
                            >
                              {stageLabels[pt.journeyStage]?.[language] ?? pt.journeyStage}
                            </span>

                            {onDeletePatient && (
                              <button
                                type="button"
                                onClick={() => handleDeletePatientClick(pt)}
                                title={isAr ? 'حذف المريض' : 'Delete Patient'}
                                aria-label={isAr ? 'حذف المريض' : 'Delete Patient'}
                                className={`rounded-lg border p-1 transition ${
                                  darkModeActive
                                    ? 'border-rose-500/45 bg-rose-950/65 text-rose-200 hover:bg-rose-900/75'
                                    : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                                }`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {ptSlot && (
                          <div
                            style={
                              darkModeActive
                                ? {
                                    backgroundColor: '#121212',
                                    color: '#f9dce2',
                                    borderColor: 'rgba(216, 154, 168, 0.45)',
                                  }
                                : {
                                    background:
                                      'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
                                    color: '#ffffff',
                                    borderColor: '#d89aa8',
                                  }
                            }
                            className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-black"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            <span>
                              {isAr ? 'الموعد:' : 'Slot:'} {ptSlot}
                            </span>
                          </div>
                        )}

                        {confirmedPayment && (
                          <div
                            className={`mt-2 text-[11px] font-black ${
                              darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                            }`}
                          >
                            {isAr ? 'العربون المؤكد:' : 'Confirmed Deposit:'}{' '}
                            {confirmedPayment.depositAmount} {currencyLabel('SYP')}
                          </div>
                        )}

                        <p className="mt-2 font-semibold">
                          {pt.symptoms || (isAr ? 'لا توجد أعراض مسجلة' : 'No symptoms recorded')}
                        </p>

                        {ptReply && !isReplyingThis && (
                          <div
                            className={`mt-2.5 rounded-xl border p-2.5 text-[11px] ${
                              darkModeActive
                                ? 'border-[#262626] bg-[#121212] text-white'
                                : 'border-[#e3a7b5] bg-white text-[#3b0814]'
                            }`}
                          >
                            <div
                              className={`flex items-center justify-between gap-2 font-black ${
                                darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1">
                                <MessageSquareReply className="h-3.5 w-3.5" />
                                <span>{isAr ? 'رد الاستقبال:' : 'Reception Reply:'}</span>
                              </span>
                              {ptReply.updatedAt && (
                                <span className="text-[10px] font-semibold">
                                  {ptReply.updatedAt}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 font-bold">{ptReply.message}</div>
                            {ptReply.suggestedSlot && (
                              <div className="mt-0.5 text-[10px] font-bold">
                                {isAr ? 'الوقت المقترح/المعتمد:' : 'Suggested/Confirmed Slot:'}{' '}
                                {ptReply.suggestedSlot}
                              </div>
                            )}
                          </div>
                        )}

                        {isReplyingThis ? (
                          <div
                            className={`mt-2.5 space-y-2 rounded-xl border p-2.5 ${
                              darkModeActive
                                ? 'border-[#262626] bg-[#121212]'
                                : 'border-[#e3a7b5] bg-white'
                            }`}
                          >
                            {renderReplyQuickButtons(replyDraftSlot || ptSlot || '', (t, txt) => {
                              setReplyDraftType(t);
                              setReplyDraftText(txt);
                            })}
                            <input
                              type="text"
                              value={replyDraftSlot}
                              onChange={(e) => setReplyDraftSlot(e.target.value)}
                              placeholder={
                                isAr
                                  ? 'الوقت المقترح / المعتمد (اختياري)'
                                  : 'Suggested/Confirmed slot'
                              }
                              className={compactInputClasses}
                            />
                            <input
                              type="text"
                              value={replyDraftText}
                              onChange={(e) => setReplyDraftText(e.target.value)}
                              placeholder={
                                isAr
                                  ? 'اكتب رد الاستقبال للمريض...'
                                  : 'Write reception reply to patient...'
                              }
                              className={compactInputClasses}
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveReplyPatientId(null)}
                                className="rounded-lg border border-[#d89aa8] px-2.5 py-1 text-[11px] font-black dark:border-[#262626]"
                              >
                                {isAr ? 'إلغاء' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSavePatientReply(pt.id)}
                                style={primaryBtnStyle}
                                className="rounded-lg px-3 py-1 text-[11px] font-black hover:brightness-105 transition"
                              >
                                {isAr ? 'إرسال الرد' : 'Send Reply'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectPatientReport(pt.id)}
                              style={primaryBtnStyle}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-black hover:brightness-105 transition"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>{isAr ? 'عرض الرحلة' : 'View Journey'}</span>
                            </button>

                            {onReplyToPatient && (
                              <button
                                type="button"
                                onClick={() => {
                                  const existing = getPatientReply(pt);
                                  setActiveReplyPatientId(pt.id);
                                  setReplyDraftType(existing?.status || 'CAN_COME_NOW');
                                  setReplyDraftSlot(existing?.suggestedSlot || ptSlot || '');
                                  setReplyDraftText(existing?.message || '');
                                }}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-black transition ${
                                  darkModeActive
                                    ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                                    : 'border-[#d89aa8] bg-[#fdf2f4] text-[#4a0e1c] hover:bg-[#f9dce2]'
                                }`}
                              >
                                <MessageSquareReply className="h-3.5 w-3.5" />
                                <span>
                                  {ptReply
                                    ? isAr
                                      ? 'تعديل الرد'
                                      : 'Edit Reply'
                                    : isAr
                                    ? 'رد / وقت'
                                    : 'Reply / Time'}
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div
                        className={`mt-3.5 border-t pt-3 ${
                          darkModeActive ? 'border-[#262626]' : 'border-[#e3a7b5]'
                        }`}
                      >
                        <label className="mb-1 block text-[11px] font-black">
                          {isAr ? 'تحديث مرحلة الرحلة' : 'Update Journey Stage'}
                        </label>
                        <select
                          value={pt.journeyStage}
                          onChange={(e) =>
                            onUpdatePatientStage(pt.id, e.target.value as Patient['journeyStage'])
                          }
                          className={compactInputClasses}
                        >
                          {Object.entries(stageLabels).map(([key, lbl]) => (
                            <option key={key} value={key}>
                              {lbl[language]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })()}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
