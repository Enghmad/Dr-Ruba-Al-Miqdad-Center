import React, { useState, useEffect, useMemo } from 'react';
import {
  Stethoscope,
  Calendar,
  Download,
  Route,
  PlusCircle,
  CheckCircle2,
  Wallet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Save,
  Edit3,
  Activity,
  HeartPulse,
  Thermometer,
  Wind,
  ClipboardList,
  CalendarCheck,
  Search,
  Printer,
  X,
  Receipt,
} from 'lucide-react';
import type { Patient } from '../types/medical';

export interface DoctorCustomFieldEntry {
  id: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  date: string;
  customTitle: string;
  customValue: string;
}

export interface DoctorFinancialEntryItem {
  id?: string;
  date?: string;
  patientName: string;
  specialtyName: string;
  type: string;
  amount: number;
  status?: string;
  doctorId?: string;
  doctorName?: string;
}

export interface DoctorFinancialSummaryData {
  entries: DoctorFinancialEntryItem[];
  income: number;
  costs: number;
  net: number;
}

export interface DoctorSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  cardClasses: string;
  subCardClasses: string;
  inputClasses: string;
  compactInputClasses: string;
  currencyLabel: (curr: 'SYP' | 'USD') => string;
  reportMonth: string;
  onChangeReportMonth: (val: string) => void;
  onDownloadDoctorMonthlyReport: () => void;
  doctorPatients: Patient[];
  currentDoctorId?: string;
  currentDoctorSpecialtyId?: string;
  doctorPatientIds?: string[];
  activePatientId: string;
  onChangeActivePatientId: (id: string) => void;
  stageLabels: Record<Patient['journeyStage'], { ar: string; en: string }>;
  onSelectPatientReport: (patientId: string) => void;
  getSessionsCount: (patient: Patient) => number;
  visualMarker: string;
  onChangeVisualMarker: (val: string) => void;
  diagnosis: string;
  onChangeDiagnosis: (val: string) => void;
  healthStatusInput: string;
  onChangeHealthStatusInput: (val: string) => void;
  medicationsInput: string;
  onChangeMedicationsInput: (val: string) => void;
  visitNotes: string;
  onChangeVisitNotes: (val: string) => void;
  docExtraFieldTitle: string;
  onChangeDocExtraFieldTitle: (val: string) => void;
  docExtraFieldValue: string;
  onChangeDocExtraFieldValue: (val: string) => void;
  onAddDoctorCustomField: () => void;
  doctorCustomEntries: DoctorCustomFieldEntry[];
  onAddVisit: (e: React.FormEvent) => void;
  selectedPatient?: Patient;
  doctorDisplayName: string;
  doctorPortalSummary: DoctorFinancialSummaryData;
  docFinAmount: string;
  onChangeDocFinAmount: (val: string) => void;
  docFinStatement: string;
  onChangeDocFinStatement: (val: string) => void;
  docFinDate: string;
  onChangeDocFinDate: (val: string) => void;
  docFinCurrency: 'SYP' | 'USD';
  onChangeDocFinCurrency: (curr: 'SYP' | 'USD') => void;
  docFinType: 'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE';
  onChangeDocFinType: (
    val: 'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE'
  ) => void;
  onDoctorAddFinancial: (e: React.FormEvent) => void;
  isShamCashOrSypRecord: (entry: DoctorFinancialEntryItem) => boolean;
  editingFinId: string | null;
  editFinStatement: string;
  onChangeEditFinStatement: (val: string) => void;
  editFinAmount: string;
  onChangeEditFinAmount: (val: string) => void;
  editFinDate: string;
  onChangeEditFinDate: (val: string) => void;
  onStartEditingFinancial: (entry: DoctorFinancialEntryItem) => void;
  onSaveEditingFinancial: (entryId: string) => void;
  onCancelEditingFinancial: () => void;
  defaultVisitId?: string | null;
  onFollowUpSaved?: (visitId: string, followUpDate?: string, notes?: string) => void;
}

interface ExtraVitalsCache {
  weightKg?: string;
  heightCm?: string;
  painScore?: string;
  allergies?: string;
  updatedAt?: string;
}

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
  color: '#ffffff',
};

const normalizeArabicName = (value: string) =>
  String(value || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();

const escapeHtml = (value: string) =>
  String(value || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="mb-1 block text-xs font-black">{label}</label>
    {children}
  </div>
);

const SummaryBox: React.FC<{
  title: string;
  value: string | number;
  tone: 'income' | 'expense' | 'net';
  isDark: boolean;
  icon: React.ReactNode;
}> = ({ title, value, tone, isDark, icon }) => {
  const boxClasses =
    tone === 'expense'
      ? isDark
        ? 'border-rose-500/45 bg-rose-950/65 text-rose-200'
        : 'border-rose-300 bg-rose-50/90 text-rose-950'
      : tone === 'net'
      ? isDark
        ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2]'
        : 'border-[#d89aa8] bg-[#f9dce2]/80 text-[#3b0814]'
      : isDark
      ? 'border-[#262626] bg-[#121212] text-white'
      : 'border-[#e3a7b5] bg-white text-[#3b0814]';

  const valueClasses =
    tone === 'expense'
      ? isDark
        ? 'text-rose-300'
        : 'text-rose-800'
      : isDark
      ? 'text-[#e3a7b5]'
      : 'text-[#7f1d32]';

  return (
    <div className={`rounded-xl border p-3.5 transition ${boxClasses}`}>
      <div className="flex items-center justify-between text-xs font-black">
        <span>{title}</span>
        {icon}
      </div>
      <div className={`mt-1 text-base font-black tracking-tight sm:text-lg ${valueClasses}`}>
        {value}
      </div>
    </div>
  );
};

export const DoctorSection: React.FC<DoctorSectionProps> = (props) => {
  const {
    language,
    isDark,
    cardClasses,
    subCardClasses,
    inputClasses,
    compactInputClasses,
    currencyLabel,
    reportMonth,
    onChangeReportMonth,
    onDownloadDoctorMonthlyReport,
    doctorPatients,
    currentDoctorId,
    currentDoctorSpecialtyId,
    doctorPatientIds,
    activePatientId,
    onChangeActivePatientId,
    stageLabels,
    onSelectPatientReport,
    getSessionsCount,
    visualMarker,
    onChangeVisualMarker,
    diagnosis,
    onChangeDiagnosis,
    healthStatusInput,
    onChangeHealthStatusInput,
    medicationsInput,
    onChangeMedicationsInput,
    visitNotes,
    onChangeVisitNotes,
    docExtraFieldTitle,
    onChangeDocExtraFieldTitle,
    docExtraFieldValue,
    onChangeDocExtraFieldValue,
    onAddDoctorCustomField,
    doctorCustomEntries,
    onAddVisit,
    selectedPatient,
    doctorDisplayName,
    doctorPortalSummary,
    docFinAmount,
    onChangeDocFinAmount,
    docFinStatement,
    onChangeDocFinStatement,
    docFinDate,
    onChangeDocFinDate,
    docFinCurrency,
    onChangeDocFinCurrency,
    docFinType,
    onChangeDocFinType,
    onDoctorAddFinancial,
    isShamCashOrSypRecord,
    editingFinId,
    editFinStatement,
    onChangeEditFinStatement,
    editFinAmount,
    onChangeEditFinAmount,
    editFinDate,
    onChangeEditFinDate,
    onStartEditingFinancial,
    onSaveEditingFinancial,
    onCancelEditingFinancial,
    defaultVisitId,
    onFollowUpSaved,
  } = props;

  const isAr = language === 'ar';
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

  const scopedDoctorPatients = useMemo(() => {
    if (Array.isArray(doctorPatientIds) && doctorPatientIds.length > 0) {
      const idSet = new Set(doctorPatientIds);
      return doctorPatients.filter((pt) => idSet.has(pt.id));
    }

    const normalizedDocName = normalizeArabicName(doctorDisplayName || '');
    const hasAnyDoctorLink = doctorPatients.some((pt) => {
      const p = pt as unknown as Record<string, unknown>;
      return Boolean(
        p.doctorId ||
          p.assignedDoctorId ||
          p.primaryDoctorId ||
          p.doctorName ||
          p.assignedDoctorName
      );
    });

    if (!hasAnyDoctorLink || (!currentDoctorId && !normalizedDocName)) {
      return doctorPatients;
    }

    return doctorPatients.filter((pt) => {
      const p = pt as unknown as Record<string, unknown>;
      const linkedId = String(p.doctorId || p.assignedDoctorId || p.primaryDoctorId || '');
      const linkedName = normalizeArabicName(
        String(p.doctorName || p.assignedDoctorName || '')
      );

      const matchById = Boolean(currentDoctorId && linkedId && linkedId === currentDoctorId);
      const matchByName = Boolean(
        normalizedDocName && linkedName && linkedName.includes(normalizedDocName)
      );
      const matchBySpecialty = Boolean(
        !linkedId &&
          !linkedName &&
          currentDoctorSpecialtyId &&
          pt.specialtyId === currentDoctorSpecialtyId
      );

      return matchById || matchByName || matchBySpecialty;
    });
  }, [
    doctorPatients,
    doctorPatientIds,
    currentDoctorId,
    currentDoctorSpecialtyId,
    doctorDisplayName,
  ]);

  const currentPatient =
    selectedPatient ||
    scopedDoctorPatients.find((p) => p.id === activePatientId) ||
    scopedDoctorPatients[0];

  const [extraVitals, setExtraVitals] = useState<ExtraVitalsCache>({});

  const [followUpVisitId, setFollowUpVisitId] = useState(defaultVisitId || '');
  const [followUpDate, setFollowUpDate] = useState('');
  const [postVisitNotes, setPostVisitNotes] = useState('');
  const [followUpBusy, setFollowUpBusy] = useState(false);
  const [followUpMessage, setFollowUpMessage] = useState<string | null>(null);

  const [ledgerLookupQuery, setLedgerLookupQuery] = useState('');
  const [selectedLedgerPatientKey, setSelectedLedgerPatientKey] = useState<string | null>(null);

  const ledgerPatientGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        displayName: string;
        entries: DoctorFinancialEntryItem[];
        totalSypIn: number;
        totalUsdIn: number;
        totalExpense: number;
        firstDate?: string;
        lastDate?: string;
      }
    >();

    doctorPortalSummary.entries.forEach((entry) => {
      const rawName = (entry.patientName || '').trim();
      const baseName = rawName.split('—')[0].trim() || rawName;
      const key = normalizeArabicName(baseName || rawName) || 'unknown';
      const isSyp = isShamCashOrSypRecord(entry);
      const isExpense = entry.type === 'OPERATIONAL_EXPENSE';

      const current = map.get(key) || {
        key,
        displayName: baseName || rawName || (isAr ? 'مريض غير مسمى' : 'Unnamed Patient'),
        entries: [],
        totalSypIn: 0,
        totalUsdIn: 0,
        totalExpense: 0,
        firstDate: entry.date,
        lastDate: entry.date,
      };

      current.entries.push(entry);
      if (isExpense) {
        current.totalExpense += Number(entry.amount) || 0;
      } else if (isSyp) {
        current.totalSypIn += Number(entry.amount) || 0;
      } else {
        current.totalUsdIn += Number(entry.amount) || 0;
      }

      if (entry.date) {
        if (!current.firstDate || entry.date < current.firstDate) current.firstDate = entry.date;
        if (!current.lastDate || entry.date > current.lastDate) current.lastDate = entry.date;
      }

      map.set(key, current);
    });

    return Array.from(map.values()).sort((a, b) => b.entries.length - a.entries.length);
  }, [doctorPortalSummary.entries, isShamCashOrSypRecord, isAr]);

  const matchingLedgerPatients = useMemo(() => {
    const q = normalizeArabicName(ledgerLookupQuery);
    if (!q) return ledgerPatientGroups.slice(0, 8);
    return ledgerPatientGroups.filter(
      (g) =>
        normalizeArabicName(g.displayName).includes(q) ||
        g.entries.some((e) => normalizeArabicName(e.patientName || '').includes(q))
    );
  }, [ledgerPatientGroups, ledgerLookupQuery]);

  useEffect(() => {
    if (!ledgerLookupQuery.trim()) return;
    if (matchingLedgerPatients.length === 1) {
      setSelectedLedgerPatientKey(matchingLedgerPatients[0].key);
    }
  }, [ledgerLookupQuery, matchingLedgerPatients]);

  const activeLedgerPatientGroup = useMemo(() => {
    if (!selectedLedgerPatientKey) return null;
    return ledgerPatientGroups.find((g) => g.key === selectedLedgerPatientKey) || null;
  }, [ledgerPatientGroups, selectedLedgerPatientKey]);

  const handlePrintDoctorPatientStatement = () => {
    if (!activeLedgerPatientGroup) return;
    const win = window.open('', '_blank', 'width=720,height=560');
    if (!win) return;

    const rowsHtml = activeLedgerPatientGroup.entries
      .map((rec) => {
        const isSyp = isShamCashOrSypRecord(rec);
        const isExpense = rec.type === 'OPERATIONAL_EXPENSE';
        return `
          <tr>
            <td>${escapeHtml(rec.date || '-')}</td>
            <td>${escapeHtml(rec.patientName || '-')}</td>
            <td>${escapeHtml(rec.specialtyName || '-')}</td>
            <td style="font-weight:bold;color:${isExpense ? '#b91c1c' : '#7f1d32'}">
              ${isExpense ? '-' : '+'}${escapeHtml(String(rec.amount))} ${escapeHtml(
          currencyLabel(isSyp ? 'SYP' : 'USD')
        )}
            </td>
          </tr>
        `;
      })
      .join('');

    win.document.write(`
      <html dir="${isAr ? 'rtl' : 'ltr'}" lang="${language}">
        <head>
          <meta charset="utf-8" />
          <title>${isAr ? 'كشف مدفوعات مراجع (الطبيب)' : 'Doctor Patient Statement'}</title>
          <style>
            body{font-family:Tahoma,Arial,sans-serif;padding:24px;background:#fdf2f4;color:#2a0810}
            .box{max-width:680px;margin:0 auto;background:#fff;border:2px solid #7f1d32;border-radius:14px;padding:20px}
            h2{margin:0 0 6px;color:#4a0e1c}
            .summary{display:flex;flex-wrap:wrap;gap:12px;margin:14px 0;font-size:13px}
            .pill{background:#fdf2f4;border:1px solid #e3a7b5;border-radius:10px;padding:8px 12px;font-weight:bold}
            table{width:100%;border-collapse:collapse;font-size:12px;margin-top:10px}
            th,td{border:1px solid #e5c6ce;padding:8px;text-align:start}
            th{background:#7f1d32;color:#fff}
          </style>
        </head>
        <body>
          <div class="box">
            <h2>${isAr ? 'كشف مدفوعات المراجع (من الحجز حتى الشفاء)' : 'Patient Payment Statement'}</h2>
            <div><strong>${isAr ? 'الطبيب:' : 'Doctor:'}</strong> ${escapeHtml(doctorDisplayName)}</div>
            <div><strong>${isAr ? 'المريض:' : 'Patient:'}</strong> ${escapeHtml(
      activeLedgerPatientGroup.displayName
    )}</div>
            <div class="summary">
              <div class="pill">${isAr ? 'عدد الدفعات:' : 'Payments:'} ${
      activeLedgerPatientGroup.entries.length
    }</div>
              <div class="pill">${isAr ? 'إجمالي SYP:' : 'Total SYP:'} ${
      activeLedgerPatientGroup.totalSypIn
    } ${escapeHtml(currencyLabel('SYP'))}</div>
              <div class="pill">${isAr ? 'إجمالي USD:' : 'Total USD:'} ${
      activeLedgerPatientGroup.totalUsdIn
    } ${escapeHtml(currencyLabel('USD'))}</div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>${isAr ? 'التاريخ' : 'Date'}</th>
                  <th>${isAr ? 'البيان' : 'Entry'}</th>
                  <th>${isAr ? 'الاختصاص' : 'Specialty'}</th>
                  <th>${isAr ? 'المبلغ' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
          <script>window.onload=function(){window.print();};</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  useEffect(() => {
    if (defaultVisitId && !followUpVisitId) {
      setFollowUpVisitId(defaultVisitId);
    }
  }, [defaultVisitId, followUpVisitId]);

  useEffect(() => {
    if (!currentPatient?.id) {
      setExtraVitals({});
      return;
    }
    try {
      const raw = localStorage.getItem(`mc_vitals_extra_${currentPatient.id}`);
      setExtraVitals(raw ? (JSON.parse(raw) as ExtraVitalsCache) : {});
    } catch {
      setExtraVitals({});
    }
  }, [currentPatient?.id]);

  const rawVitals = (currentPatient?.vitals || {}) as {
    bloodPressure?: string;
    heartRate?: string;
    temperature?: string;
    oxygenSaturation?: string;
    nursingNotes?: string;
    weightKg?: string;
    heightCm?: string;
    painScore?: string;
    allergies?: string;
    updatedAt?: string;
  };

  const vitals = {
    bloodPressure: rawVitals.bloodPressure,
    heartRate: rawVitals.heartRate,
    temperature: rawVitals.temperature,
    oxygenSaturation: rawVitals.oxygenSaturation,
    nursingNotes: rawVitals.nursingNotes,
    weightKg: rawVitals.weightKg || extraVitals.weightKg,
    heightCm: rawVitals.heightCm || extraVitals.heightCm,
    painScore: rawVitals.painScore || extraVitals.painScore,
    allergies: rawVitals.allergies || extraVitals.allergies,
    updatedAt: rawVitals.updatedAt || extraVitals.updatedAt,
  };

  const vitalCardClass = darkModeActive
    ? 'rounded-xl border border-[#262626] bg-[#121212] p-3 text-white'
    : 'rounded-xl border border-[#e3a7b5] bg-white p-3 text-[#3b0814]';

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = followUpVisitId.trim();
    if (!targetId) return;
    setFollowUpBusy(true);
    setFollowUpMessage(null);
    try {
      const cleanDate = followUpDate.trim() || undefined;
      const cleanNotes = postVisitNotes.trim() || undefined;
      if (onFollowUpSaved) {
        onFollowUpSaved(targetId, cleanDate, cleanNotes);
      }
      setFollowUpMessage(
        isAr
          ? 'تم حفظ بيانات المتابعة بنجاح.'
          : 'Follow-up details saved.'
      );
      setFollowUpDate('');
      setPostVisitNotes('');
    } catch (err) {
      setFollowUpMessage(err instanceof Error ? err.message : 'FOLLOW_UP_ERROR');
    } finally {
      setFollowUpBusy(false);
    }
  };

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
            <Stethoscope className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">
              {isAr
                ? 'بوابة الطبيب والمعاينات والخطط العلاجية'
                : 'Doctor Consultations & Treatment Plans'}
            </h2>
            <p
              className={`mt-0.5 text-[11px] font-semibold ${
                darkModeActive ? 'text-[#f9dce2]' : 'text-[#fdf2f4]'
              }`}
            >
              {isAr
                ? 'توثيق التشخيص والحالة الصحية والدواء وتقارير رحلة المريض'
                : 'Document diagnosis, health status, medication & patient journey reports'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${
              darkModeActive
                ? 'border-[#262626] bg-black/80 text-white'
                : 'border-white/40 bg-white/15 text-white'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <input
              type="month"
              value={reportMonth}
              onChange={(e) => onChangeReportMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-current focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onDownloadDoctorMonthlyReport}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition hover:brightness-105 ${
              darkModeActive
                ? 'border border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                : 'bg-white text-[#4a0e1c] shadow-2xs hover:bg-[#fdf2f4]'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {isAr ? 'تحميل التقرير الشهري (PDF)' : 'Download Monthly Report (PDF)'}
            </span>
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {scopedDoctorPatients.length > 0 && (
          <div className={`mb-5 p-4 ${subCardClasses}`}>
            <div
              className={`clinic-patients-heading mb-2.5 text-xs font-black ${
                darkModeActive ? 'text-white' : 'text-[#3b0814]'
              }`}
            >
              {isAr
                ? 'مرضى العيادة الخاصون بالطبيب (اضغط على اسم المريض لعرض كامل رحلته):'
                : 'Doctor Patients (Click a patient name to view full journey):'}
            </div>
            <div className="flex flex-wrap gap-2">
              {scopedDoctorPatients.map((pt) => {
                const isSelected = pt.id === activePatientId;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => {
                      onChangeActivePatientId(pt.id);
                      onSelectPatientReport(pt.id);
                    }}
                    style={isSelected ? primaryBtnStyle : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-black transition ${
                      isSelected
                        ? 'border-[#7f1d32] text-white shadow-xs'
                        : darkModeActive
                        ? 'border-[#262626] bg-[#121212] text-white hover:border-[#d89aa8]/50 hover:bg-[#240b12]'
                        : 'border-[#e3a7b5] bg-white text-[#3b0814] hover:border-[#7f1d32] hover:bg-[#fdf2f4]'
                    }`}
                  >
                    <Route
                      className={`h-3.5 w-3.5 ${
                        isSelected
                          ? 'text-white'
                          : darkModeActive
                          ? 'text-[#e3a7b5]'
                          : 'text-[#7f1d32]'
                      }`}
                    />
                    <span>{pt.fullName}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : darkModeActive
                          ? 'bg-[#a8324c]/20 text-[#f9dce2]'
                          : 'bg-[#fdf2f4] text-[#5c1222]'
                      }`}
                    >
                      {stageLabels[pt.journeyStage][language]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {currentPatient && (
          <div className={`mb-5 space-y-3 p-4 ${subCardClasses}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardList
                  className={`h-4 w-4 ${
                    darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                  }`}
                />
                <h3 className="text-xs font-black sm:text-sm">
                  {isAr
                    ? `بيانات التمريض والفرز الكاملة للمريض: ${currentPatient.fullName}`
                    : `Full Nursing Triage Record for: ${currentPatient.fullName}`}
                </h3>
              </div>
              <span
                className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-bold ${
                  darkModeActive
                    ? 'border-[#262626] bg-[#121212] text-neutral-300'
                    : 'border-[#e3a7b5] bg-white text-[#5c1222]'
                }`}
              >
                {isAr ? 'آخر تحديث:' : 'Updated:'}{' '}
                <span dir="ltr">{vitals.updatedAt || '—'}</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className={vitalCardClass}>
                <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                  <span>{isAr ? 'ضغط الدم' : 'Blood Pressure'}</span>
                  <Activity className="h-3.5 w-3.5 text-[#a8324c]" />
                </div>
                <div className="mt-1 text-sm font-black" dir="ltr">
                  {vitals.bloodPressure || '—'}
                </div>
              </div>

              <div className={vitalCardClass}>
                <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                  <span>{isAr ? 'النبض' : 'Heart Rate'}</span>
                  <HeartPulse className="h-3.5 w-3.5 text-[#a8324c]" />
                </div>
                <div className="mt-1 text-sm font-black" dir="ltr">
                  {vitals.heartRate ? `${vitals.heartRate} bpm` : '—'}
                </div>
              </div>

              <div className={vitalCardClass}>
                <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                  <span>{isAr ? 'الحرارة' : 'Temperature'}</span>
                  <Thermometer className="h-3.5 w-3.5 text-[#a8324c]" />
                </div>
                <div className="mt-1 text-sm font-black" dir="ltr">
                  {vitals.temperature ? `${vitals.temperature} °C` : '—'}
                </div>
              </div>

              <div className={vitalCardClass}>
                <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                  <span>{isAr ? 'الأكسجة' : 'SpO2'}</span>
                  <Wind className="h-3.5 w-3.5 text-[#a8324c]" />
                </div>
                <div className="mt-1 text-sm font-black" dir="ltr">
                  {vitals.oxygenSaturation ? `${vitals.oxygenSaturation}%` : '—'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
              <div className={vitalCardClass}>
                <div className="text-[11px] font-bold opacity-75">
                  {isAr ? 'الوزن' : 'Weight'}
                </div>
                <div className="mt-1 text-sm font-black">
                  {vitals.weightKg ? `${vitals.weightKg} ${isAr ? 'كغ' : 'kg'}` : '—'}
                </div>
              </div>

              <div className={vitalCardClass}>
                <div className="text-[11px] font-bold opacity-75">
                  {isAr ? 'الطول' : 'Height'}
                </div>
                <div className="mt-1 text-sm font-black">
                  {vitals.heightCm ? `${vitals.heightCm} ${isAr ? 'سم' : 'cm'}` : '—'}
                </div>
              </div>

              <div className={vitalCardClass}>
                <div className="text-[11px] font-bold opacity-75">
                  {isAr ? 'مؤشر الألم' : 'Pain Score'}
                </div>
                <div className="mt-1 text-sm font-black" dir="ltr">
                  {vitals.painScore !== undefined && vitals.painScore !== ''
                    ? `${vitals.painScore} / 10`
                    : '—'}
                </div>
              </div>

              <div className={vitalCardClass}>
                <div className="text-[11px] font-bold opacity-75">
                  {isAr ? 'الحساسية الدوائية' : 'Allergies'}
                </div>
                <div className="mt-1 text-sm font-black">
                  {vitals.allergies || '—'}
                </div>
              </div>
            </div>

            <div className={vitalCardClass}>
              <div className="text-[11px] font-black opacity-80">
                {isAr ? 'ملاحظات التمريض:' : 'Nursing Notes:'}
              </div>
              <div className="mt-1 text-xs font-semibold">
                {vitals.nursingNotes || '—'}
              </div>
            </div>
          </div>
        )}

        {scopedDoctorPatients.length > 0 ? (
          <form onSubmit={onAddVisit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={isAr ? 'اختيار المراجع' : 'Select Patient'}>
                <select
                  value={activePatientId}
                  onChange={(e) => onChangeActivePatientId(e.target.value)}
                  className={inputClasses}
                >
                  {scopedDoctorPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({stageLabels[p.journeyStage][language]})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={isAr ? 'مؤشر أو علامة سريرية' : 'Clinical Marker'}>
                <input
                  type="text"
                  value={visualMarker}
                  onChange={(e) => onChangeVisualMarker(e.target.value)}
                  placeholder={isAr ? 'مثال: متابعة أسبوعية' : 'e.g. Weekly follow-up'}
                  className={inputClasses}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label={isAr ? 'التشخيص الطبي' : 'Diagnosis'}>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => onChangeDiagnosis(e.target.value)}
                  placeholder={isAr ? 'أدخل التشخيص الطبي...' : 'Enter diagnosis...'}
                  className={inputClasses}
                />
              </Field>
              <Field label={isAr ? 'الحالة الصحية الحالية' : 'Current Health Status'}>
                <input
                  type="text"
                  value={healthStatusInput}
                  onChange={(e) => onChangeHealthStatusInput(e.target.value)}
                  placeholder={
                    isAr ? 'مثال: تحسن ملحوظ / مستقرة' : 'e.g. Improving / Stable'
                  }
                  className={inputClasses}
                />
              </Field>
              <Field label={isAr ? 'الدواء الموصوف للمريض' : 'Prescribed Medication'}>
                <input
                  type="text"
                  value={medicationsInput}
                  onChange={(e) => onChangeMedicationsInput(e.target.value)}
                  placeholder={
                    isAr ? 'مثال: أموكسيسيلين 500 ملغ' : 'e.g. Amoxicillin 500mg'
                  }
                  className={inputClasses}
                />
              </Field>
            </div>

            <Field label={isAr ? 'الخطة العلاجية والملاحظات' : 'Treatment Plan & Notes'}>
              <textarea
                rows={2}
                value={visitNotes}
                onChange={(e) => onChangeVisitNotes(e.target.value)}
                placeholder={
                  isAr
                    ? 'اكتب التوصيات أو موعد الجلسة القادمة...'
                    : 'Write recommendations or next session...'
                }
                className={inputClasses}
              />
            </Field>

            <div className={`space-y-3 p-4 ${subCardClasses}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-black ${
                    darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                  }`}
                >
                  {isAr
                    ? 'حقول إضافية للطبيب المختص (اختياري)'
                    : 'Additional Specialist Fields (Optional)'}
                </span>
                <button
                  type="button"
                  onClick={onAddDoctorCustomField}
                  style={primaryBtnStyle}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black hover:brightness-105 transition"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إضافة بند' : 'Add Field'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={docExtraFieldTitle}
                  onChange={(e) => onChangeDocExtraFieldTitle(e.target.value)}
                  placeholder={
                    isAr ? 'عنوان البند (تحاليل / صورة شعاعية)' : 'Field title (Labs / X-Ray)'
                  }
                  className={compactInputClasses}
                />
                <input
                  type="text"
                  value={docExtraFieldValue}
                  onChange={(e) => onChangeDocExtraFieldValue(e.target.value)}
                  placeholder={isAr ? 'أدخل التفاصيل هنا...' : 'Enter custom details...'}
                  className={compactInputClasses}
                />
              </div>

              {doctorCustomEntries.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {doctorCustomEntries.map((item) => (
                    <div
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-[11px] ${
                        darkModeActive
                          ? 'border-[#262626] bg-[#121212] text-white'
                          : 'border-[#e3a7b5] bg-white text-[#3b0814]'
                      }`}
                    >
                      <div>
                        <strong
                          className={darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'}
                        >
                          {item.customTitle}:
                        </strong>{' '}
                        <span>{item.customValue}</span>
                        <span className="mx-1.5 opacity-50">•</span>
                        <span
                          className={`font-semibold ${
                            darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
                          }`}
                        >
                          {item.patientName}
                        </span>
                      </div>
                      <span
                        className={darkModeActive ? 'text-neutral-400' : 'text-neutral-500'}
                      >
                        {item.date}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                style={primaryBtnStyle}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black text-white shadow-xs hover:brightness-105 active:scale-[0.99] transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {isAr
                    ? 'حفظ المعاينة والحالة والدواء'
                    : 'Save Consultation, Status & Medication'}
                </span>
              </button>

              {selectedPatient && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => onSelectPatientReport(selectedPatient.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-black transition ${
                      darkModeActive
                        ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2] hover:bg-[#a8324c]/30'
                        : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222] hover:bg-[#f9dce2]'
                    }`}
                  >
                    <Route className="h-3.5 w-3.5" />
                    <span>
                      {isAr
                        ? `عرض تقرير رحلة (${selectedPatient.fullName})`
                        : `Journey Report (${selectedPatient.fullName})`}
                    </span>
                  </button>
                  <span
                    className={`font-bold ${
                      darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
                    }`}
                  >
                    {isAr ? 'عدد الجلسات:' : 'Sessions:'}{' '}
                    <strong className={darkModeActive ? 'text-white' : 'text-[#3b0814]'}>
                      {getSessionsCount(selectedPatient)}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </form>
        ) : (
          <p
            className={`text-xs font-bold ${
              darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
            }`}
          >
            {isAr
              ? 'لا توجد حالات مسندة لهذا الطبيب حالياً.'
              : 'No patients currently assigned to this doctor.'}
          </p>
        )}

        <form onSubmit={handleSaveFollowUp} className={`mt-6 space-y-3 p-4 sm:p-5 ${subCardClasses}`}>
          <div className="flex items-center gap-2">
            <CalendarCheck
              className={`h-4 w-4 ${darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'}`}
            />
            <h3 className="text-sm font-black">
              {isAr
                ? 'جدولة المتابعة بعد الزيارة (Backend Visit Follow-Up)'
                : 'Post-Visit Follow-Up Scheduling'}
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={followUpVisitId}
              onChange={(e) => setFollowUpVisitId(e.target.value)}
              placeholder={isAr ? 'معرف الزيارة (Visit UUID)' : 'Visit UUID'}
              className={compactInputClasses}
            />
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className={compactInputClasses}
            />
            <input
              type="text"
              value={postVisitNotes}
              onChange={(e) => setPostVisitNotes(e.target.value)}
              placeholder={isAr ? 'ملاحظات المتابعة...' : 'Post-visit notes...'}
              className={compactInputClasses}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={followUpBusy || !followUpVisitId.trim()}
              style={primaryBtnStyle}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-black text-white disabled:opacity-50 hover:brightness-105 transition"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>
                {followUpBusy
                  ? isAr
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : isAr
                  ? 'حفظ موعد المتابعة'
                  : 'Save Follow-Up'}
              </span>
            </button>
            {followUpMessage && <span className="text-xs font-bold">{followUpMessage}</span>}
          </div>
        </form>

        <div className={`mt-6 space-y-4 p-4 sm:p-5 text-xs ${subCardClasses}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Receipt
                className={`h-4 w-4 ${darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'}`}
              />
              <h3
                className={`text-sm font-black ${
                  darkModeActive ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
                }`}
              >
                {isAr
                  ? 'كشف مدفوعات المريض (من الحجز حتى الشفاء)'
                  : 'Patient Payment History (Booking to Recovery)'}
              </h3>
            </div>
            {activeLedgerPatientGroup && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintDoctorPatientStatement}
                  style={primaryBtnStyle}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black hover:brightness-105 transition"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isAr ? 'طباعة الكشف' : 'Print Statement'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLedgerPatientKey(null)}
                  className="rounded-lg border border-[#d89aa8] px-2.5 py-1.5 text-[11px] font-black dark:border-[#262626]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <Search
              className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 ${
                isAr ? 'right-3' : 'left-3'
              } ${darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'}`}
            />
            <input
              type="text"
              value={ledgerLookupQuery}
              onChange={(e) => setLedgerLookupQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث باسم المريض لعرض جميع الدفعات التي دفعها...'
                  : 'Search patient name to view all payments...'
              }
              className={`${compactInputClasses} ${isAr ? 'pr-9' : 'pl-9'}`}
            />
          </div>

          {matchingLedgerPatients.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {matchingLedgerPatients.map((grp) => {
                const isActive = activeLedgerPatientGroup?.key === grp.key;
                return (
                  <button
                    key={grp.key}
                    type="button"
                    onClick={() => setSelectedLedgerPatientKey(grp.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black transition ${
                      isActive
                        ? 'border-[#7f1d32] bg-[#7f1d32] text-white'
                        : darkModeActive
                        ? 'border-[#d89aa8]/35 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                        : 'border-[#d89aa8] bg-white text-[#4a0e1c] hover:bg-[#fdf2f4]'
                    }`}
                  >
                    <span>{grp.displayName}</span>
                    <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">
                      {grp.entries.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeLedgerPatientGroup ? (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div
                  className={`rounded-xl border p-3 ${
                    darkModeActive
                      ? 'border-[#262626] bg-[#121212]'
                      : 'border-[#e3a7b5] bg-white'
                  }`}
                >
                  <div className="text-[11px] font-bold opacity-75">
                    {isAr ? 'إجمالي SYP' : 'Total SYP'}
                  </div>
                  <div
                    className={`mt-1 text-sm font-black ${
                      darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  >
                    {activeLedgerPatientGroup.totalSypIn} {currencyLabel('SYP')}
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    darkModeActive
                      ? 'border-[#262626] bg-[#121212]'
                      : 'border-[#e3a7b5] bg-white'
                  }`}
                >
                  <div className="text-[11px] font-bold opacity-75">
                    {isAr ? 'إجمالي USD' : 'Total USD'}
                  </div>
                  <div
                    className={`mt-1 text-sm font-black ${
                      darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  >
                    {activeLedgerPatientGroup.totalUsdIn} {currencyLabel('USD')}
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    darkModeActive
                      ? 'border-[#262626] bg-[#121212]'
                      : 'border-[#e3a7b5] bg-white'
                  }`}
                >
                  <div className="text-[11px] font-bold opacity-75">
                    {isAr ? 'عدد الدفعات' : 'Payments Count'}
                  </div>
                  <div className="mt-1 text-sm font-black">
                    {activeLedgerPatientGroup.entries.length}
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    darkModeActive
                      ? 'border-[#262626] bg-[#121212]'
                      : 'border-[#e3a7b5] bg-white'
                  }`}
                >
                  <div className="text-[11px] font-bold opacity-75">
                    {isAr ? 'الفترة الزمنية' : 'Timeline'}
                  </div>
                  <div className="mt-1 text-[11px] font-black">
                    {activeLedgerPatientGroup.firstDate || '-'} →{' '}
                    {activeLedgerPatientGroup.lastDate || '-'}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {activeLedgerPatientGroup.entries.map((rec, i) => {
                  const isSyp = isShamCashOrSypRecord(rec);
                  const isExpense = rec.type === 'OPERATIONAL_EXPENSE';
                  return (
                    <div
                      key={rec.id || `${activeLedgerPatientGroup.key}-${i}`}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                        darkModeActive
                          ? 'border-[#262626] bg-[#121212]'
                          : 'border-[#e3a7b5] bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-black ${
                            darkModeActive
                              ? 'bg-[#a8324c]/25 text-[#f9dce2]'
                              : 'bg-[#fdf2f4] text-[#7f1d32]'
                          }`}
                        >
                          {i + 1}
                        </span>
                        <div>
                          <div className="font-black">{rec.patientName}</div>
                          <div className="text-[11px] opacity-80">
                            {rec.date || '-'} • {rec.specialtyName}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`font-black ${
                          isExpense
                            ? darkModeActive
                              ? 'text-rose-300'
                              : 'text-rose-700'
                            : darkModeActive
                            ? 'text-[#e3a7b5]'
                            : 'text-[#7f1d32]'
                        }`}
                      >
                        {isExpense ? '-' : '+'}
                        {rec.amount} {currencyLabel(isSyp ? 'SYP' : 'USD')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-[11px] font-semibold opacity-75">
              {isAr
                ? 'اختر اسم مريض من الاقتراحات أو اكتب اسمه في حقل البحث لعرض رحلة مدفوعاته.'
                : 'Select a patient chip or type a name to inspect their payment timeline.'}
            </div>
          )}
        </div>

        <div className={`mt-6 space-y-4 p-4 sm:p-5 ${subCardClasses}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet
                className={`h-4 w-4 ${
                  darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                }`}
              />
              <h3 className="text-sm font-black">
                {isAr
                  ? `القائمة المالية للطبيب (${doctorDisplayName}) — مرتبطة بقوائم الإدارة`
                  : `Doctor Financial Ledger (${doctorDisplayName}) — Synced with Admin`}
              </h3>
            </div>
            <span
              className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-black ${
                darkModeActive
                  ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                  : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222]'
              }`}
            >
              {isAr
                ? `عدد الحركات: ${doctorPortalSummary.entries.length}`
                : `Entries: ${doctorPortalSummary.entries.length}`}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SummaryBox
              title={isAr ? 'إجمالي الإيرادات' : 'Total Income'}
              value={`+${doctorPortalSummary.income}`}
              tone="income"
              isDark={darkModeActive}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <SummaryBox
              title={isAr ? 'إجمالي التكاليف' : 'Total Costs'}
              value={`-${doctorPortalSummary.costs}`}
              tone="expense"
              isDark={darkModeActive}
              icon={<TrendingDown className="h-4 w-4" />}
            />
            <SummaryBox
              title={isAr ? 'صافي الربح' : 'Net Profit'}
              value={doctorPortalSummary.net}
              tone="net"
              isDark={darkModeActive}
              icon={<DollarSign className="h-4 w-4" />}
            />
          </div>

          <form
            onSubmit={onDoctorAddFinancial}
            className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-6"
          >
            <input
              type="number"
              min="1"
              step="any"
              required
              value={docFinAmount}
              onChange={(e) => onChangeDocFinAmount(e.target.value)}
              placeholder={isAr ? 'المبلغ المؤخوذ من المريض' : 'Amount collected'}
              className={compactInputClasses}
            />
            <input
              type="text"
              required
              value={docFinStatement}
              onChange={(e) => onChangeDocFinStatement(e.target.value)}
              placeholder={isAr ? 'البيان (أجور معاينة / علاج)' : 'Statement / Details'}
              className={compactInputClasses}
            />
            <input
              type="date"
              required
              value={docFinDate}
              onChange={(e) => onChangeDocFinDate(e.target.value)}
              className={compactInputClasses}
            />
            <select
              value={docFinCurrency}
              onChange={(e) => onChangeDocFinCurrency(e.target.value as 'SYP' | 'USD')}
              className={compactInputClasses}
            >
              <option value="SYP">{isAr ? 'ليرة سورية (SYP)' : 'SYP'}</option>
              <option value="USD">{isAr ? 'دولار ($)' : 'USD ($)'}</option>
            </select>
            <select
              value={docFinType}
              onChange={(e) =>
                onChangeDocFinType(
                  e.target.value as
                    | 'CONSULTATION_INCOME'
                    | 'PROCEDURE_INCOME'
                    | 'OPERATIONAL_EXPENSE'
                )
              }
              className={compactInputClasses}
            >
              <option value="CONSULTATION_INCOME">
                {isAr ? 'إيراد معاينة' : 'Consultation'}
              </option>
              <option value="PROCEDURE_INCOME">
                {isAr ? 'إيراد إجراء' : 'Procedure'}
              </option>
              <option value="OPERATIONAL_EXPENSE">
                {isAr ? 'مصروف / تكلفة' : 'Expense'}
              </option>
            </select>
            <button
              type="submit"
              style={primaryBtnStyle}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-black text-white hover:brightness-105 transition"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>{isAr ? 'إضافة للقائمة' : 'Add Entry'}</span>
            </button>
          </form>

          <div className="max-h-64 space-y-2 overflow-y-auto text-xs">
            {doctorPortalSummary.entries.length > 0 ? (
              doctorPortalSummary.entries.map((entry, idx) => {
                const isSyp = isShamCashOrSypRecord(entry);
                const isExpense = entry.type === 'OPERATIONAL_EXPENSE';
                const isEditingThis = Boolean(entry.id && editingFinId === entry.id);

                return (
                  <div
                    key={entry.id || idx}
                    className={`rounded-xl border px-3.5 py-2.5 ${
                      darkModeActive
                        ? 'border-[#262626] bg-[#121212] text-white'
                        : 'border-[#e3a7b5] bg-white text-[#3b0814]'
                    }`}
                  >
                    {isEditingThis && entry.id ? (
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          value={editFinStatement}
                          onChange={(e) => onChangeEditFinStatement(e.target.value)}
                          className={compactInputClasses}
                        />
                        <input
                          type="number"
                          step="any"
                          value={editFinAmount}
                          onChange={(e) => onChangeEditFinAmount(e.target.value)}
                          className={compactInputClasses}
                        />
                        <input
                          type="date"
                          value={editFinDate}
                          onChange={(e) => onChangeEditFinDate(e.target.value)}
                          className={compactInputClasses}
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSaveEditingFinancial(entry.id!)}
                            style={primaryBtnStyle}
                            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black hover:brightness-105 transition"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>{isAr ? 'حفظ' : 'Save'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={onCancelEditingFinancial}
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-black transition ${
                              darkModeActive
                                ? 'border-[#262626] text-neutral-200 hover:bg-[#240b12]'
                                : 'border-[#d89aa8] text-[#4a0e1c] hover:bg-[#fdf2f4]'
                            }`}
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-black">{entry.patientName}</span>
                          {entry.date && (
                            <span
                              className={`mx-2 text-[11px] font-semibold ${
                                darkModeActive ? 'text-neutral-400' : 'text-neutral-500'
                              }`}
                            >
                              {entry.date}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-black ${
                              isExpense
                                ? darkModeActive
                                  ? 'text-rose-300'
                                  : 'text-rose-700'
                                : darkModeActive
                                ? 'text-[#e3a7b5]'
                                : 'text-[#7f1d32]'
                            }`}
                          >
                            {isExpense ? '-' : '+'}
                            {entry.amount} {currencyLabel(isSyp ? 'SYP' : 'USD')}
                          </span>
                          {entry.id && (
                            <button
                              type="button"
                              onClick={() => onStartEditingFinancial(entry)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
                                darkModeActive
                                  ? 'border-[#d89aa8]/45 text-[#f9dce2] hover:bg-[#240b12]'
                                  : 'border-[#d89aa8] text-[#4a0e1c] hover:bg-[#fdf2f4]'
                              }`}
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>{isAr ? 'تعديل' : 'Edit'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div
                className={`rounded-xl border border-dashed p-4 text-center font-bold ${
                  darkModeActive
                    ? 'border-[#262626] text-neutral-400'
                    : 'border-[#d89aa8] text-[#5c1222]'
                }`}
              >
                {isAr
                  ? 'لا توجد حركات مالية مسجلة بعد. أضف مبلغاً من النموذج أعلاه ليظهر هنا وفي قوائم الإدارة مباشرة.'
                  : 'No financial entries yet. Add an amount above to sync here and with Admin.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
