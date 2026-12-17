import React from 'react';
import {
  Users,
  Calendar,
  Download,
  UserPlus,
  Lock,
  Clock,
  Info,
  Edit3,
  Trash2,
} from 'lucide-react';

export interface ManagementSpecialtyOption {
  id: string;
  name: { ar: string; en: string };
}

export interface ManagementDoctorOption {
  id: string;
  name: { ar: string; en: string };
}

export interface ManagementPersonItem {
  key: string;
  name: string;
  roleLabel: string;
  position: string;
  specialty?: string;
  phone?: string;
  residence?: string;
  credentials?: string;
  bioNotes?: string;
  schedule?: string;
  username?: string;
  doctorId?: string;
  staffId?: string;
  accountId?: string;
  isDoctor?: boolean;
}

export interface ManagementDoctorFinSummary {
  income: number;
  costs: number;
  net: number;
}

export interface ManagementSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  centerName: string;
  cardClasses: string;
  subCardClasses: string;
  compactInputClasses: string;
  roleLabels: Record<'DOCTOR' | 'NURSE' | 'RECEPTIONIST', { ar: string; en: string }>;
  staffAccountRoles: ('DOCTOR' | 'NURSE' | 'RECEPTIONIST')[];
  specialties: ManagementSpecialtyOption[];
  activeDoctors: ManagementDoctorOption[];
  reportMonth: string;
  onChangeReportMonth: (val: string) => void;
  adminReportDoctorId: string;
  onChangeAdminReportDoctorId: (val: string) => void;
  onDownloadSelectedReport: () => void;
  accFullNameAr: string;
  onChangeAccFullNameAr: (val: string) => void;
  accFullNameEn: string;
  onChangeAccFullNameEn: (val: string) => void;
  accUsername: string;
  onChangeAccUsername: (val: string) => void;
  accPassword: string;
  onChangeAccPassword: (val: string) => void;
  accRole: 'DOCTOR' | 'NURSE' | 'RECEPTIONIST';
  onChangeAccRole: (role: 'DOCTOR' | 'NURSE' | 'RECEPTIONIST') => void;
  accSpecialtyId: string;
  onChangeAccSpecialtyId: (id: string) => void;
  accPhone: string;
  onChangeAccPhone: (val: string) => void;
  accSchedule: string;
  onChangeAccSchedule: (val: string) => void;
  onCreateAccount: (e: React.FormEvent) => void;
  unifiedPeopleList: ManagementPersonItem[];
  getDoctorFinancialSummary: (docId?: string, docName?: string) => ManagementDoctorFinSummary;
  editingScheduleKey: string | null;
  draftScheduleValue: string;
  onChangeDraftScheduleValue: (val: string) => void;
  onStartEditSchedule: (person: ManagementPersonItem) => void;
  onSaveDoctorSchedule: (person: ManagementPersonItem, newSched: string) => void;
  onSelectProfileCard: (person: ManagementPersonItem) => void;
  onDeletePerson: (person: ManagementPersonItem) => void;
}

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #ea580c 0%, #f97316 55%, #fb923c 100%)',
  color: '#ffffff',
};

export const ManagementSection: React.FC<ManagementSectionProps> = ({
  language,
  isDark,
  centerName,
  cardClasses,
  subCardClasses,
  compactInputClasses,
  roleLabels,
  staffAccountRoles,
  specialties,
  activeDoctors,
  reportMonth,
  onChangeReportMonth,
  adminReportDoctorId,
  onChangeAdminReportDoctorId,
  onDownloadSelectedReport,
  accFullNameAr,
  onChangeAccFullNameAr,
  accFullNameEn,
  onChangeAccFullNameEn,
  accUsername,
  onChangeAccUsername,
  accPassword,
  onChangeAccPassword,
  accRole,
  onChangeAccRole,
  accSpecialtyId,
  onChangeAccSpecialtyId,
  accPhone,
  onChangeAccPhone,
  accSchedule,
  onChangeAccSchedule,
  onCreateAccount,
  unifiedPeopleList,
  getDoctorFinancialSummary,
  editingScheduleKey,
  draftScheduleValue,
  onChangeDraftScheduleValue,
  onStartEditSchedule,
  onSaveDoctorSchedule,
  onSelectProfileCard,
  onDeletePerson,
}) => {
  const isAr = language === 'ar';
  const isDoctorRole = accRole === 'DOCTOR';

  const darkModeActive =
    typeof isDark === 'boolean'
      ? isDark
      : cardClasses.includes('bg-slate-900') ||
        cardClasses.includes('dark') ||
        subCardClasses.includes('bg-slate-800');

  const bannerStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(90deg, #172036 0%, #241812 55%, #3a1d0f 100%)',
        color: '#f8fafc',
      }
    : {
        background: 'linear-gradient(90deg, #ea580c 0%, #f97316 52%, #fb923c 100%)',
        color: '#ffffff',
      };

  return (
    <section className={`overflow-hidden text-xs ${cardClasses}`}>
      <div
        style={bannerStyle}
        className={`flex flex-col gap-3 border-b px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between ${
          darkModeActive ? 'border-orange-400/30' : 'border-orange-300/60'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              darkModeActive
                ? 'border-orange-400/35 bg-orange-500/15 text-orange-300'
                : 'border-white/35 bg-white/15 text-white'
            }`}
          >
            <Users className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">
              {isAr
                ? 'إدارة الكادر والحسابات ودليل الأطباء والموظفين'
                : 'Staff, Accounts & Directory'}
            </h2>
            <p
              className={`mt-0.5 text-xs font-semibold ${
                darkModeActive ? 'text-slate-300' : 'text-orange-50'
              }`}
            >
              {isAr
                ? 'إضافة حسابات جديدة وتعديل الجداول الزمنية واستعراض الملفات واللوائح المالية'
                : 'Create role accounts, update schedules & inspect profiles & financial statements'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
          <div
            className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs ${
              darkModeActive
                ? 'border-slate-700 bg-slate-950/85 text-slate-100'
                : 'border-white/40 bg-white/15 text-white'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <input
              type="month"
              value={reportMonth}
              onChange={(e) => onChangeReportMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-current focus:outline-none"
            />
          </div>

          <select
            value={adminReportDoctorId}
            onChange={(e) => onChangeAdminReportDoctorId(e.target.value)}
            className={`${compactInputClasses} w-full shrink-0 text-xs sm:w-60 lg:w-64`}
          >
            <option value="ALL">
              {isAr
                ? 'تقرير شامل لكل الأطباء والمركز'
                : 'All Doctors & Center Report'}
            </option>
            {activeDoctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name[language]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onDownloadSelectedReport}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-black transition hover:brightness-105 ${
              darkModeActive
                ? 'border border-orange-400/40 bg-slate-900 text-orange-200 hover:bg-slate-800'
                : 'bg-white text-orange-900 shadow-2xs hover:bg-orange-50'
            }`}
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isAr
                ? 'تحميل التقرير الشهري (PDF)'
                : 'Download Monthly Report (PDF)'}
            </span>
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <form
          onSubmit={onCreateAccount}
          className={`mb-6 space-y-4 p-4 sm:p-5 ${subCardClasses}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className={`flex items-center gap-2 text-xs font-black ${
                darkModeActive ? 'text-orange-300' : 'text-orange-700'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              <span>{isAr ? 'إضافة حساب وكادر جديد' : 'Add New Account & Staff'}</span>
            </div>
            <span
              className={`text-xs font-semibold ${
                darkModeActive ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {isAr
                ? 'اسم المستخدم المُدخل هنا هو نفسه اسم المستخدم لتسجيل الدخول إلى النظام.'
                : 'The username entered here is the login username for the system.'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={accFullNameAr}
              onChange={(e) => onChangeAccFullNameAr(e.target.value)}
              placeholder={isAr ? 'الاسم الكامل (عربي)' : 'Full Name (AR)'}
              className={compactInputClasses}
            />
            <input
              type="text"
              value={accFullNameEn}
              onChange={(e) => onChangeAccFullNameEn(e.target.value)}
              placeholder={isAr ? 'الاسم (إنجليزي)' : 'Full Name (EN)'}
              className={compactInputClasses}
            />
            <input
              type="text"
              required
              dir="ltr"
              value={accUsername}
              onChange={(e) => onChangeAccUsername(e.target.value)}
              onBlur={(e) => onChangeAccUsername(e.target.value.trim().toLowerCase())}
              placeholder={
                isAr
                  ? 'اسم المستخدم للدخول (مثال: recept1)'
                  : 'Login Username (e.g. recept1)'
              }
              className={compactInputClasses}
            />
            <input
              type="password"
              required
              dir="ltr"
              value={accPassword}
              onChange={(e) => onChangeAccPassword(e.target.value)}
              placeholder={isAr ? 'كلمة المرور للدخول' : 'Login Password'}
              className={compactInputClasses}
            />
          </div>

          <div
            className={`grid grid-cols-1 gap-3 ${
              isDoctorRole ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2'
            }`}
          >
            <select
              value={accRole}
              onChange={(e) =>
                onChangeAccRole(e.target.value as 'DOCTOR' | 'NURSE' | 'RECEPTIONIST')
              }
              className={compactInputClasses}
            >
              {staffAccountRoles.map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r][language]}
                </option>
              ))}
            </select>

            {isDoctorRole && (
              <select
                value={accSpecialtyId}
                onChange={(e) => onChangeAccSpecialtyId(e.target.value)}
                className={compactInputClasses}
              >
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name[language]}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={accPhone}
              onChange={(e) => onChangeAccPhone(e.target.value)}
              placeholder={isAr ? 'رقم الهاتف' : 'Phone'}
              className={compactInputClasses}
            />

            {isDoctorRole && (
              <input
                type="text"
                value={accSchedule}
                onChange={(e) => onChangeAccSchedule(e.target.value)}
                placeholder={isAr ? 'أوقات الدوام والموعد' : 'Schedule & Hours'}
                className={compactInputClasses}
              />
            )}
          </div>

          <button
            type="submit"
            style={primaryBtnStyle}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-black text-white shadow-xs hover:brightness-105 active:scale-[0.99] transition"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{isAr ? 'إنشاء الحساب' : 'Create Account'}</span>
          </button>
        </form>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {unifiedPeopleList.map((person) => {
            const docFin = person.isDoctor
              ? getDoctorFinancialSummary(person.doctorId, person.name)
              : null;

            return (
              <div
                key={person.key}
                className={`flex flex-col justify-between p-4 text-xs transition hover:border-orange-500 ${subCardClasses}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-black">{person.name}</div>
                      <div
                        className={`mt-0.5 font-bold ${
                          darkModeActive ? 'text-orange-300' : 'text-orange-700'
                        }`}
                      >
                        {person.roleLabel}
                      </div>
                      <div
                        className={`mt-0.5 ${
                          darkModeActive ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        {person.position}
                      </div>
                    </div>
                    <span
                      className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${
                        darkModeActive
                          ? 'border-orange-400/35 bg-orange-500/15 text-orange-200'
                          : 'border-orange-200 bg-orange-50 text-orange-900'
                      }`}
                    >
                      {person.specialty || centerName}
                    </span>
                  </div>

                  {person.schedule && (
                    <div
                      className={`mt-3 flex items-center gap-1.5 font-semibold ${
                        darkModeActive ? 'text-slate-200' : 'text-slate-800'
                      }`}
                    >
                      <Clock
                        className={`h-3.5 w-3.5 shrink-0 ${
                          darkModeActive ? 'text-orange-300' : 'text-orange-600'
                        }`}
                      />
                      <span>{person.schedule}</span>
                    </div>
                  )}

                  {docFin && (
                    <div
                      className={`mt-3 grid grid-cols-3 gap-1.5 rounded-xl border p-2.5 text-center text-xs ${
                        darkModeActive
                          ? 'border-slate-700 bg-slate-900/80 text-slate-100'
                          : 'border-orange-200 bg-orange-50/75 text-slate-900'
                      }`}
                    >
                      <div>
                        <span
                          className={`block font-bold ${
                            darkModeActive ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {isAr ? 'إيراد' : 'Inc'}
                        </span>
                        <strong
                          className={`font-black ${
                            darkModeActive ? 'text-orange-300' : 'text-orange-700'
                          }`}
                        >
                          {docFin.income}
                        </strong>
                      </div>
                      <div>
                        <span
                          className={`block font-bold ${
                            darkModeActive ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {isAr ? 'تكلفة' : 'Cost'}
                        </span>
                        <strong
                          className={`font-black ${
                            darkModeActive ? 'text-rose-300' : 'text-rose-700'
                          }`}
                        >
                          {docFin.costs}
                        </strong>
                      </div>
                      <div>
                        <span
                          className={`block font-bold ${
                            darkModeActive ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {isAr ? 'الصافي' : 'Net'}
                        </span>
                        <strong
                          className={`font-black ${
                            darkModeActive ? 'text-orange-200' : 'text-orange-900'
                          }`}
                        >
                          {docFin.net}
                        </strong>
                      </div>
                    </div>
                  )}

                  {editingScheduleKey === person.key && (
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="text"
                        value={draftScheduleValue}
                        onChange={(e) => onChangeDraftScheduleValue(e.target.value)}
                        className={compactInputClasses}
                      />
                      <button
                        type="button"
                        onClick={() => onSaveDoctorSchedule(person, draftScheduleValue)}
                        style={primaryBtnStyle}
                        className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-black text-white hover:brightness-105 transition"
                      >
                        {isAr ? 'حفظ' : 'Save'}
                      </button>
                    </div>
                  )}
                </div>

                <div
                  className={`mt-4 flex flex-wrap items-center gap-2 border-t pt-3 ${
                    darkModeActive ? 'border-slate-700' : 'border-orange-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProfileCard(person)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
                      darkModeActive
                        ? 'border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25'
                        : 'border-orange-300 bg-orange-50 text-orange-900 hover:bg-orange-100'
                    }`}
                  >
                    <Info className="h-3.5 w-3.5" />
                    <span>
                      {isAr
                        ? person.isDoctor
                          ? 'الملف واللائحة المالية'
                          : 'التفاصيل'
                        : 'Details'}
                    </span>
                  </button>

                  {person.isDoctor && (
                    <button
                      type="button"
                      onClick={() => onStartEditSchedule(person)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
                        darkModeActive
                          ? 'border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25'
                          : 'border-orange-300 bg-orange-50 text-orange-900 hover:bg-orange-100'
                      }`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>{isAr ? 'الدوام' : 'Schedule'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeletePerson(person)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
                      darkModeActive
                        ? 'border-rose-500/40 bg-rose-950/60 text-rose-200 hover:bg-rose-900/75'
                        : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حذف' : 'Remove'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
