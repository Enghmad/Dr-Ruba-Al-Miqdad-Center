import React from 'react';
import { X, Printer, Route, Pill } from 'lucide-react';
import type { Patient } from '../types/medical';
import { JOURNEY_STEPS_ORDER, STAGE_LABELS } from '../constants/medicalCenterConstants';

export interface PatientJourneySessionItem {
  id: string;
  sessionNumber: number;
  date: string;
  doctorName: string;
  specialtyName: string;
  diagnosis: string;
  healthStatus: string;
  medications: string;
  notes: string;
  visualMarker?: string;
}

export interface ConfirmedPaymentInfo {
  patientId: string;
  depositAmount: number;
  currency: 'SYP';
  paymentMethod: string;
  accountId: string;
  confirmedBy: string;
  preferredSlot: string;
  doctorName: string;
  confirmedAt: string;
}

export interface PatientJourneyModalProps {
  patient: Patient | null;
  onClose: () => void;
  language: 'ar' | 'en';
  isDark: boolean;
  subCardClasses?: string;
  specialtyName?: string;
  stageLabel?: string;
  stageLabels?: Partial<Record<Patient['journeyStage'], { ar: string; en: string }>>;
  stagesOrder?: Patient['journeyStage'][];
  sessions?: PatientJourneySessionItem[];
  confirmedPayment?: ConfirmedPaymentInfo;
  currencyLabel?: (curr: 'SYP' | 'USD') => string;
  onPrintReport: (patient: Patient) => void;
}

const DEFAULT_STAGES_ORDER = JOURNEY_STEPS_ORDER as unknown as Patient['journeyStage'][];

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
  color: '#ffffff',
};

export const PatientJourneyModal: React.FC<PatientJourneyModalProps> = ({
  patient,
  onClose,
  language,
  isDark,
  subCardClasses = '',
  specialtyName,
  stageLabel,
  stageLabels,
  stagesOrder,
  sessions,
  confirmedPayment,
  currencyLabel = (curr) => (curr === 'SYP' ? (language === 'ar' ? 'ل.س' : 'SYP') : '$'),
  onPrintReport,
}) => {
  if (!patient) return null;

  const isAr = language === 'ar';
  const safeStagesOrder: Patient['journeyStage'][] =
    Array.isArray(stagesOrder) && stagesOrder.length > 0
      ? stagesOrder
      : DEFAULT_STAGES_ORDER;

  const safeSessions: PatientJourneySessionItem[] = Array.isArray(sessions) ? sessions : [];

  const getStageText = (stageKey: Patient['journeyStage']): string => {
    const custom = stageLabels?.[stageKey];
    if (custom) return custom[language] || custom.ar || custom.en || String(stageKey);
    const fallback = (STAGE_LABELS as Record<string, { ar: string; en: string }>)[
      String(stageKey)
    ];
    if (fallback) return fallback[language] || fallback.ar || fallback.en;
    return String(stageKey || '');
  };

  const resolvedStageLabel = stageLabel || getStageText(patient.journeyStage);
  const currentStageIdx = safeStagesOrder.indexOf(patient.journeyStage);
  const lastSession = safeSessions.length > 0 ? safeSessions[safeSessions.length - 1] : null;

  const resolvedSubCardClasses =
    subCardClasses ||
    (isDark
      ? 'rounded-xl border border-[#262626] bg-[#171717] text-white'
      : 'rounded-xl border border-[#e3a7b5] bg-[#fdf2f4]/85 text-[#3b0814]');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className={`max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border p-6 shadow-2xl transition ${
          isDark
            ? 'border-[#262626] bg-[#121212]/95 text-white'
            : 'border-[#d89aa8] bg-white text-[#3b0814]'
        }`}
      >
        <div
          className={`flex items-start justify-between gap-3 border-b pb-4 ${
            isDark ? 'border-[#262626]' : 'border-[#e3a7b5]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  isDark
                    ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                    : 'border-[#d89aa8] bg-[#fdf2f4] text-[#7f1d32]'
                }`}
              >
                <Route className="h-4 w-4" />
              </span>
              <h3 className="text-base font-black tracking-tight">
                {isAr
                  ? `تقرير رحلة المريض: ${patient.fullName}`
                  : `Patient Journey Report: ${patient.fullName}`}
              </h3>
            </div>
            <p
              className={`mt-1.5 text-xs font-semibold ${
                isDark ? 'text-neutral-200' : 'text-[#4a0e1c]'
              }`}
            >
              {specialtyName ? `${specialtyName} • ` : ''}
              {patient.age} {isAr ? 'سنة' : 'yrs'} •{' '}
              {isAr ? 'المرحلة الحالية:' : 'Stage:'}{' '}
              <strong
                className={`font-black ${
                  isDark ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                }`}
              >
                {resolvedStageLabel}
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPrintReport(patient)}
              style={primaryBtnStyle}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-black text-white shadow-xs hover:brightness-105 transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isAr ? 'طباعة التقرير' : 'Print'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className={`rounded-xl border p-1.5 transition ${
                isDark
                  ? 'border-[#262626] text-neutral-200 hover:bg-[#240b12]'
                  : 'border-[#d89aa8] text-[#4a0e1c] hover:bg-[#fdf2f4]'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className={`mt-4 space-y-2.5 p-4 text-xs ${resolvedSubCardClasses}`}>
          <div
            className={`font-black ${
              isDark ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
            }`}
          >
            {isAr ? 'ملخص الرحلة ونقطة التوقف الحالية' : 'Journey Summary & Stopping Point'}
          </div>
          <div>
            <strong>
              {isAr ? 'بداية الرحلة (الشكوى/الدخول):' : 'Journey Start:'}
            </strong>{' '}
            {patient.symptoms || '—'}
          </div>
          <div>
            <strong>
              {isAr ? 'الحد / الجلسة التي وصل أو توقف عندها:' : 'Current Stop:'}
            </strong>{' '}
            {lastSession
              ? isAr
                ? `الجلسة رقم (${lastSession.sessionNumber}) بتاريخ ${lastSession.date} — الحالة: ${lastSession.healthStatus}`
                : `Session #${lastSession.sessionNumber} on ${lastSession.date} — Status: ${lastSession.healthStatus}`
              : isAr
              ? `توقف عند مرحلة (${getStageText(patient.journeyStage)}) دون جلسات معاينة بعد`
              : `At stage (${getStageText(patient.journeyStage)})`}
          </div>
          {confirmedPayment && (
            <div>
              <strong>{isAr ? 'الموعد والدفعة المثبتة:' : 'Confirmed Slot:'}</strong>{' '}
              {confirmedPayment.preferredSlot} ({confirmedPayment.depositAmount}{' '}
              {currencyLabel('SYP')}) — {confirmedPayment.doctorName}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 pt-2">
            {safeStagesOrder.map((st, idx) => {
              const reached = currentStageIdx >= idx;
              return (
                <span
                  key={String(st)}
                  style={reached ? primaryBtnStyle : undefined}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black transition ${
                    reached
                      ? 'text-white shadow-2xs'
                      : isDark
                      ? 'border border-[#262626] bg-[#171717] text-neutral-400'
                      : 'border border-[#e3a7b5] bg-[#fdf2f4] text-[#7f1d32]/65'
                  }`}
                >
                  {getStageText(st)}
                </span>
              );
            })}
          </div>
        </div>

        {patient.vitals && (
          <div className={`mt-4 p-4 text-xs ${resolvedSubCardClasses}`}>
            <div
              className={`mb-2 font-black ${
                isDark ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
              }`}
            >
              {isAr ? 'المؤشرات الحيوية والتمريض' : 'Vitals & Triage'}
            </div>
            <div
              className={`flex flex-wrap gap-3 font-semibold ${
                isDark ? 'text-neutral-100' : 'text-[#3b0814]'
              }`}
            >
              {patient.vitals.bloodPressure && (
                <span>
                  <strong>{isAr ? 'الضغط:' : 'BP:'}</strong> {patient.vitals.bloodPressure}
                </span>
              )}
              {patient.vitals.heartRate && (
                <span>
                  <strong>{isAr ? 'النبض:' : 'HR:'}</strong> {patient.vitals.heartRate}
                </span>
              )}
              {patient.vitals.temperature && (
                <span>
                  <strong>{isAr ? 'الحرارة:' : 'Temp:'}</strong> {patient.vitals.temperature}
                </span>
              )}
              {patient.vitals.oxygenSaturation && (
                <span>
                  <strong>{isAr ? 'الأكسجة:' : 'SpO2:'}</strong>{' '}
                  {patient.vitals.oxygenSaturation}
                </span>
              )}
            </div>
            {patient.vitals.nursingNotes && (
              <p
                className={`mt-2 font-semibold ${
                  isDark ? 'text-neutral-200' : 'text-[#4a0e1c]'
                }`}
              >
                <strong>{isAr ? 'ملاحظات:' : 'Notes:'}</strong>{' '}
                {patient.vitals.nursingNotes}
              </p>
            )}
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div
            className={`text-xs font-black ${
              isDark ? 'text-white' : 'text-[#3b0814]'
            }`}
          >
            {isAr
              ? `سجل الجلسات والتشخيص والحالة الصحية والأدوية (${safeSessions.length})`
              : `Sessions, Diagnosis, Health Status & Medications (${safeSessions.length})`}
          </div>

          {safeSessions.length > 0 ? (
            safeSessions.map((sess) => (
              <div key={sess.id} className={`space-y-2 p-4 text-xs ${resolvedSubCardClasses}`}>
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 ${
                    isDark ? 'border-[#262626]' : 'border-[#e3a7b5]'
                  }`}
                >
                  <span
                    className={`font-black ${
                      isDark ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
                    }`}
                  >
                    {isAr
                      ? `الجلسة رقم ${sess.sessionNumber} — ${sess.doctorName}`
                      : `Session #${sess.sessionNumber} — ${sess.doctorName}`}
                  </span>
                  <span
                    className={`font-semibold ${
                      isDark ? 'text-neutral-400' : 'text-neutral-500'
                    }`}
                  >
                    {sess.date}
                  </span>
                </div>

                <div>
                  <strong>{isAr ? 'التشخيص:' : 'Diagnosis:'}</strong> {sess.diagnosis}
                </div>

                <div>
                  <strong>{isAr ? 'الحالة الصحية:' : 'Health Status:'}</strong>{' '}
                  <span
                    className={`rounded-md border px-2 py-0.5 font-bold ${
                      isDark
                        ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                        : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222]'
                    }`}
                  >
                    {sess.healthStatus}
                  </span>
                </div>

                <div className="flex items-start gap-1.5">
                  <Pill
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      isDark ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  />
                  <div>
                    <strong>{isAr ? 'الدواء الموصوف:' : 'Medication:'}</strong>{' '}
                    {sess.medications}
                  </div>
                </div>

                <div>
                  <strong>{isAr ? 'الخطة والملاحظات:' : 'Notes:'}</strong> {sess.notes}
                </div>
              </div>
            ))
          ) : (
            <div
              className={`p-4 text-xs font-semibold ${
                isDark ? 'text-neutral-200' : 'text-[#4a0e1c]'
              } ${resolvedSubCardClasses}`}
            >
              {isAr
                ? 'لم يتم تسجيل جلسات معاينة بعد؛ تظهر هنا التشخيصات والحالات الصحية والأدوية فور إضافتها من قبل الطبيب.'
                : 'No consultation sessions recorded yet.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
