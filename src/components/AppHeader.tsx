import React from 'react';
import {
  Database,
  ShieldAlert,
  Languages,
  LogOut,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import type { UserRole } from '../types/medical';

export interface AppHeaderSpecialtyItem {
  id: string;
  name: { ar: string; en: string };
}

export interface AppHeaderProps {
  language: 'ar' | 'en' | (string & {});
  isDark?: boolean;
  centerName: string;
  centerSubtitle: string;
  userRole: UserRole;
  activeViewRole: UserRole;
  roleLabel: string;
  userFullName: string;
  isSyncingBackend: boolean;
  backendError: string | null;
  activeSpecialtyId: string;
  specialties: AppHeaderSpecialtyItem[];
  onSelectSpecialty: (id: string) => void;
  adminTab: 'ALL' | 'STAFF' | 'FINANCE';
  onChangeAdminTab: (tab: 'ALL' | 'STAFF' | 'FINANCE') => void;
  onTriggerEmergencyAlert: () => void;
  onToggleTheme?: () => void;
  onToggleLanguage: () => void;
  onLogout: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  language,
  isDark = false,
  centerName,
  centerSubtitle,
  userRole,
  activeViewRole,
  roleLabel,
  userFullName,
  isSyncingBackend,
  backendError,
  activeSpecialtyId,
  specialties,
  onSelectSpecialty,
  adminTab,
  onChangeAdminTab,
  onTriggerEmergencyAlert,
  onToggleTheme,
  onToggleLanguage,
  onLogout,
}) => {
  const isAr = language === 'ar';

  const iconActionBtnClass = isDark
    ? 'border-slate-700 bg-slate-800/90 text-slate-100 hover:border-orange-400/60 hover:bg-slate-700/90'
    : 'border-orange-300 bg-orange-50 text-orange-950 hover:border-orange-500 hover:bg-orange-100 shadow-2xs';

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-200 ${
        isDark
          ? 'border-slate-800 bg-linear-to-r from-slate-950 via-slate-900 to-[#241610] text-slate-100 shadow-md'
          : 'border-orange-300 bg-linear-to-r from-orange-50 via-orange-100 to-amber-200/90 text-slate-900 shadow-xs'
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-orange-500/50 bg-linear-to-r from-orange-600 via-orange-500 to-orange-400 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className={`text-base font-black tracking-tight sm:text-lg ${
                  isDark ? 'text-white' : 'text-slate-950'
                }`}
              >
                {centerName}
              </h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                  isDark
                    ? 'border-orange-400/40 bg-orange-500/15 text-orange-200'
                    : 'border-orange-400 bg-orange-100 text-orange-900'
                }`}
              >
                {roleLabel}
              </span>
              {isSyncingBackend && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    isDark
                      ? 'border-orange-400/35 bg-slate-800 text-orange-200'
                      : 'border-orange-400 bg-orange-50 text-orange-900'
                  }`}
                >
                  <Database className="h-3 w-3 animate-pulse text-orange-500" />
                  <span>{isAr ? 'مزامنة...' : 'Syncing...'}</span>
                </span>
              )}
            </div>
            <p
              className={`mt-0.5 text-xs ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              <span
                className={`font-semibold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {userFullName}
              </span>
              <span
                className={`mx-1.5 ${
                  isDark ? 'text-orange-400' : 'text-orange-600'
                }`}
              >
                •
              </span>
              <span>{centerSubtitle}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTriggerEmergencyAlert}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
              isDark
                ? 'border-rose-500/45 bg-rose-950/70 text-rose-200 hover:bg-rose-900/75'
                : 'border-rose-500/40 bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            <ShieldAlert
              className={`h-3.5 w-3.5 ${
                isDark ? 'text-rose-300' : 'text-rose-600'
              }`}
            />
            <span>{isAr ? 'تنبيه طارئ' : 'Emergency'}</span>
          </button>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              title={
                isDark
                  ? isAr
                    ? 'الوضع النهاري'
                    : 'Light Mode'
                  : isAr
                  ? 'الوضع الداكن'
                  : 'Dark Mode'
              }
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${iconActionBtnClass}`}
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-orange-600" />
              )}
              <span>
                {isDark ? (isAr ? 'نهاري' : 'Light') : isAr ? 'داكن' : 'Dark'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleLanguage}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${iconActionBtnClass}`}
          >
            <Languages
              className={`h-3.5 w-3.5 ${
                isDark ? 'text-orange-300' : 'text-orange-600'
              }`}
            />
            <span>{isAr ? 'EN' : 'عربي'}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/50 bg-linear-to-r from-orange-600 via-orange-500 to-orange-400 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:brightness-105 active:scale-[0.99]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isAr ? 'خروج' : 'Logout'}</span>
          </button>
        </div>
      </div>

      {backendError && (
        <div
          className={`border-t px-4 py-2 text-center text-xs font-bold ${
            isDark
              ? 'border-amber-500/40 bg-amber-950/60 text-amber-200'
              : 'border-amber-400 bg-amber-50 text-amber-900'
          }`}
        >
          {backendError}
        </div>
      )}

      <div
        className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 border-t px-4 py-2.5 sm:px-6 ${
          isDark ? 'border-slate-800/90' : 'border-orange-300/80'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {specialties.map((spec) => {
            const active = spec.id === activeSpecialtyId;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => onSelectSpecialty(spec.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? 'border border-orange-500/50 bg-linear-to-r from-orange-600 via-orange-500 to-orange-400 text-white shadow-xs'
                    : isDark
                    ? 'border border-slate-700/90 bg-slate-900/85 text-slate-200 hover:border-orange-400/50 hover:bg-slate-800 hover:text-white'
                    : 'border border-orange-200 bg-white/80 text-slate-800 hover:border-orange-400 hover:bg-orange-50 hover:text-slate-950'
                }`}
              >
                {language === 'en' ? spec.name.en : spec.name.ar}
              </button>
            );
          })}
        </div>

        {userRole === 'ADMIN' && activeViewRole === 'ADMIN' && (
          <div
            className={`flex items-center gap-1 rounded-xl border p-1 text-xs font-extrabold ${
              isDark
                ? 'border-slate-700 bg-slate-900/90'
                : 'border-orange-300 bg-orange-50/90'
            }`}
          >
            {(
              [
                { id: 'ALL', ar: 'الكل', en: 'All' },
                { id: 'STAFF', ar: 'الكادر', en: 'Staff' },
                { id: 'FINANCE', ar: 'المالية', en: 'Finance' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeAdminTab(t.id)}
                className={`rounded-lg px-3 py-1 transition ${
                  adminTab === t.id
                    ? 'bg-linear-to-r from-orange-600 via-orange-500 to-orange-400 text-white shadow-2xs'
                    : isDark
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    : 'text-slate-700 hover:bg-orange-100 hover:text-slate-950'
                }`}
              >
                {isAr ? t.ar : t.en}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
};
