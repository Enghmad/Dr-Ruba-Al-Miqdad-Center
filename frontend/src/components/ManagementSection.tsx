import React, { useEffect, useRef, useState } from 'react';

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
  PlusCircle,
  Check,
  X,
  Stethoscope,
  Megaphone,
} from 'lucide-react';
import { AnnouncementsManager } from './AnnouncementsManager';

export interface ManagementSpecialtyOption {
  id: string;
  name: { ar: string; en: string };
  description?: { ar?: string; en?: string };
  notes?: string;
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

export interface NewSpecialtyPayload {
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  notes?: string;
}

export interface UpdateSpecialtyPayload extends NewSpecialtyPayload {
  id: string;
}

export interface ManagementSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  centerName: string;
  cardClasses: string;
  subCardClasses: string;
  compactInputClasses: string;
  inputClasses?: string;
  onAnnouncementsChanged?: () => void;
  onNavigateAdminSection?: (sectionId: string) => void;
  showAnnouncementsSection?: boolean;
  focusAnnouncementsManager?: boolean;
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
  onCreateSpecialty?: (
    payload: NewSpecialtyPayload
  ) => Promise<{ id?: string } | void> | { id?: string } | void;
  onUpdateSpecialty?: (payload: UpdateSpecialtyPayload) => Promise<void> | void;
  onDeleteSpecialty?: (specialtyId: string) => Promise<void> | void;
  unifiedPeopleList?: ManagementPersonItem[];
  getDoctorFinancialSummary?: (docId?: string, docName?: string) => ManagementDoctorFinSummary;
  editingScheduleKey: string | null;
  draftScheduleValue: string;
  onChangeDraftScheduleValue: (val: string) => void;
  onStartEditSchedule: (person: ManagementPersonItem) => void;
  onSaveDoctorSchedule: (person: ManagementPersonItem, newSched: string) => void;
  onSelectProfileCard: (person: ManagementPersonItem) => void;
  onDeletePerson: (person: ManagementPersonItem) => void;
}

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
  color: '#ffffff',
};

const EMPTY_FIN_SUMMARY: ManagementDoctorFinSummary = {
  income: 0,
  costs: 0,
  net: 0,
};

const getApiBase = (): string =>
  (import.meta as unknown as { env?: Record<string, string> })?.env?.VITE_API_URL || '';

const getAuthHeaders = (): Record<string, string> => {
  let actorUsername = 'admin';
  let actorRole = 'ADMIN';
  let token = '';

  if (typeof window !== 'undefined') {
    token =
      window.localStorage.getItem('token') ||
      window.localStorage.getItem('auth_token') ||
      '';
    try {
      const rawSession = window.sessionStorage.getItem('mc_active_session_v1');
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as { username?: string; role?: string };
        if (parsed.username) actorUsername = parsed.username;
        if (parsed.role) actorRole = parsed.role;
      }
    } catch {
      // ignore
    }
  }

  return {
    'Content-Type': 'application/json',
    'x-user-role': actorRole,
    'x-actor-username': actorUsername,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const ManagementSection: React.FC<ManagementSectionProps> = ({
  language,
  isDark,
  centerName,
  cardClasses,
  subCardClasses,
  compactInputClasses,
  inputClasses,
  onAnnouncementsChanged,
  showAnnouncementsSection = true,
  focusAnnouncementsManager,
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
  onCreateSpecialty,
  onUpdateSpecialty,
  onDeleteSpecialty,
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
  const effectiveInputClasses = inputClasses || compactInputClasses;
  const announcementsManagerRef = useRef<HTMLDivElement | null>(null);

  const [showAddSpecialty, setShowAddSpecialty] = useState(false);
  const [showManageSpecialties, setShowManageSpecialties] = useState(false);
  const [announcementsExpanded, setAnnouncementsExpanded] = useState(true);
  const [specNameAr, setSpecNameAr] = useState('');
  const [specNameEn, setSpecNameEn] = useState('');
  const [specDescAr, setSpecDescAr] = useState('');
  const [specDescEn, setSpecDescEn] = useState('');
  const [specNotes, setSpecNotes] = useState('');
  const [specSaving, setSpecSaving] = useState(false);

  const [editingSpecId, setEditingSpecId] = useState<string | null>(null);
  const [editSpecNameAr, setEditSpecNameAr] = useState('');
  const [editSpecNameEn, setEditSpecNameEn] = useState('');
  const [editSpecDescAr, setEditSpecDescAr] = useState('');
  const [editSpecDescEn, setEditSpecDescEn] = useState('');
  const [editSpecNotes, setEditSpecNotes] = useState('');
  const [specBusyId, setSpecBusyId] = useState<string | null>(null);

  const [specFeedback, setSpecFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const safePeopleList = Array.isArray(unifiedPeopleList) ? unifiedPeopleList : [];
  const safeDoctorsList = Array.isArray(activeDoctors) ? activeDoctors : [];
  const safeSpecialties = Array.isArray(specialties) ? specialties : [];
  const safeRoles = Array.isArray(staffAccountRoles)
    ? staffAccountRoles
    : (['DOCTOR', 'NURSE', 'RECEPTIONIST'] as const);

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

  useEffect(() => {
    if (!showAnnouncementsSection || !focusAnnouncementsManager) return;
    setAnnouncementsExpanded(true);

    const timer = window.setTimeout(() => {
      const target =
        announcementsManagerRef.current ||
        document.getElementById('admin-announcements-manager');
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const focusable = target.querySelector<HTMLElement>(
        'input, textarea, select, button'
      );
      focusable?.focus({ preventScroll: true });
    }, 100);

    return () => window.clearTimeout(timer);
  }, [showAnnouncementsSection, focusAnnouncementsManager]);

  const handleSubmitNewSpecialty = async () => {
    const cleanAr = specNameAr.trim();
    if (!cleanAr) {
      setSpecFeedback({
        type: 'error',
        text: isAr
          ? 'يرجى إدخال اسم التخصص بالعربية.'
          : 'Please enter the Arabic specialty name.',
      });
      return;
    }

    const payload: NewSpecialtyPayload = {
      nameAr: cleanAr,
      nameEn: (specNameEn || cleanAr).trim(),
      descriptionAr: (specDescAr || 'تخصص طبي معتمد في المركز').trim(),
      descriptionEn: (specDescEn || 'Approved medical specialty').trim(),
      notes: specNotes.trim(),
    };

    setSpecSaving(true);
    setSpecFeedback(null);

    try {
      let createdId: string | undefined;

      if (typeof onCreateSpecialty === 'function') {
        const res = await onCreateSpecialty(payload);
        if (res && typeof res === 'object' && res.id) {
          createdId = String(res.id);
        }
      } else {
        const apiBase = getApiBase();
        const response = await fetch(`${apiBase}/api/specialties`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name_ar: payload.nameAr,
            name_en: payload.nameEn,
            description_ar: payload.descriptionAr,
            description_en: payload.descriptionEn,
            notes: payload.notes,
          }),
        });

        const rawText = await response.text();
        let data: { ok?: boolean; error?: string; specialty?: { id?: string } } = {};
        if (rawText.trim()) {
          try {
            data = JSON.parse(rawText);
          } catch {
            throw new Error(
              isAr
                ? `رد غير صالح من السيرفر (${response.status}).`
                : `Invalid response (${response.status}).`
            );
          }
        }

        if (!response.ok || data?.ok === false) {
          throw new Error(
            data?.error ||
              (isAr
                ? `تعذر إضافة التخصص (رمز الاستجابة ${response.status}).`
                : `Failed to add specialty (status ${response.status}).`)
          );
        }

        createdId = data?.specialty?.id ? String(data.specialty.id) : undefined;
      }

      if (createdId) {
        onChangeAccSpecialtyId(createdId);
      }

      setSpecNameAr('');
      setSpecNameEn('');
      setSpecDescAr('');
      setSpecDescEn('');
      setSpecNotes('');
      setShowAddSpecialty(false);
      setSpecFeedback({
        type: 'success',
        text: isAr
          ? `تمت إضافة التخصص (${cleanAr}) بنجاح.`
          : `Specialty (${payload.nameEn}) added successfully.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setSpecFeedback({
        type: 'error',
        text:
          msg ||
          (isAr
            ? 'تعذر إضافة التخصص؛ تحقق من اتصال السيرفر.'
            : 'Failed to add specialty; check server connection.'),
      });
    } finally {
      setSpecSaving(false);
    }
  };

  const handleStartEditSpecialty = (spec: ManagementSpecialtyOption) => {
    setEditingSpecId(spec.id);
    setEditSpecNameAr(spec.name?.ar || '');
    setEditSpecNameEn(spec.name?.en || '');
    setEditSpecDescAr(spec.description?.ar || '');
    setEditSpecDescEn(spec.description?.en || '');
    setEditSpecNotes(spec.notes || '');
    setSpecFeedback(null);
  };

  const handleCancelEditSpecialty = () => {
    setEditingSpecId(null);
    setEditSpecNameAr('');
    setEditSpecNameEn('');
    setEditSpecDescAr('');
    setEditSpecDescEn('');
    setEditSpecNotes('');
  };

  const handleSaveEditSpecialty = async (specId: string) => {
    const cleanAr = editSpecNameAr.trim();
    if (!cleanAr) {
      setSpecFeedback({
        type: 'error',
        text: isAr ? 'اسم التخصص بالعربية مطلوب.' : 'Arabic specialty name is required.',
      });
      return;
    }

    const payload: UpdateSpecialtyPayload = {
      id: specId,
      nameAr: cleanAr,
      nameEn: (editSpecNameEn || cleanAr).trim(),
      descriptionAr: editSpecDescAr.trim(),
      descriptionEn: editSpecDescEn.trim(),
      notes: editSpecNotes.trim(),
    };

    setSpecBusyId(specId);
    setSpecFeedback(null);

    try {
      if (typeof onUpdateSpecialty === 'function') {
        await onUpdateSpecialty(payload);
      } else {
        const apiBase = getApiBase();
        const response = await fetch(`${apiBase}/api/specialties/${encodeURIComponent(specId)}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name_ar: payload.nameAr,
            name_en: payload.nameEn,
            description_ar: payload.descriptionAr,
            description_en: payload.descriptionEn,
            notes: payload.notes,
          }),
        });

        const rawText = await response.text();
        let data: { ok?: boolean; error?: string } = {};
        if (rawText.trim()) {
          try {
            data = JSON.parse(rawText);
          } catch {
            throw new Error(
              isAr
                ? `رد غير صالح من السيرفر (${response.status}).`
                : `Invalid response (${response.status}).`
            );
          }
        }

        if (!response.ok || data?.ok === false) {
          throw new Error(
            data?.error ||
              (isAr
                ? `تعذر تعديل التخصص (${response.status}).`
                : `Failed to update specialty (${response.status}).`)
          );
        }
      }

      handleCancelEditSpecialty();
      setSpecFeedback({
        type: 'success',
        text: isAr
          ? `تم تحديث التخصص (${cleanAr}) بنجاح.`
          : `Specialty (${payload.nameEn}) updated successfully.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setSpecFeedback({
        type: 'error',
        text:
          msg ||
          (isAr ? 'تعذر تحديث التخصص؛ تحقق من السيرفر.' : 'Failed to update specialty.'),
      });
    } finally {
      setSpecBusyId(null);
    }
  };

  const handleDeleteSpecialty = async (spec: ManagementSpecialtyOption) => {
    const confirmMsg = isAr
      ? `هل أنت متأكد من حذف التخصص "${spec.name?.ar || spec.id}"؟`
      : `Are you sure you want to delete specialty "${spec.name?.en || spec.id}"?`;
    if (typeof window !== 'undefined' && !window.confirm(confirmMsg)) {
      return;
    }

    setSpecBusyId(spec.id);
    setSpecFeedback(null);

    try {
      if (typeof onDeleteSpecialty === 'function') {
        await onDeleteSpecialty(spec.id);
      } else {
        const apiBase = getApiBase();
        const response = await fetch(`${apiBase}/api/specialties/${encodeURIComponent(spec.id)}`, {
          method: 'DELETE',
          headers: getAuthHeaders(),
        });

        const rawText = await response.text();
        let data: { ok?: boolean; error?: string } = {};
        if (rawText.trim()) {
          try {
            data = JSON.parse(rawText);
          } catch {
            throw new Error(
              isAr
                ? `رد غير صالح من السيرفر (${response.status}).`
                : `Invalid response (${response.status}).`
            );
          }
        }

        if (!response.ok || data?.ok === false) {
          throw new Error(
            data?.error ||
              (isAr
                ? `تعذر حذف التخصص (${response.status}).`
                : `Failed to delete specialty (${response.status}).`)
          );
        }
      }

      if (editingSpecId === spec.id) {
        handleCancelEditSpecialty();
      }
      if (accSpecialtyId === spec.id) {
        onChangeAccSpecialtyId('');
      }

      setSpecFeedback({
        type: 'success',
        text: isAr
          ? `تم حذف التخصص (${spec.name?.ar || spec.id}) بنجاح.`
          : `Specialty (${spec.name?.en || spec.id}) deleted successfully.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setSpecFeedback({
        type: 'error',
        text:
          msg ||
          (isAr ? 'تعذر حذف التخصص؛ تحقق من السيرفر.' : 'Failed to delete specialty.'),
      });
    } finally {
      setSpecBusyId(null);
    }
  };

  return (
    <div className="space-y-4 overflow-x-clip">
      <section className={`text-xs ${cardClasses}`}>
        <div
          style={bannerStyle}
          className={`flex flex-col gap-3 rounded-t-2xl border-b px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between ${
            darkModeActive ? 'border-[#d89aa8]/35' : 'border-[#d89aa8]/70'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                darkModeActive
                  ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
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
                  darkModeActive ? 'text-[#f9dce2]' : 'text-[#fdf2f4]'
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
                  ? 'border-[#262626] bg-black/80 text-white'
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
                {isAr ? 'تقرير شامل لكل الأطباء والمركز' : 'All Doctors & Center Report'}
              </option>
              {safeDoctorsList.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name?.[language] || doc.name?.ar || doc.name?.en || doc.id}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onDownloadSelectedReport}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-black transition hover:brightness-105 ${
                darkModeActive
                  ? 'border border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                  : 'bg-white text-[#4a0e1c] shadow-2xs hover:bg-[#fdf2f4]'
              }`}
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>{isAr ? 'تحميل التقرير الشهري (PDF)' : 'Download Monthly Report (PDF)'}</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <form
            id="admin-users"
            onSubmit={onCreateAccount}
            className={`mb-6 scroll-mt-32 space-y-4 p-4 sm:p-5 ${subCardClasses}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-2 text-xs font-black ${
                  darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>{isAr ? 'إضافة حساب وكادر جديد' : 'Add New Account & Staff'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-xs font-semibold ${
                    darkModeActive ? 'text-neutral-300' : 'text-[#4a0e1c]'
                  }`}
                >
                  {isAr
                    ? 'اسم المستخدم المُدخل هنا هو نفسه اسم المستخدم لتسجيل الدخول إلى النظام.'
                    : 'The username entered here is the login username for the system.'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowManageSpecialties((prev) => !prev);
                    setSpecFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-black transition ${
                    darkModeActive
                      ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                      : 'border-[#d89aa8] bg-white text-[#5c1222] hover:bg-[#fdf2f4]'
                  }`}
                >
                  <Stethoscope className="h-3.5 w-3.5" />
                  <span>
                    {showManageSpecialties
                      ? isAr
                        ? 'إخفاء التخصصات'
                        : 'Hide Specialties'
                      : isAr
                      ? `إدارة التخصصات (${safeSpecialties.length})`
                      : `Manage Specialties (${safeSpecialties.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSpecialty((prev) => !prev);
                    setSpecFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-black transition ${
                    darkModeActive
                      ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2] hover:bg-[#a8324c]/30'
                      : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222] hover:bg-[#f9dce2]'
                  }`}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>
                    {showAddSpecialty
                      ? isAr
                        ? 'إغلاق إضافة التخصص'
                        : 'Close Specialty Form'
                      : isAr
                      ? 'إضافة تخصص طبي'
                      : 'Add Specialty'}
                  </span>
                </button>
              </div>
            </div>

            {specFeedback && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                  specFeedback.type === 'success'
                    ? darkModeActive
                      ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : darkModeActive
                    ? 'border-rose-500/40 bg-rose-950/60 text-rose-200'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                {specFeedback.text}
              </div>
            )}

            {showAddSpecialty && (
              <div
                id="admin-specialties"
                className={`scroll-mt-32 space-y-3 rounded-xl border p-3.5 ${
                  darkModeActive
                    ? 'border-[#d89aa8]/35 bg-[#121212]/90'
                    : 'border-[#e3a7b5] bg-[#fdf2f4]/80'
                }`}
              >
                <div
                  className={`text-xs font-black ${
                    darkModeActive ? 'text-[#f9dce2]' : 'text-[#4a0e1c]'
                  }`}
                >
                  {isAr ? 'بيانات التخصص الطبي الجديد' : 'New Medical Specialty Details'}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  <input
                    type="text"
                    value={specNameAr}
                    onChange={(e) => setSpecNameAr(e.target.value)}
                    placeholder={isAr ? 'اسم التخصص (عربي) *' : 'Specialty Name (AR) *'}
                    className={compactInputClasses}
                  />
                  <input
                    type="text"
                    value={specNameEn}
                    onChange={(e) => setSpecNameEn(e.target.value)}
                    placeholder={isAr ? 'اسم التخصص (إنجليزي)' : 'Specialty Name (EN)'}
                    className={compactInputClasses}
                  />
                  <input
                    type="text"
                    value={specDescAr}
                    onChange={(e) => setSpecDescAr(e.target.value)}
                    placeholder={isAr ? 'وصف مختصر (عربي)' : 'Short Description (AR)'}
                    className={compactInputClasses}
                  />
                  <input
                    type="text"
                    value={specDescEn}
                    onChange={(e) => setSpecDescEn(e.target.value)}
                    placeholder={isAr ? 'وصف مختصر (إنجليزي)' : 'Short Description (EN)'}
                    className={compactInputClasses}
                  />
                  <input
                    type="text"
                    name="notes"
                    value={specNotes}
                    onChange={(e) => setSpecNotes(e.target.value)}
                    placeholder={isAr ? 'ملاحظات (notes)' : 'Notes (notes)'}
                    className={compactInputClasses}
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={specSaving}
                    onClick={handleSubmitNewSpecialty}
                    style={primaryBtnStyle}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black text-white hover:brightness-105 disabled:opacity-60 transition"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>
                      {specSaving
                        ? isAr
                          ? 'جاري الحفظ...'
                          : 'Saving...'
                        : isAr
                        ? 'حفظ التخصص'
                        : 'Save Specialty'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {showManageSpecialties && (
              <div
                className={`space-y-3 rounded-xl border p-3.5 ${
                  darkModeActive
                    ? 'border-[#d89aa8]/35 bg-[#121212]/90'
                    : 'border-[#e3a7b5] bg-[#fdf2f4]/60'
                }`}
              >
                <div
                  className={`text-xs font-black ${
                    darkModeActive ? 'text-[#f9dce2]' : 'text-[#4a0e1c]'
                  }`}
                >
                  {isAr
                    ? 'التخصصات الطبية المعتمدة (تعديل / حذف)'
                    : 'Medical Specialties (Edit / Delete)'}
                </div>

                {safeSpecialties.length === 0 ? (
                  <div className="py-2 text-xs opacity-75">
                    {isAr ? 'لا توجد تخصصات مسجلة حالياً.' : 'No specialties registered yet.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {safeSpecialties.map((spec) => {
                      const isEditing = editingSpecId === spec.id;
                      const isBusy = specBusyId === spec.id;

                      return (
                        <div
                          key={spec.id}
                          className={`rounded-xl border p-3 ${
                            darkModeActive
                              ? 'border-[#262626] bg-[#171717]'
                              : 'border-[#e3a7b5] bg-white'
                          }`}
                        >
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                                <input
                                  type="text"
                                  value={editSpecNameAr}
                                  onChange={(e) => setEditSpecNameAr(e.target.value)}
                                  placeholder={isAr ? 'الاسم (عربي) *' : 'Name (AR) *'}
                                  className={compactInputClasses}
                                />
                                <input
                                  type="text"
                                  value={editSpecNameEn}
                                  onChange={(e) => setEditSpecNameEn(e.target.value)}
                                  placeholder={isAr ? 'الاسم (إنجليزي)' : 'Name (EN)'}
                                  className={compactInputClasses}
                                />
                                <input
                                  type="text"
                                  value={editSpecDescAr}
                                  onChange={(e) => setEditSpecDescAr(e.target.value)}
                                  placeholder={isAr ? 'الوصف (عربي)' : 'Description (AR)'}
                                  className={compactInputClasses}
                                />
                                <input
                                  type="text"
                                  value={editSpecDescEn}
                                  onChange={(e) => setEditSpecDescEn(e.target.value)}
                                  placeholder={isAr ? 'الوصف (إنجليزي)' : 'Description (EN)'}
                                  className={compactInputClasses}
                                />
                                <input
                                  type="text"
                                  name="notes"
                                  value={editSpecNotes}
                                  onChange={(e) => setEditSpecNotes(e.target.value)}
                                  placeholder={isAr ? 'ملاحظات (notes)' : 'Notes (notes)'}
                                  className={compactInputClasses}
                                />
                              </div>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleSaveEditSpecialty(spec.id)}
                                  style={primaryBtnStyle}
                                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-black text-white disabled:opacity-60"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>{isAr ? 'حفظ التعديل' : 'Save'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={handleCancelEditSpecialty}
                                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-black">
                                  {spec.name?.[language] || spec.name?.ar || spec.name?.en}
                                </div>
                                <div className="text-[11px] opacity-75">
                                  {language === 'ar' ? spec.name?.en : spec.name?.ar}
                                </div>
                                {(spec.description?.ar || spec.description?.en) && (
                                  <div className="mt-1 text-[11px] opacity-80">
                                    {spec.description?.[language] ||
                                      spec.description?.ar ||
                                      spec.description?.en}
                                  </div>
                                )}
                                {spec.notes && (
                                  <div className="mt-1 text-[11px] font-semibold opacity-90">
                                    {isAr ? 'ملاحظات: ' : 'Notes: '}
                                    {spec.notes}
                                  </div>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleStartEditSpecialty(spec)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-black transition ${
                                    darkModeActive
                                      ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2] hover:bg-[#a8324c]/30'
                                      : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222] hover:bg-[#f9dce2]'
                                  }`}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>{isAr ? 'تعديل' : 'Edit'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDeleteSpecialty(spec)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-black transition disabled:opacity-60 ${
                                    darkModeActive
                                      ? 'border-rose-500/45 bg-rose-950/65 text-rose-200 hover:bg-rose-900/75'
                                      : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                                  }`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>{isAr ? 'حذف' : 'Delete'}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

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
                  isAr ? 'اسم المستخدم للدخول (مثال: recept1)' : 'Login Username (e.g. recept1)'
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
                {safeRoles.map((r) => (
                  <option key={r} value={r}>
                    {roleLabels?.[r]?.[language] || r}
                  </option>
                ))}
              </select>

              {isDoctorRole && (
                <select
                  value={accSpecialtyId}
                  onChange={(e) => onChangeAccSpecialtyId(e.target.value)}
                  className={compactInputClasses}
                >
                  {safeSpecialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name?.[language] || s.name?.ar || s.name?.en || s.id}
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

          <div
            id="admin-doctors"
            className="grid scroll-mt-32 grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {safePeopleList.map((person) => {
              const docFin = person.isDoctor
                ? getDoctorFinancialSummary
                  ? getDoctorFinancialSummary(person.doctorId, person.name)
                  : EMPTY_FIN_SUMMARY
                : null;

              return (
                <div
                  key={person.key}
                  className={`flex flex-col justify-between p-4 text-xs transition hover:border-[#7f1d32] ${subCardClasses}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black">{person.name}</div>
                        <div
                          className={`mt-0.5 font-bold ${
                            darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                          }`}
                        >
                          {person.roleLabel}
                        </div>
                        <div
                          className={`mt-0.5 ${
                            darkModeActive ? 'text-neutral-200' : 'text-[#4a0e1c]'
                          }`}
                        >
                          {person.position}
                        </div>
                      </div>
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${
                          darkModeActive
                            ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                            : 'border-[#e3a7b5] bg-[#fdf2f4] text-[#5c1222]'
                        }`}
                      >
                        {person.specialty || centerName}
                      </span>
                    </div>

                    {person.schedule && (
                      <div
                        className={`mt-3 flex items-center gap-1.5 font-semibold ${
                          darkModeActive ? 'text-neutral-100' : 'text-[#3b0814]'
                        }`}
                      >
                        <Clock
                          className={`h-3.5 w-3.5 shrink-0 ${
                            darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                          }`}
                        />
                        <span>{person.schedule}</span>
                      </div>
                    )}

                    {docFin && (
                      <div
                        className={`mt-3 grid grid-cols-3 gap-1.5 rounded-xl border p-2.5 text-center text-xs ${
                          darkModeActive
                            ? 'border-[#262626] bg-[#121212] text-white'
                            : 'border-[#e3a7b5] bg-[#fdf2f4]/90 text-[#3b0814]'
                        }`}
                      >
                        <div>
                          <span
                            className={`block font-bold ${
                              darkModeActive ? 'text-neutral-300' : 'text-[#5c1222]'
                            }`}
                          >
                            {isAr ? 'إيراد' : 'Inc'}
                          </span>
                          <strong
                            className={`font-black ${
                              darkModeActive ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                            }`}
                          >
                            {docFin.income}
                          </strong>
                        </div>
                        <div>
                          <span
                            className={`block font-bold ${
                              darkModeActive ? 'text-neutral-300' : 'text-[#5c1222]'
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
                              darkModeActive ? 'text-neutral-300' : 'text-[#5c1222]'
                            }`}
                          >
                            {isAr ? 'الصافي' : 'Net'}
                          </span>
                          <strong
                            className={`font-black ${
                              darkModeActive ? 'text-[#f9dce2]' : 'text-[#4a0e1c]'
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
                      darkModeActive ? 'border-[#262626]' : 'border-[#e3a7b5]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProfileCard(person)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
                        darkModeActive
                          ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2] hover:bg-[#a8324c]/30'
                          : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222] hover:bg-[#f9dce2]'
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
                            ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2] hover:bg-[#a8324c]/30'
                            : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222] hover:bg-[#f9dce2]'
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
                          ? 'border-rose-500/45 bg-rose-950/65 text-rose-200 hover:bg-rose-900/75'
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

      {showAnnouncementsSection && (
        <section
          id="admin-announcements-manager"
          ref={announcementsManagerRef}
          className={`scroll-mt-32 text-xs ${cardClasses}`}
        >
          <div
            style={bannerStyle}
            className={`flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b px-4 py-3.5 sm:px-6 ${
              darkModeActive ? 'border-[#d89aa8]/35' : 'border-[#d89aa8]/70'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                  darkModeActive
                    ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                    : 'border-white/35 bg-white/15 text-white'
                }`}
              >
                <Megaphone className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-black text-white">
                  {isAr
                    ? 'إدارة الإعلانات والعروض والميزات المؤقتة'
                    : 'Announcements, Offers & Temporary Features'}
                </h3>
                <p
                  className={`text-[11px] font-semibold ${
                    darkModeActive ? 'text-[#f9dce2]' : 'text-[#fdf2f4]'
                  }`}
                >
                  {isAr
                    ? 'إنشاء وتعديل وحذف الإعلانات التي تظهر في واجهة المركز'
                    : 'Create, edit & manage announcements displayed across the center'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAnnouncementsExpanded((prev) => !prev)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-black transition ${
                darkModeActive
                  ? 'border-[#d89aa8]/45 bg-[#121212] text-[#f9dce2] hover:bg-[#240b12]'
                  : 'bg-white text-[#4a0e1c] hover:bg-[#fdf2f4]'
              }`}
            >
              {announcementsExpanded
                ? isAr
                  ? 'طي القسم'
                  : 'Collapse'
                : isAr
                ? 'إظهار النموذج'
                : 'Expand'}
            </button>
          </div>

          {announcementsExpanded && (
            <div id="admin-announcements" className="scroll-mt-32 p-4 sm:p-6">
              <AnnouncementsManager
                language={language}
                isDark={darkModeActive}
                cardClasses={cardClasses}
                subCardClasses={subCardClasses}
                inputClasses={effectiveInputClasses}
                onChanged={onAnnouncementsChanged}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
};
