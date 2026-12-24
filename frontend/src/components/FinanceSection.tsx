import React, { useEffect, useMemo, useState } from 'react';
import { Wallet, Calendar, Download, Search, Printer, X, Receipt, Stethoscope } from 'lucide-react';

export interface FinanceDoctorOption {
  id: string;
  name: { ar: string; en: string };
}

export interface FinanceDoctorSummaryRow {
  doctorId: string;
  doctorName: string;
  income: number;
  costs: number;
  net: number;
}

export interface FinanceLedgerEntry {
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

export interface FinanceSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  cardClasses: string;
  subCardClasses: string;
  compactInputClasses: string;
  currencyLabel: (curr: 'SYP' | 'USD') => string;
  reportMonth?: string;
  onChangeReportMonth?: (val: string) => void;
  onDownloadAdminMonthlyReport?: () => void;
  totalIncome?: number;
  totalExpenses?: number;
  totalSypConfirmed?: number;
  byDoctor?: FinanceDoctorSummaryRow[];
  netCenterProfit?: number;
  activeDoctors?: FinanceDoctorOption[];
  finDoctorId: string;
  onChangeFinDoctorId: (id: string) => void;
  finPatient: string;
  onChangeFinPatient: (val: string) => void;
  finAmount: string;
  onChangeFinAmount: (val: string) => void;
  finCurrency: 'SYP' | 'USD';
  onChangeFinCurrency: (curr: 'SYP' | 'USD') => void;
  finType: 'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE';
  onChangeFinType: (
    val: 'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE'
  ) => void;
  onAddFinancial: (e: React.FormEvent) => void;
  allFinancialEntries?: FinanceLedgerEntry[];
  isShamCashOrSypRecord?: (entry: FinanceLedgerEntry) => boolean;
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

const defaultIsShamCashOrSyp = (entry: FinanceLedgerEntry) =>
  String(entry.specialtyName || '').toLowerCase().includes('sham') ||
  String(entry.patientName || '').includes('شام');

export const FinanceSection: React.FC<FinanceSectionProps> = ({
  language,
  isDark,
  cardClasses,
  subCardClasses,
  compactInputClasses,
  currencyLabel,
  reportMonth,
  onChangeReportMonth,
  onDownloadAdminMonthlyReport,
  totalIncome,
  totalExpenses,
  totalSypConfirmed,
  byDoctor,
  netCenterProfit,
  activeDoctors,
  finDoctorId,
  onChangeFinDoctorId,
  finPatient,
  onChangeFinPatient,
  finAmount,
  onChangeFinAmount,
  finCurrency,
  onChangeFinCurrency,
  finType,
  onChangeFinType,
  onAddFinancial,
  allFinancialEntries,
  isShamCashOrSypRecord,
}) => {
  const isAr = language === 'ar';
  const safeEntries = Array.isArray(allFinancialEntries) ? allFinancialEntries : [];
  const safeDoctors = Array.isArray(activeDoctors) ? activeDoctors : [];
  const checkSyp = isShamCashOrSypRecord || defaultIsShamCashOrSyp;

  const computedTotals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let sypConfirmed = 0;

    safeEntries.forEach((entry) => {
      const amt = Number(entry.amount) || 0;
      const isSyp = checkSyp(entry);
      const isExpense = entry.type === 'OPERATIONAL_EXPENSE';
      if (isExpense) {
        expenses += amt;
      } else {
        income += amt;
        if (isSyp) sypConfirmed += amt;
      }
    });

    return {
      income,
      expenses,
      sypConfirmed,
      net: income - expenses,
    };
  }, [safeEntries, checkSyp]);

  const resolvedTotalIncome = totalIncome ?? computedTotals.income;
  const resolvedTotalExpenses = totalExpenses ?? computedTotals.expenses;
  const resolvedTotalSypConfirmed = totalSypConfirmed ?? computedTotals.sypConfirmed;
  const resolvedNetCenterProfit = netCenterProfit ?? computedTotals.net;

  const resolvedByDoctor: FinanceDoctorSummaryRow[] = useMemo(() => {
    if (Array.isArray(byDoctor)) return byDoctor;

    const map = new Map<string, FinanceDoctorSummaryRow>();
    safeDoctors.forEach((d) => {
      map.set(d.id, {
        doctorId: d.id,
        doctorName: d.name[language] || d.name.ar || d.name.en || d.id,
        income: 0,
        costs: 0,
        net: 0,
      });
    });

    safeEntries.forEach((entry) => {
      const docId = entry.doctorId || 'general';
      const docName =
        (entry.doctorName || '').trim() ||
        map.get(docId)?.doctorName ||
        (isAr ? 'عام للمركز' : 'General Center');
      const row = map.get(docId) || {
        doctorId: docId,
        doctorName: docName,
        income: 0,
        costs: 0,
        net: 0,
      };
      const amt = Number(entry.amount) || 0;
      if (entry.type === 'OPERATIONAL_EXPENSE') {
        row.costs += amt;
      } else {
        row.income += amt;
      }
      row.net = row.income - row.costs;
      map.set(docId, row);
    });

    return Array.from(map.values());
  }, [byDoctor, safeDoctors, safeEntries, language, isAr]);

  const darkModeActive =
    typeof isDark === 'boolean'
      ? isDark
      : cardClasses.includes('bg-slate-900') ||
        cardClasses.includes('bg-[#121212]') ||
        cardClasses.includes('dark') ||
        subCardClasses.includes('bg-slate-800') ||
        subCardClasses.includes('bg-[#171717]');

  const bannerStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(90deg, #121212 0%, #240b12 55%, #3b0814 100%)',
        color: '#ffffff',
      }
    : {
        background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 52%, #a8324c 100%)',
        color: '#ffffff',
      };

  const [lookupQuery, setLookupQuery] = useState('');
  const [selectedPatientKey, setSelectedPatientKey] = useState<string | null>(null);

  const doctorNameById = useMemo(() => {
    const map = new Map<string, string>();
    safeDoctors.forEach((doc) => {
      map.set(doc.id, doc.name[language] || doc.name.ar || doc.name.en || doc.id);
    });
    return map;
  }, [safeDoctors, language]);

  const patientGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        displayName: string;
        entries: FinanceLedgerEntry[];
        totalSypIn: number;
        totalUsdIn: number;
        totalExpense: number;
        firstDate?: string;
        lastDate?: string;
        doctorsList: string[];
        specialtiesList: string[];
        hasMultipleSpecialties: boolean;
      }
    >();

    safeEntries.forEach((entry) => {
      const rawName = (entry.patientName || '').trim();
      const baseName = rawName.split('—')[0].trim() || rawName;
      const key = normalizeArabicName(baseName || rawName) || 'unknown';
      const isSyp = checkSyp(entry);
      const isExpense = entry.type === 'OPERATIONAL_EXPENSE';
      const resolvedDoctorName =
        (entry.doctorName || '').trim() ||
        (entry.doctorId ? doctorNameById.get(entry.doctorId) || '' : '');
      const resolvedSpecialtyName = (entry.specialtyName || '').trim();

      const current = map.get(key) || {
        key,
        displayName: baseName || rawName || (isAr ? 'مريض غير مسمى' : 'Unnamed Patient'),
        entries: [],
        totalSypIn: 0,
        totalUsdIn: 0,
        totalExpense: 0,
        firstDate: entry.date,
        lastDate: entry.date,
        doctorsList: [],
        specialtiesList: [],
        hasMultipleSpecialties: false,
      };

      current.entries.push(entry);
      if (isExpense) {
        current.totalExpense += Number(entry.amount) || 0;
      } else if (isSyp) {
        current.totalSypIn += Number(entry.amount) || 0;
      } else {
        current.totalUsdIn += Number(entry.amount) || 0;
      }

      if (resolvedDoctorName) {
        const existsDoc = current.doctorsList.some(
          (d) => normalizeArabicName(d) === normalizeArabicName(resolvedDoctorName)
        );
        if (!existsDoc) current.doctorsList.push(resolvedDoctorName);
      }

      if (resolvedSpecialtyName) {
        const existsSpec = current.specialtiesList.some(
          (s) => normalizeArabicName(s) === normalizeArabicName(resolvedSpecialtyName)
        );
        if (!existsSpec) current.specialtiesList.push(resolvedSpecialtyName);
      }

      current.hasMultipleSpecialties = current.specialtiesList.length > 1;

      if (entry.date) {
        if (!current.firstDate || entry.date < current.firstDate) current.firstDate = entry.date;
        if (!current.lastDate || entry.date > current.lastDate) current.lastDate = entry.date;
      }

      map.set(key, current);
    });

    return Array.from(map.values()).sort((a, b) => b.entries.length - a.entries.length);
  }, [safeEntries, checkSyp, doctorNameById, isAr]);

  const matchingPatients = useMemo(() => {
    const q = normalizeArabicName(lookupQuery);
    if (!q) return patientGroups.slice(0, 8);
    return patientGroups.filter(
      (g) =>
        normalizeArabicName(g.displayName).includes(q) ||
        g.doctorsList.some((d) => normalizeArabicName(d).includes(q)) ||
        g.specialtiesList.some((s) => normalizeArabicName(s).includes(q)) ||
        g.entries.some((e) => normalizeArabicName(e.patientName || '').includes(q))
    );
  }, [patientGroups, lookupQuery]);

  useEffect(() => {
    if (!lookupQuery.trim()) return;
    if (matchingPatients.length === 1) {
      setSelectedPatientKey(matchingPatients[0].key);
    }
  }, [lookupQuery, matchingPatients]);

  const activePatientGroup = useMemo(() => {
    if (!selectedPatientKey) return null;
    return patientGroups.find((g) => g.key === selectedPatientKey) || null;
  }, [patientGroups, selectedPatientKey]);

  const handlePrintPatientStatement = () => {
    if (!activePatientGroup) return;
    const win = window.open('', '_blank', 'width=720,height=560');
    if (!win) return;

    const rowsHtml = activePatientGroup.entries
      .map((rec) => {
        const isSyp = checkSyp(rec);
        const isExpense = rec.type === 'OPERATIONAL_EXPENSE';
        const docText =
          (rec.doctorName || '').trim() ||
          (rec.doctorId ? doctorNameById.get(rec.doctorId) || '-' : '-');
        return `
          <tr>
            <td>${escapeHtml(rec.date || '-')}</td>
            <td>${escapeHtml(rec.patientName || '-')}</td>
            <td>${escapeHtml(rec.specialtyName || '-')}</td>
            <td>${escapeHtml(docText)}</td>
            <td style="font-weight:bold;color:${isExpense ? '#b91c1c' : '#7f1d32'}">
              ${isExpense ? '-' : '+'}${escapeHtml(String(rec.amount))} ${escapeHtml(
          currencyLabel(isSyp ? 'SYP' : 'USD')
        )}
            </td>
          </tr>
        `;
      })
      .join('');

    const doctorsSummary =
      activePatientGroup.doctorsList.length > 0
        ? activePatientGroup.doctorsList.join(' ، ')
        : '-';
    const specialtiesSummary =
      activePatientGroup.specialtiesList.length > 0
        ? activePatientGroup.specialtiesList.join(' ، ')
        : '-';

    win.document.write(`
      <html dir="${isAr ? 'rtl' : 'ltr'}" lang="${language}">
        <head>
          <meta charset="utf-8" />
          <title>${isAr ? 'كشف مدفوعات مراجع' : 'Patient Statement'}</title>
          <style>
            body{font-family:Tahoma,Arial,sans-serif;padding:24px;background:#fdf2f4;color:#2a0810}
            .box{max-width:680px;margin:0 auto;background:#fff;border:2px solid #7f1d32;border-radius:14px;padding:20px}
            h2{margin:0 0 6px;color:#4a0e1c}
            .meta{margin:6px 0;font-size:13px}
            .warn{margin:8px 0;padding:8px 12px;border-radius:8px;background:#fff1f2;border:1px solid #fda4af;color:#9f1239;font-size:12px;font-weight:bold}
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
            <div class="meta"><strong>${isAr ? 'الاسم:' : 'Patient:'}</strong> ${escapeHtml(
      activePatientGroup.displayName
    )}</div>
            <div class="meta"><strong>${isAr ? 'الأطباء المختصون:' : 'Doctors:'}</strong> ${escapeHtml(
      doctorsSummary
    )}</div>
            <div class="meta"><strong>${isAr ? 'الاختصاصات:' : 'Specialties:'}</strong> ${escapeHtml(
      specialtiesSummary
    )}</div>
            ${
              activePatientGroup.hasMultipleSpecialties
                ? `<div class="warn">${
                    isAr
                      ? `تنبيه: المراجع يخضع لأكثر من اختصاص في نفس الوقت (${activePatientGroup.specialtiesList.length} اختصاصات).`
                      : `Notice: Patient is undergoing multiple specialties simultaneously (${activePatientGroup.specialtiesList.length}).`
                  }</div>`
                : ''
            }
            <div class="summary">
              <div class="pill">${isAr ? 'عدد الدفعات:' : 'Payments:'} ${
      activePatientGroup.entries.length
    }</div>
              <div class="pill">${isAr ? 'إجمالي SYP:' : 'Total SYP:'} ${
      activePatientGroup.totalSypIn
    } ${escapeHtml(currencyLabel('SYP'))}</div>
              <div class="pill">${isAr ? 'إجمالي USD:' : 'Total USD:'} ${
      activePatientGroup.totalUsdIn
    } ${escapeHtml(currencyLabel('USD'))}</div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>${isAr ? 'التاريخ' : 'Date'}</th>
                  <th>${isAr ? 'البيان' : 'Entry'}</th>
                  <th>${isAr ? 'الاختصاص' : 'Specialty'}</th>
                  <th>${isAr ? 'الطبيب' : 'Doctor'}</th>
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

  return (
    <section className={`overflow-hidden ${cardClasses}`}>
      <div
        style={bannerStyle}
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-6 ${
          darkModeActive ? 'border-[#d89aa8]/35' : 'border-[#d89aa8]/70'
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              darkModeActive
                ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                : 'border-white/35 bg-white/15 text-white'
            }`}
          >
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">
              {isAr
                ? 'الإدارة المالية وتجميع بيانات الأطباء وسجل الدفعات'
                : 'Financial Management, Doctor Rollup & Ledger'}
            </h2>
            <p
              className={`mt-0.5 text-[11px] font-semibold ${
                darkModeActive ? 'text-[#f9dce2]' : 'text-[#fdf2f4]'
              }`}
            >
              {isAr
                ? 'تجميع إيرادات وتكاليف كل طبيب على حدة ثم عرض المجموع الكلي للمركز'
                : 'Per-doctor financial rollup consolidated into center-wide totals'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reportMonth !== undefined && onChangeReportMonth && (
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
          )}
          {onDownloadAdminMonthlyReport && (
            <button
              type="button"
              onClick={onDownloadAdminMonthlyReport}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition hover:brightness-105 ${
                darkModeActive
                  ? 'border border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                  : 'bg-white text-[#4a0e1c] shadow-2xs hover:bg-[#fdf2f4]'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {isAr
                  ? 'تحميل تقرير المدير الشهري (PDF)'
                  : 'Download Admin Monthly PDF'}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className={`p-4 ${subCardClasses}`}>
            <div
              className={`text-xs font-extrabold ${
                darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
              }`}
            >
              {isAr ? 'إجمالي الإيرادات' : 'Total Income'}
            </div>
            <div
              className={`mt-1.5 text-xl font-black tracking-tight ${
                darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
              }`}
            >
              {resolvedTotalIncome} {currencyLabel('USD')}
            </div>
          </div>
          <div className={`p-4 ${subCardClasses}`}>
            <div
              className={`text-xs font-extrabold ${
                darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
              }`}
            >
              {isAr ? 'إجمالي المصروفات' : 'Total Expenses'}
            </div>
            <div
              className={`mt-1.5 text-xl font-black tracking-tight ${
                darkModeActive ? 'text-rose-300' : 'text-rose-700'
              }`}
            >
              {resolvedTotalExpenses} {currencyLabel('USD')}
            </div>
          </div>
          <div className={`p-4 ${subCardClasses}`}>
            <div
              className={`text-xs font-extrabold ${
                darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
              }`}
            >
              {isAr ? 'دفعات شام كاش المؤكدة' : 'Verified ShamCash'}
            </div>
            <div
              className={`mt-1.5 text-xl font-black tracking-tight ${
                darkModeActive ? 'text-[#f9dce2]' : 'text-[#4a0e1c]'
              }`}
            >
              {resolvedTotalSypConfirmed} {currencyLabel('SYP')}
            </div>
          </div>
        </div>

        <div className={`mb-6 space-y-4 p-4 sm:p-5 text-xs ${subCardClasses}`}>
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
            {activePatientGroup && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPatientStatement}
                  style={primaryBtnStyle}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black hover:brightness-105 transition"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isAr ? 'طباعة الكشف' : 'Print Statement'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPatientKey(null)}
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
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث باسم المريض، اسم الدكتور المختص، أو الاختصاص...'
                  : 'Search by patient name, specialist doctor, or specialty...'
              }
              className={`${compactInputClasses} ${isAr ? 'pr-9' : 'pl-9'}`}
            />
          </div>

          {matchingPatients.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {matchingPatients.map((grp) => {
                const isActive = activePatientGroup?.key === grp.key;
                return (
                  <button
                    key={grp.key}
                    type="button"
                    onClick={() => setSelectedPatientKey(grp.key)}
                    className={`inline-flex flex-wrap items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black transition ${
                      isActive
                        ? 'border-[#7f1d32] bg-[#7f1d32] text-white'
                        : darkModeActive
                        ? 'border-[#d89aa8]/35 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                        : 'border-[#d89aa8] bg-white text-[#4a0e1c] hover:bg-[#fdf2f4]'
                    }`}
                  >
                    <span>{grp.displayName}</span>
                    {grp.doctorsList.length > 0 && (
                      <span
                        className={`text-[10px] font-bold ${
                          isActive ? 'text-white/90' : 'opacity-80'
                        }`}
                      >
                        • {grp.doctorsList.join(' / ')}
                      </span>
                    )}
                    {grp.hasMultipleSpecialties && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                          isActive
                            ? 'bg-amber-300 text-[#3b0814]'
                            : darkModeActive
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isAr
                          ? `متعدد الاختصاصات (${grp.specialtiesList.length})`
                          : `Multi-Specialty (${grp.specialtiesList.length})`}
                      </span>
                    )}
                    <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">
                      {grp.entries.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activePatientGroup ? (
            <div className="space-y-3 pt-1">
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                  darkModeActive
                    ? 'border-[#262626] bg-[#121212]'
                    : 'border-[#e3a7b5] bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Stethoscope
                    className={`h-4 w-4 ${
                      darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  />
                  <span className="font-black">
                    {isAr ? 'الدكتور المختص:' : 'Specialist Doctor:'}
                  </span>
                  <span className="font-bold">
                    {activePatientGroup.doctorsList.length > 0
                      ? activePatientGroup.doctorsList.join(' ، ')
                      : isAr
                      ? 'غير محدد'
                      : 'Unassigned'}
                  </span>
                </div>

                {activePatientGroup.hasMultipleSpecialties && (
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                      darkModeActive
                        ? 'border-amber-400/50 bg-amber-950/60 text-amber-200'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {isAr
                      ? `يخضع لـ ${activePatientGroup.specialtiesList.length} اختصاصات في نفس الوقت: ${activePatientGroup.specialtiesList.join(' ، ')}`
                      : `Concurrent specialties (${activePatientGroup.specialtiesList.length}): ${activePatientGroup.specialtiesList.join(', ')}`}
                  </span>
                )}
              </div>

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
                    {activePatientGroup.totalSypIn} {currencyLabel('SYP')}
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
                    {activePatientGroup.totalUsdIn} {currencyLabel('USD')}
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
                    {activePatientGroup.entries.length}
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
                    {activePatientGroup.firstDate || '-'} → {activePatientGroup.lastDate || '-'}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {activePatientGroup.entries.map((rec, i) => {
                  const isSyp = checkSyp(rec);
                  const isExpense = rec.type === 'OPERATIONAL_EXPENSE';
                  const docLabel =
                    (rec.doctorName || '').trim() ||
                    (rec.doctorId ? doctorNameById.get(rec.doctorId) || '' : '');
                  return (
                    <div
                      key={rec.id || `${activePatientGroup.key}-${i}`}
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
                            {docLabel ? ` • ${docLabel}` : ''}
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
                ? 'اختر اسم مريض من الاقتراحات أو ابحث بالاسم أو الدكتور المختص لعرض رحلة مدفوعاته وحالة تعدد الاختصاصات.'
                : 'Select a patient chip or search by name or specialist doctor to view payments and multi-specialty status.'}
            </div>
          )}
        </div>

        <div className="mb-6 space-y-3">
          <h3
            className={`text-xs font-black tracking-wide ${
              darkModeActive ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
            }`}
          >
            {isAr ? 'الملخص المالي المجمّع حسب الطبيب' : 'Consolidated Summary by Doctor'}
          </h3>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {resolvedByDoctor.map((row) => (
              <div
                key={row.doctorId}
                className={`p-4 text-xs transition hover:border-[#7f1d32] ${subCardClasses}`}
              >
                <div className="text-sm font-black">{row.doctorName}</div>
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex justify-between">
                    <span
                      className={`font-bold ${
                        darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
                      }`}
                    >
                      {isAr ? 'الإيرادات:' : 'Income:'}
                    </span>
                    <span
                      className={`font-black ${
                        darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                      }`}
                    >
                      {row.income}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span
                      className={`font-bold ${
                        darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
                      }`}
                    >
                      {isAr ? 'التكاليف:' : 'Costs:'}
                    </span>
                    <span
                      className={`font-black ${
                        darkModeActive ? 'text-rose-300' : 'text-rose-700'
                      }`}
                    >
                      {row.costs}
                    </span>
                  </div>
                  <div
                    className={`flex justify-between border-t pt-1.5 ${
                      darkModeActive ? 'border-[#262626]' : 'border-[#e3a7b5]'
                    }`}
                  >
                    <span className="font-black">{isAr ? 'الصافي:' : 'Net:'}</span>
                    <span
                      className={`font-black ${
                        darkModeActive ? 'text-[#f9dce2]' : 'text-[#4a0e1c]'
                      }`}
                    >
                      {row.net}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className={`p-4 text-xs font-black ${subCardClasses}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {isAr
                  ? 'المجموع الكلي للمركز (جميع الأطباء والعمليات):'
                  : 'Grand Center Total (All Doctors & Operations):'}
              </span>
              <span
                className={`text-sm font-black ${
                  darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                }`}
              >
                {isAr ? 'الصافي الإجمالي:' : 'Total Net:'} {resolvedNetCenterProfit}
              </span>
            </div>
          </div>
        </div>

        <form
          onSubmit={onAddFinancial}
          className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <select
            value={finDoctorId}
            onChange={(e) => onChangeFinDoctorId(e.target.value)}
            className={compactInputClasses}
          >
            <option value="">
              {isAr ? 'عام للمركز (بدون طبيب)' : 'General Center (No Doctor)'}
            </option>
            {safeDoctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name[language]}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={finPatient}
            onChange={(e) => onChangeFinPatient(e.target.value)}
            placeholder={isAr ? 'البيان أو اسم المريض' : 'Description / Patient'}
            className={compactInputClasses}
          />

          <input
            type="number"
            required
            value={finAmount}
            onChange={(e) => onChangeFinAmount(e.target.value)}
            placeholder={isAr ? 'المبلغ' : 'Amount'}
            className={compactInputClasses}
          />

          <select
            value={finCurrency}
            onChange={(e) => onChangeFinCurrency(e.target.value as 'SYP' | 'USD')}
            className={compactInputClasses}
          >
            <option value="SYP">{isAr ? 'ليرة سورية (SYP)' : 'SYP'}</option>
            <option value="USD">{isAr ? 'دولار ($)' : 'USD ($)'}</option>
          </select>

          <div className="flex gap-2">
            <select
              value={finType}
              onChange={(e) =>
                onChangeFinType(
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
                {isAr ? 'مصروف / تكلفة' : 'Expense / Cost'}
              </option>
            </select>
            <button
              type="submit"
              style={primaryBtnStyle}
              className="shrink-0 rounded-lg px-4 py-2 text-xs font-black text-white shadow-xs hover:brightness-105 transition"
            >
              {isAr ? 'إضافة' : 'Add'}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {safeEntries.map((rec, idx) => {
            const isSyp = checkSyp(rec);
            const isExpense = rec.type === 'OPERATIONAL_EXPENSE';
            return (
              <div
                key={rec.id || idx}
                className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs transition hover:border-[#7f1d32] ${subCardClasses}`}
              >
                <div>
                  <span className="font-black">{rec.patientName}</span>
                  {rec.date && (
                    <>
                      <span className="mx-2 opacity-50">•</span>
                      <span
                        className={`font-semibold ${
                          darkModeActive ? 'text-neutral-400' : 'text-neutral-500'
                        }`}
                      >
                        {rec.date}
                      </span>
                    </>
                  )}
                  <span className="mx-2 opacity-50">•</span>
                  <span
                    className={`font-semibold ${
                      darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
                    }`}
                  >
                    {rec.specialtyName}
                  </span>
                  {rec.doctorName && (
                    <>
                      <span className="mx-2 opacity-50">•</span>
                      <span
                        className={`font-black ${
                          darkModeActive ? 'text-[#e3a7b5]' : 'text-[#5c1222]'
                        }`}
                      >
                        {rec.doctorName}
                      </span>
                    </>
                  )}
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
    </section>
  );
};
