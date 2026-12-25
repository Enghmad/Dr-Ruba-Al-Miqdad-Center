import React, { useEffect, useMemo, useState } from 'react';
import {
  HeartPulse,
  CalendarClock,
  QrCode,
  Copy,
  Check,
  Route,
  MessageSquareReply,
  AlertTriangle,
  Info,
  Users,
} from 'lucide-react';
import type { Patient, UserRole } from '../types/medical';

export interface BookingDoctorOption {
  id: string;
  name: { ar?: string; en?: string };
  title?: { ar?: string; en?: string };
  specialtyId?: string;
  schedule?: { ar?: string; en?: string } | string;
  scheduleAr?: string;
  scheduleEn?: string;
  status?: string;
  slots?: string[];
}

export interface PatientReceptionReply {
  message: string;
  suggestedSlot?: string;
  status?: 'CAN_COME_NOW' | 'RESCHEDULE' | 'DOCTOR_UNAVAILABLE' | 'CONFIRMED';
  updatedAt?: string;
}

export interface WaitlistDepositOfferInfo {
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

export interface PendingBookingRequestItem {
  requestId: string;
  fullName: string;
  age: number;
  phone: string;
  specialtyId: string;
  specialtyName: string;
  doctorId?: string;
  doctorName: string;
  preferredSlot: string;
  symptoms: string;
  depositAmount: number;
  currency: 'SYP';
  accountId: string;
  createdAt: string;
}

export interface BookingWaitlistInput {
  fullName: string;
  phone: string;
  doctorId?: string;
  doctorName: string;
  specialtyId: string;
  note?: string;
}

export interface PatientBookingSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  activeViewRole: UserRole;
  cardClasses: string;
  subCardClasses: string;
  inputClasses: string;
  depositAmountSyp: number;
  shamCashAccountId: string;
  shamCashQrImage: string;
  qrImgFailed: boolean;
  onQrImgError: () => void;
  copiedAccount: boolean;
  onCopyAccountId: () => void;
  currencyLabel: (curr: 'SYP' | 'USD') => string;
  lastBookingNote: string | null;
  waitlistDepositOffer?: WaitlistDepositOfferInfo | null;
  onSubmitWaitlistPaymentRef?: (offer: WaitlistDepositOfferInfo, paymentRef: string) => void;
  fullName: string;
  onChangeFullName: (val: string) => void;
  age: string;
  onChangeAge: (val: string) => void;
  phone: string;
  onChangePhone: (val: string) => void;
  preferredSlot: string;
  onChangePreferredSlot: (val: string) => void;
  specialtyDoctors: BookingDoctorOption[];
  selectedBookingDoctorId: string;
  onChangePreferredDoctorId: (id: string) => void;
  availableSlots?: string[];
  onJoinWaitlist?: (input: BookingWaitlistInput) => void;
  waitlistCount?: number;
  symptoms: string;
  onChangeSymptoms: (val: string) => void;
  onSubmitBookingRequest: (e: React.FormEvent) => void;
  currentPatientRecord: Patient | null;
  currentPatientReply?: PatientReceptionReply | null;
  currentPatientSlot?: string | null;
  stageLabels: Record<Patient['journeyStage'], { ar: string; en: string }>;
  onOpenPatientReport: (patientId: string) => void;
  pendingRequests?: PendingBookingRequestItem[];
  canConfirmShamCashDeposit?: boolean;
  onApprovePendingRequest?: (reqItem: PendingBookingRequestItem) => void;
  onRejectPendingRequest?: (requestId: string) => void;
}

const isDoctorUnavailableStatus = (status?: string) => {
  if (!status) return false;
  const s = status.toUpperCase();
  return (
    s.includes('OFF') ||
    s.includes('UNAVAILABLE') ||
    s.includes('BREAK') ||
    s.includes('INACTIVE') ||
    s.includes('معطل') ||
    s.includes('إجازة') ||
    s.includes('غير متاح')
  );
};

const getDoctorLabel = (
  doc: BookingDoctorOption | undefined,
  lang: 'ar' | 'en'
): string => {
  if (!doc) return '';
  const name = doc.name?.[lang] || doc.name?.ar || doc.name?.en || doc.id;
  const title = doc.title?.[lang] || doc.title?.ar || doc.title?.en || '';
  return title ? `${name} — ${title}` : name;
};

const getDoctorScheduleText = (doc: BookingDoctorOption, lang: 'ar' | 'en') => {
  if (lang === 'ar' && doc.scheduleAr) return doc.scheduleAr;
  if (lang === 'en' && doc.scheduleEn) return doc.scheduleEn;
  if (typeof doc.schedule === 'string') return doc.schedule;
  if (doc.schedule && typeof doc.schedule === 'object') {
    return doc.schedule[lang] || doc.schedule.ar || doc.schedule.en || '';
  }
  return doc.scheduleAr || doc.scheduleEn || '';
};

const getDoctorScheduleSlots = (
  doc: BookingDoctorOption | undefined,
  lang: 'ar' | 'en',
  externalSlots?: string[]
): string[] => {
  if (Array.isArray(externalSlots)) {
    return externalSlots.filter(Boolean);
  }
  if (!doc) {
    return [];
  }
  if (Array.isArray(doc.slots)) {
    return doc.slots.filter(Boolean);
  }
  const raw = getDoctorScheduleText(doc, lang).trim();
  if (!raw) {
    return [];
  }

  const parts = raw
    .split(/[،,|;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [raw];
};

export const PatientBookingSection: React.FC<PatientBookingSectionProps> = ({
  language,
  isDark,
  activeViewRole,
  cardClasses,
  subCardClasses,
  inputClasses,
  depositAmountSyp,
  shamCashAccountId,
  shamCashQrImage,
  qrImgFailed,
  onQrImgError,
  copiedAccount,
  onCopyAccountId,
  currencyLabel,
  lastBookingNote,
  waitlistDepositOffer,
  onSubmitWaitlistPaymentRef,
  fullName,
  onChangeFullName,
  age,
  onChangeAge,
  phone,
  onChangePhone,
  preferredSlot,
  onChangePreferredSlot,
  specialtyDoctors,
  selectedBookingDoctorId,
  onChangePreferredDoctorId,
  availableSlots,
  onJoinWaitlist,
  waitlistCount = 0,
  symptoms,
  onChangeSymptoms,
  onSubmitBookingRequest,
  currentPatientRecord,
  currentPatientReply,
  currentPatientSlot,
  stageLabels,
  onOpenPatientReport,
}) => {
  const isAr = language === 'ar';
  const trimmedFullName = fullName.trim();

  const [waitlistName, setWaitlistName] = useState('');
  const [waitlistPhone, setWaitlistPhone] = useState('');
  const [waitlistNote, setWaitlistNote] = useState('');
  const [paymentRefInput, setPaymentRefInput] = useState('');
  const [paymentRefSentNotice, setPaymentRefSentNotice] = useState(false);

  useEffect(() => {
    if (waitlistDepositOffer?.paymentRef) {
      setPaymentRefInput(waitlistDepositOffer.paymentRef);
    } else {
      setPaymentRefInput('');
    }
    setPaymentRefSentNotice(false);
  }, [waitlistDepositOffer?.paymentRef, waitlistDepositOffer?.entryId]);

  const darkModeActive =
    typeof isDark === 'boolean'
      ? isDark
      : cardClasses.includes('bg-[#121212]') ||
        cardClasses.includes('bg-slate-900') ||
        cardClasses.includes('dark') ||
        subCardClasses.includes('bg-[#171717]') ||
        subCardClasses.includes('bg-slate-800');

  const selectedDoctor = useMemo(() => {
    if (specialtyDoctors.length === 0) return undefined;
    return (
      specialtyDoctors.find((d) => d.id === selectedBookingDoctorId) || specialtyDoctors[0]
    );
  }, [specialtyDoctors, selectedBookingDoctorId]);

  const scheduleSlots = useMemo(
    () => getDoctorScheduleSlots(selectedDoctor, language, availableSlots),
    [selectedDoctor, language, availableSlots]
  );

  const doctorIsOff = isDoctorUnavailableStatus(selectedDoctor?.status);
  const noSlotsAvailable = !doctorIsOff && scheduleSlots.length === 0;

  useEffect(() => {
    if (scheduleSlots.length > 0 && !scheduleSlots.includes(preferredSlot)) {
      onChangePreferredSlot(scheduleSlots[0]);
    }
  }, [scheduleSlots, preferredSlot, onChangePreferredSlot]);

  useEffect(() => {
    if (!waitlistName.trim() && fullName.trim()) {
      setWaitlistName(fullName.trim());
    }
    if (!waitlistPhone.trim() && phone.trim()) {
      setWaitlistPhone(phone.trim());
    }
  }, [fullName, phone, waitlistName, waitlistPhone]);

  const resolvedPatientReply: PatientReceptionReply | null = useMemo(() => {
    if (currentPatientReply?.message) return currentPatientReply;
    if (!currentPatientRecord) return null;
    const anyPt = currentPatientRecord as unknown as {
      receptionReply?: PatientReceptionReply | string;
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
    return null;
  }, [currentPatientReply, currentPatientRecord]);

  const resolvedPatientSlot =
    currentPatientSlot ||
    resolvedPatientReply?.suggestedSlot ||
    waitlistDepositOffer?.selectedSlot ||
    (
      currentPatientRecord as unknown as {
        appointmentSlot?: string;
        appointment_slot?: string;
      } | null
    )?.appointmentSlot ||
    (
      currentPatientRecord as unknown as {
        appointmentSlot?: string;
        appointment_slot?: string;
      } | null
    )?.appointment_slot ||
    null;

  const bannerStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(90deg, #121212 0%, #240b12 55%, #3b0814 100%)',
        color: '#ffffff',
      }
    : {
        background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 52%, #a8324c 100%)',
        color: '#ffffff',
      };

  const burgundyBtnStyle: React.CSSProperties = {
    background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
    color: '#ffffff',
  };

  const noticeBoxStyle: React.CSSProperties = darkModeActive
    ? {
        backgroundColor: '#171717',
        borderColor: 'rgba(216, 154, 168, 0.45)',
        color: '#ffffff',
      }
    : {
        background: 'linear-gradient(90deg, #fdf2f4 0%, #f9dce2 55%, #f5d0d8 100%)',
        borderColor: '#d89aa8',
        color: '#3b0814',
      };

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = (waitlistName || fullName).trim();
    if (!cleanName || !onJoinWaitlist) return;
    onJoinWaitlist({
      fullName: cleanName,
      phone: (waitlistPhone || phone).trim(),
      doctorId: selectedDoctor?.id,
      doctorName:
        selectedDoctor?.name?.[language] ||
        selectedDoctor?.name?.ar ||
        selectedDoctor?.name?.en ||
        '',
      specialtyId:
        selectedDoctor?.specialtyId || currentPatientRecord?.specialtyId || 'general',
      note: waitlistNote.trim() || undefined,
    });
    setWaitlistNote('');
  };

  return (
    <section className={`overflow-hidden ${cardClasses}`}>
      <div
        style={bannerStyle}
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 sm:px-6 ${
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
            <HeartPulse className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">
              {isAr
                ? 'بوابة المريض والحجز وتأكيد الدفع (شام كاش)'
                : 'Patient Booking & ShamCash Deposit'}
            </h2>
            <p
              className={`mt-0.5 text-[11px] font-semibold ${
                darkModeActive ? 'text-[#f9dce2]' : 'text-[#fdf2f4]'
              }`}
            >
              {isAr
                ? `يتم اختيار الموعد من أوقات دوام الطبيب المحددة مسبقاً • عربون تثبيت الموعد: ${depositAmountSyp} ل.س`
                : `Slots follow doctor's pre-set schedule • Booking deposit: ${depositAmountSyp} SYP via ShamCash`}
            </p>
          </div>
        </div>

        <span
          className={`shamcash-deposit-badge rounded-lg border px-3 py-1 text-[11px] font-black ${
            darkModeActive
              ? 'border-[#d89aa8]/45 bg-[#171717] text-[#f9dce2]'
              : 'border-[#d89aa8] bg-white text-[#3b0814]'
          }`}
        >
          {depositAmountSyp} {currencyLabel('SYP')}
        </span>
      </div>

      <div className="p-5 sm:p-6">
        {waitlistDepositOffer && (
          <div
            className={`mb-5 rounded-xl border p-4 text-xs ${
              darkModeActive
                ? 'border-[#d89aa8]/60 bg-[#240b12] text-[#f9dce2]'
                : 'border-[#7f1d32] bg-[#fdf2f4] text-[#4a0e1c]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-black">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareReply className="h-4 w-4 shrink-0" />
                {isAr
                  ? 'رسالة العربون وتثبيت الحجز من الاستقبال'
                  : 'Reception Deposit & Booking Offer'}
              </span>
              <span className="rounded-md bg-[#7f1d32] px-2.5 py-0.5 text-[11px] text-white">
                {waitlistDepositOffer.status === 'PAID_CONFIRMED'
                  ? isAr
                    ? 'تم تأكيد العربون'
                    : 'Deposit Confirmed'
                  : isAr
                  ? 'بانتظار دفع العربون'
                  : 'Awaiting Deposit'}
              </span>
            </div>
            <p className="mt-2 font-bold leading-relaxed">{waitlistDepositOffer.message}</p>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-black opacity-95">
              <span>
                {isAr ? 'الموعد المقترح:' : 'Suggested Slot:'}{' '}
                {waitlistDepositOffer.selectedSlot}
              </span>
              {waitlistDepositOffer.depositAmountSyp > 0 && (
                <span>
                  {isAr ? 'العربون:' : 'Deposit:'} {waitlistDepositOffer.depositAmountSyp}{' '}
                  {currencyLabel('SYP')}
                </span>
              )}
              {waitlistDepositOffer.updatedAt && (
                <span>
                  {isAr ? 'التحديث:' : 'Updated:'} {waitlistDepositOffer.updatedAt}
                </span>
              )}
            </div>

            {waitlistDepositOffer.status !== 'PAID_CONFIRMED' && onSubmitWaitlistPaymentRef && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!paymentRefInput.trim()) return;
                  onSubmitWaitlistPaymentRef(waitlistDepositOffer, paymentRefInput.trim());
                  setPaymentRefSentNotice(true);
                }}
                className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  required
                  value={paymentRefInput}
                  onChange={(e) => {
                    setPaymentRefInput(e.target.value);
                    setPaymentRefSentNotice(false);
                  }}
                  placeholder={
                    isAr
                      ? 'أدخل رقم إشعار الدفع أو رقم عملية شام كاش...'
                      : 'Enter ShamCash payment / transaction ref...'
                  }
                  className={inputClasses}
                />
                <button
                  type="submit"
                  style={burgundyBtnStyle}
                  className="shrink-0 rounded-xl px-4 py-2 text-xs font-black hover:brightness-105 transition"
                >
                  {isAr ? 'إرسال رقم الإشعار' : 'Submit Ref'}
                </button>
              </form>
            )}

            {(paymentRefSentNotice || waitlistDepositOffer.paymentRef) && (
              <div className="mt-2 text-[11px] font-black">
                {waitlistDepositOffer.status === 'PAID_CONFIRMED'
                  ? isAr
                    ? `تم تأكيد الدفع وتثبيت الحجز (رقم الإشعار: ${
                        waitlistDepositOffer.paymentRef || paymentRefInput
                      }).`
                    : `Payment confirmed & booking locked (Ref: ${
                        waitlistDepositOffer.paymentRef || paymentRefInput
                      }).`
                  : isAr
                  ? `تم إرسال رقم الإشعار إلى الاستقبال (${
                      waitlistDepositOffer.paymentRef || paymentRefInput
                    }) — بانتظار تثبيت الحجز.`
                  : `Ref sent to reception (${
                      waitlistDepositOffer.paymentRef || paymentRefInput
                    }) — awaiting confirmation.`}
              </div>
            )}
          </div>
        )}

        {lastBookingNote && (
          <div
            className={`mb-5 rounded-xl border p-3.5 text-xs font-extrabold leading-relaxed ${
              darkModeActive
                ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2]'
                : 'border-[#d89aa8] bg-[#fdf2f4] text-[#3b0814]'
            }`}
          >
            {lastBookingNote}
          </div>
        )}

        {noSlotsAvailable && (
          <div
            className={`mb-5 space-y-3 rounded-xl border p-4 text-xs ${
              darkModeActive
                ? 'border-[#d89aa8]/45 bg-[#171717] text-white'
                : 'border-[#d89aa8] bg-[#fdf2f4] text-[#3b0814]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                }`}
              />
              <div className="space-y-1">
                <div className="text-xs font-black">
                  {isAr
                    ? 'تم حجز كافة المواعيد اليوم، يرجى الحجز في وقت آخر حسب المواعيد المعلنة — سنحدد المواعيد الجديدة قريباً.'
                    : 'All appointments today are booked. Please book later according to announced schedules — new slots will be set soon.'}
                </div>
                {waitlistCount > 0 && (
                  <div className="text-[11px] font-bold">
                    {isAr
                      ? `عدد المسجلين حالياً في قائمة الانتظار: ${waitlistCount}`
                      : `Current waitlist entries: ${waitlistCount}`}
                  </div>
                )}
              </div>
            </div>

            {onJoinWaitlist && (
              <form
                onSubmit={handleWaitlistSubmit}
                className="grid grid-cols-1 gap-2.5 border-t border-[#e3a7b5] pt-3 sm:grid-cols-12 dark:border-[#262626]"
              >
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    required
                    value={waitlistName}
                    onChange={(e) => setWaitlistName(e.target.value)}
                    placeholder={isAr ? 'الاسم الكامل للانتظار' : 'Full name for waitlist'}
                    className={inputClasses}
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={waitlistPhone}
                    onChange={(e) => setWaitlistPhone(e.target.value)}
                    placeholder="09xxxxxxxx"
                    className={inputClasses}
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={waitlistNote}
                    onChange={(e) => setWaitlistNote(e.target.value)}
                    placeholder={isAr ? 'ملاحظة أو فترة مفضلة' : 'Preferred period / note'}
                    className={inputClasses}
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    style={burgundyBtnStyle}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black hover:brightness-105 transition"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>{isAr ? 'قائمة الانتظار' : 'Waitlist'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {doctorIsOff && (
          <div
            className={`mb-5 flex items-center gap-2.5 rounded-xl border p-3.5 text-xs font-extrabold ${
              darkModeActive
                ? 'border-rose-500/45 bg-rose-950/65 text-rose-100'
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
                ? 'الطبيب المختار معطل/غير متاح حالياً؛ يمكنك إرسال طلبك وسيقوم موظف الاستقبال بالرد عليك وتحديد الوقت المناسب أو حضورك بوقت آخر.'
                : 'Selected doctor is currently unavailable; submit your request and reception will reply with guidance or another time.'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form onSubmit={onSubmitBookingRequest} className="space-y-3.5 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label className="mb-1 block text-xs font-black">
                  {isAr ? 'الاسم الكامل للمريض' : 'Patient Full Name'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => onChangeFullName(e.target.value)}
                  placeholder={isAr ? 'أدخل الاسم الثلاثي' : 'Enter full name'}
                  className={inputClasses}
                />
              </div>

              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-black">
                  {isAr ? 'العمر' : 'Age'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => onChangeAge(e.target.value)}
                  className={inputClasses}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-black">
                  {isAr ? 'رقم الهاتف' : 'Phone Number'}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => onChangePhone(e.target.value)}
                  placeholder="09xxxxxxxx"
                  className={inputClasses}
                />
              </div>

              {specialtyDoctors.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-black">
                    {isAr ? 'الطبيب الاختصاصي' : 'Preferred Doctor'}
                  </label>
                  <select
                    value={selectedDoctor?.id || ''}
                    onChange={(e) => onChangePreferredDoctorId(e.target.value)}
                    className={inputClasses}
                  >
                    {specialtyDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {getDoctorLabel(doc, language)}
                        {isDoctorUnavailableStatus(doc.status)
                          ? isAr
                            ? ' (معطل حالياً)'
                            : ' (Unavailable)'
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-black">
                {isAr
                  ? 'وقت الموعد (من المواعيد المتاحة للطبيب)'
                  : 'Appointment Time (From Available Doctor Slots)'}
              </label>
              {scheduleSlots.length > 0 ? (
                <select
                  value={
                    scheduleSlots.includes(preferredSlot)
                      ? preferredSlot
                      : scheduleSlots[0] || ''
                  }
                  onChange={(e) => onChangePreferredSlot(e.target.value)}
                  className={inputClasses}
                >
                  {scheduleSlots.map((slot) => (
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
                      : 'All appointments today are booked — new slots will be set soon'
                  }
                  className={inputClasses}
                />
              )}
              {selectedDoctor && getDoctorScheduleText(selectedDoctor, language) && (
                <p
                  className={`mt-1 text-[11px] font-bold ${
                    darkModeActive ? 'text-white' : 'text-[#3b0814]'
                  }`}
                >
                  {isAr ? 'دوام الطبيب المعتمد: ' : 'Doctor schedule: '}
                  <span
                    className={`font-black ${
                      darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  >
                    {getDoctorScheduleText(selectedDoctor, language)}
                  </span>
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-black">
                {isAr ? 'الأعراض أو سبب المراجعة' : 'Symptoms / Visit Reason'}
              </label>
              <textarea
                rows={3}
                required
                value={symptoms}
                onChange={(e) => onChangeSymptoms(e.target.value)}
                placeholder={
                  isAr
                    ? 'اكتب وصفاً مختصراً للحالة أو الأعراض...'
                    : 'Describe symptoms or visit reason...'
                }
                className={inputClasses}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={noSlotsAvailable}
                style={burgundyBtnStyle}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black text-white shadow-xs disabled:opacity-50 hover:brightness-105 active:scale-[0.99] transition"
              >
                <CalendarClock className="h-4 w-4" />
                <span>
                  {isAr
                    ? 'إرسال طلب الحجز وإرفاق دفع شام كاش'
                    : 'Submit Booking Request'}
                </span>
              </button>
            </div>
          </form>

          <div className={`flex flex-col justify-between p-4 lg:col-span-5 ${subCardClasses}`}>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-black ${
                    darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                  }`}
                >
                  <QrCode className="h-4 w-4" />
                  <span>ShamCash (شام كاش)</span>
                </span>
                <span
                  className={`shamcash-deposit-badge rounded-lg border px-2.5 py-0.5 text-[11px] font-black ${
                    darkModeActive
                      ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2]'
                      : 'border-[#d89aa8] bg-white text-[#3b0814]'
                  }`}
                >
                  {depositAmountSyp} {currencyLabel('SYP')}
                </span>
              </div>

              <p
                className={`text-xs leading-relaxed ${
                  darkModeActive ? 'text-white' : 'text-[#3b0814] font-semibold'
                }`}
              >
                {isAr
                  ? 'حوّل عربون الحجز إلى معرف الحساب التالي ثم انتظر تأكيد الإدارة أو الاستقبال:'
                  : 'Transfer the booking deposit to this ShamCash account ID:'}
              </p>

              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                  darkModeActive
                    ? 'border-[#262626] bg-black text-white'
                    : 'border-[#e3a7b5] bg-white text-[#3b0814]'
                }`}
              >
                <code className="truncate font-mono text-xs font-extrabold">
                  {shamCashAccountId}
                </code>
                <button
                  type="button"
                  onClick={onCopyAccountId}
                  style={burgundyBtnStyle}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black hover:brightness-105 transition"
                >
                  {copiedAccount ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isAr ? 'نسخ' : 'Copy'}</span>
                    </>
                  )}
                </button>
              </div>

              <div
                style={noticeBoxStyle}
                className="shamcash-notice-box space-y-2 rounded-xl border p-3 text-xs"
              >
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                      darkModeActive
                        ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                        : 'border-[#d89aa8] bg-white text-[#7f1d32]'
                    }`}
                  >
                    <Info className="h-3.5 w-3.5" />
                  </span>
                  <div className="space-y-0.5">
                    <div
                      className={`text-[12px] font-black ${
                        darkModeActive ? 'text-white' : 'text-[#3b0814]'
                      }`}
                    >
                      {isAr
                        ? 'تنبيه لتأكيد الحجز عبر شام كاش'
                        : 'ShamCash Booking Confirmation Note'}
                    </div>
                    <p
                      className={`text-[11px] font-semibold leading-relaxed ${
                        darkModeActive ? 'text-neutral-100' : 'text-[#4a0e1c]'
                      }`}
                    >
                      {isAr
                        ? 'يرجى كتابة الاسم الكامل نفسه الذي حجزت به في المنصة ضمن ملاحظة التحويل في شام كاش لمطابقة البيانات وتثبيت موعدك بسهولة. شاكرين تعاونكم.'
                        : 'Please include the exact booking name in the transfer note on ShamCash so we can match your details and confirm your appointment smoothly.'}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    darkModeActive
                      ? 'border-[#262626] bg-[#121212] text-white'
                      : 'border-[#d89aa8] bg-white text-[#3b0814]'
                  }`}
                >
                  <span className="font-bold">
                    {isAr ? 'الاسم في ملاحظة شام كاش:' : 'ShamCash transfer note name:'}
                  </span>
                  <span
                    className={`truncate font-black ${
                      darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  >
                    {trimmedFullName ||
                      (isAr ? 'بانتظار إدخال الاسم' : 'Awaiting name input')}
                  </span>
                </div>
              </div>

              {!qrImgFailed && (
                <div className="flex justify-center pt-1">
                  <img
                    src={shamCashQrImage}
                    alt="ShamCash QR"
                    onError={onQrImgError}
                    className="h-28 w-28 rounded-xl border border-[#e3a7b5] bg-white object-cover p-1 shadow-2xs dark:border-[#262626]"
                  />
                </div>
              )}
            </div>

            {activeViewRole === 'PATIENT' && currentPatientRecord && (
              <div
                className={`mt-3 space-y-1.5 rounded-xl border p-3 text-xs ${
                  darkModeActive
                    ? 'border-[#d89aa8]/40 bg-[#121212] text-white'
                    : 'border-[#d89aa8] bg-[#fdf2f4] text-[#3b0814]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-black">
                  <span className="truncate">
                    {isAr ? 'ملفي الطبي:' : 'My Patient File:'}{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPatientReport(currentPatientRecord.id)}
                      className={`font-black underline hover:opacity-80 ${
                        darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                      }`}
                    >
                      {currentPatientRecord.fullName}
                    </button>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenPatientReport(currentPatientRecord.id)}
                      style={burgundyBtnStyle}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black hover:brightness-105 transition"
                    >
                      <Route className="h-3 w-3" />
                      <span>{isAr ? 'تقرير رحلتي' : 'My Journey'}</span>
                    </button>
                  </div>
                </div>
                <div
                  className={`font-bold ${
                    darkModeActive ? 'text-neutral-100' : 'text-[#4a0e1c]'
                  }`}
                >
                  {isAr ? 'المرحلة الحالية:' : 'Current Stage:'}{' '}
                  <span className="font-black">
                    {stageLabels[currentPatientRecord.journeyStage][language]}
                  </span>
                </div>
                {resolvedPatientSlot && (
                  <div
                    className={`font-black ${
                      darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  >
                    {isAr ? 'الموعد المحدد:' : 'Scheduled Slot:'} {resolvedPatientSlot}
                  </div>
                )}
                {resolvedPatientReply && (
                  <div
                    className={`mt-1 rounded-lg border p-2 text-[11px] ${
                      darkModeActive
                        ? 'border-[#262626] bg-[#171717] text-white'
                        : 'border-[#e3a7b5] bg-white text-[#3b0814]'
                    }`}
                  >
                    <div
                      className={`inline-flex items-center gap-1 font-black ${
                        darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                      }`}
                    >
                      <MessageSquareReply className="h-3.5 w-3.5" />
                      <span>{isAr ? 'رد موظف الاستقبال:' : 'Reception Reply:'}</span>
                    </div>
                    <div className="mt-0.5 font-bold">{resolvedPatientReply.message}</div>
                    {resolvedPatientReply.suggestedSlot && (
                      <div
                        className={`mt-0.5 font-bold ${
                          darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
                        }`}
                      >
                        {isAr ? 'الوقت المقترح/المعتمد:' : 'Suggested/Confirmed Slot:'}{' '}
                        {resolvedPatientReply.suggestedSlot}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
