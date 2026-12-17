import React from 'react';
import {
  X,
  Award,
  Clock,
  Phone,
  MapPin,
  Briefcase,
  Download,
} from 'lucide-react';
import type { UserRole } from '../types/medical';

export interface ModalPersonProfile {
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

export interface ModalFinancialEntry {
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

export interface ModalDoctorFinancialSummary {
  entries: ModalFinancialEntry[];
  income: number;
  costs: number;
  net: number;
}

export interface ProfileDetailsModalProps {
  profile: ModalPersonProfile | null;
  onClose: () => void;
  language: 'ar' | 'en';
  isDark: boolean;
  activeViewRole: UserRole;
  currentDoctorId?: string;
  currentSessionName: string;
  getDoctorFinancialSummary: (docId?: string, docName?: string) => ModalDoctorFinancialSummary;
  onDownloadMonthlyReportPdf: (options?: {
    doctorId?: string;
    doctorName?: string;
    doctorTitle?: string;
    includeAllDoctors?: boolean;
  }) => void;
}

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #ea580c 0%, #f97316 55%, #fb923c 100%)',
  color: '#ffffff',
};

export const ProfileDetailsModal: React.FC<ProfileDetailsModalProps> = ({
  profile,
  onClose,
  language,
  isDark,
  activeViewRole,
  currentDoctorId,
  currentSessionName,
  getDoctorFinancialSummary,
  onDownloadMonthlyReportPdf,
}) => {
  if (!profile) return null;

  const isAr = language === 'ar';

  const canViewDoctorFinancials =
    Boolean(profile.isDoctor) &&
    (activeViewRole === 'ADMIN' ||
      (activeViewRole === 'DOCTOR' &&
        ((profile.doctorId && currentDoctorId && profile.doctorId === currentDoctorId) ||
          profile.name === currentSessionName)));

  const docFin = canViewDoctorFinancials
    ? getDoctorFinancialSummary(profile.doctorId, profile.name)
    : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div
        className={`max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border p-6 shadow-2xl transition ${
          isDark
            ? 'border-slate-700 bg-slate-900/95 text-slate-100'
            : 'border-orange-200 bg-white text-slate-950'
        }`}
      >
        <div
          className={`flex items-start justify-between gap-3 border-b pb-4 ${
            isDark ? 'border-slate-700' : 'border-orange-200'
          }`}
        >
          <div>
            <h3 className="text-base font-black tracking-tight">{profile.name}</h3>
            <p
              className={`mt-0.5 text-xs font-black ${
                isDark ? 'text-orange-300' : 'text-orange-700'
              }`}
            >
              {profile.roleLabel} — {profile.position}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className={`rounded-xl border p-1.5 transition ${
              isDark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-orange-200 text-slate-700 hover:bg-orange-50'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-xs">
          {profile.specialty && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                isDark
                  ? 'border-slate-700/80 bg-slate-800/70 text-slate-100'
                  : 'border-orange-100 bg-orange-50/60 text-slate-900'
              }`}
            >
              <Award
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-orange-300' : 'text-orange-600'
                }`}
              />
              <span className="font-semibold">{profile.specialty}</span>
            </div>
          )}
          {profile.schedule && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                isDark
                  ? 'border-slate-700/80 bg-slate-800/70 text-slate-100'
                  : 'border-orange-100 bg-orange-50/60 text-slate-900'
              }`}
            >
              <Clock
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-orange-300' : 'text-orange-600'
                }`}
              />
              <span className="font-semibold">{profile.schedule}</span>
            </div>
          )}
          {profile.phone && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                isDark
                  ? 'border-slate-700/80 bg-slate-800/70 text-slate-100'
                  : 'border-orange-100 bg-orange-50/60 text-slate-900'
              }`}
            >
              <Phone
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-orange-300' : 'text-orange-600'
                }`}
              />
              <span className="font-semibold">{profile.phone}</span>
            </div>
          )}
          {profile.residence && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                isDark
                  ? 'border-slate-700/80 bg-slate-800/70 text-slate-100'
                  : 'border-orange-100 bg-orange-50/60 text-slate-900'
              }`}
            >
              <MapPin
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-orange-300' : 'text-orange-600'
                }`}
              />
              <span className="font-semibold">{profile.residence}</span>
            </div>
          )}
          {profile.credentials && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                isDark
                  ? 'border-slate-700/80 bg-slate-800/70 text-slate-100'
                  : 'border-orange-100 bg-orange-50/60 text-slate-900'
              }`}
            >
              <Briefcase
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-orange-300' : 'text-orange-600'
                }`}
              />
              <span className="font-semibold">{profile.credentials}</span>
            </div>
          )}
          {profile.bioNotes && (
            <p
              className={`rounded-2xl border p-3.5 leading-relaxed ${
                isDark
                  ? 'border-slate-700 bg-slate-800/70 text-slate-200'
                  : 'border-orange-200 bg-orange-50/50 text-slate-800'
              }`}
            >
              {profile.bioNotes}
            </p>
          )}
        </div>

        {canViewDoctorFinancials && docFin && (
          <div
            className={`mt-4 space-y-3 border-t pt-4 ${
              isDark ? 'border-slate-700' : 'border-orange-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-black ${
                  isDark ? 'text-orange-300' : 'text-orange-800'
                }`}
              >
                {isAr
                  ? 'القائمة المالية الخاصة بالطبيب'
                  : 'Doctor Financial Statement'}
              </span>
              <button
                type="button"
                onClick={() =>
                  onDownloadMonthlyReportPdf({
                    doctorId: profile.doctorId,
                    doctorName: profile.name,
                    doctorTitle: profile.position,
                  })
                }
                style={primaryBtnStyle}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-black text-white shadow-xs hover:brightness-105 transition"
              >
                <Download className="h-3 w-3" />
                <span>{isAr ? 'تقرير PDF' : 'PDF Report'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div
                className={`rounded-xl border p-2.5 ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/80 text-slate-100'
                    : 'border-orange-200 bg-orange-50/75 text-slate-900'
                }`}
              >
                <div
                  className={`font-bold ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {isAr ? 'الإيرادات' : 'Income'}
                </div>
                <div
                  className={`mt-0.5 font-black ${
                    isDark ? 'text-orange-300' : 'text-orange-700'
                  }`}
                >
                  {docFin.income}
                </div>
              </div>
              <div
                className={`rounded-xl border p-2.5 ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/80 text-slate-100'
                    : 'border-orange-200 bg-orange-50/75 text-slate-900'
                }`}
              >
                <div
                  className={`font-bold ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {isAr ? 'التكاليف' : 'Costs'}
                </div>
                <div
                  className={`mt-0.5 font-black ${
                    isDark ? 'text-rose-300' : 'text-rose-700'
                  }`}
                >
                  {docFin.costs}
                </div>
              </div>
              <div
                className={`rounded-xl border p-2.5 ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/80 text-slate-100'
                    : 'border-orange-200 bg-orange-50/75 text-slate-900'
                }`}
              >
                <div
                  className={`font-bold ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {isAr ? 'الصافي' : 'Net'}
                </div>
                <div
                  className={`mt-0.5 font-black ${
                    isDark ? 'text-orange-200' : 'text-orange-900'
                  }`}
                >
                  {docFin.net}
                </div>
              </div>
            </div>

            <div className="max-h-40 space-y-1.5 overflow-y-auto text-[11px]">
              {docFin.entries.length > 0 ? (
                docFin.entries.map((entry, idx) => (
                  <div
                    key={entry.id || idx}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                      isDark
                        ? 'border-slate-700 bg-slate-800/70 text-slate-100'
                        : 'border-orange-200 bg-orange-50/50 text-slate-900'
                    }`}
                  >
                    <span className="truncate font-bold">{entry.patientName}</span>
                    <span
                      className={`shrink-0 font-black ${
                        entry.type === 'OPERATIONAL_EXPENSE'
                          ? isDark
                            ? 'text-rose-300'
                            : 'text-rose-700'
                          : isDark
                          ? 'text-orange-300'
                          : 'text-orange-700'
                      }`}
                    >
                      {entry.type === 'OPERATIONAL_EXPENSE' ? '-' : '+'}
                      {entry.amount}
                    </span>
                  </div>
                ))
              ) : (
                <p
                  className={`font-semibold ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {isAr
                    ? 'لا توجد حركات مالية مسجلة لهذا الطبيب بعد.'
                    : 'No financial entries recorded for this doctor yet.'}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
