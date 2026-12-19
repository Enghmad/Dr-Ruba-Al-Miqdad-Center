import React from 'react';
import { Wallet, Calendar, Download } from 'lucide-react';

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
  reportMonth: string;
  onChangeReportMonth: (val: string) => void;
  onDownloadAdminMonthlyReport: () => void;
  totalIncome: number;
  totalExpenses: number;
  totalSypConfirmed: number;
  byDoctor: FinanceDoctorSummaryRow[];
  netCenterProfit: number;
  activeDoctors: FinanceDoctorOption[];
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
  allFinancialEntries: FinanceLedgerEntry[];
  isShamCashOrSypRecord: (entry: FinanceLedgerEntry) => boolean;
}

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
  color: '#ffffff',
};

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
              {totalIncome} {currencyLabel('USD')}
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
              {totalExpenses} {currencyLabel('USD')}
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
              {totalSypConfirmed} {currencyLabel('SYP')}
            </div>
          </div>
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
            {byDoctor.map((row) => (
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
                {isAr ? 'الصافي الإجمالي:' : 'Total Net:'} {netCenterProfit}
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
            {activeDoctors.map((doc) => (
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
          {allFinancialEntries.map((rec, idx) => {
            const isSyp = isShamCashOrSypRecord(rec);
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
