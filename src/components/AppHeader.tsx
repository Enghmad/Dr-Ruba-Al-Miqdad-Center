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
    ? 'border-[#262626] bg-[#171717] text-white hover:border-[#d89aa8]/60 hover:bg-[#240d14]'
    : 'border-[#d89aa8] bg-[#fdf2f4] text-[#4a0e1c] hover:border-[#7f1d32] hover:bg-[#f9dce2] shadow-2xs';

  const burgundyGradientClass =
    'bg-linear-to-r from-[#4a0e1c] via-[#7f1d32] to-[#a8324c] text-white';

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-200 ${
        isDark
          ? 'border-[#262626] bg-linear-to-r from-black via-[#121212] to-[#240b12] text-white shadow-md'
          : 'border-[#d89aa8] bg-linear-to-r from-[#fdf2f4] via-[#f5d0d8] to-[#e3a7b5]/95 text-[#3b0814] shadow-xs'
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#5c1222]/60 ${burgundyGradientClass} shadow-sm`}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className={`text-base font-black tracking-tight sm:text-lg ${
                  isDark ? 'text-white' : 'text-[#3b0814]'
                }`}
              >
                {centerName}
              </h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                  isDark
                    ? 'border-[#d89aa8]/45 bg-[#a8324c]/20 text-[#f9dce2]'
                    : 'border-[#a8324c] bg-[#f9dce2] text-[#5c1222]'
                }`}
              >
                {roleLabel}
              </span>
              {isSyncingBackend && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    isDark
                      ? 'border-[#d89aa8]/40 bg-[#171717] text-[#f9dce2]'
                      : 'border-[#d89aa8] bg-[#fdf2f4] text-[#5c1222]'
                  }`}
                >
                  <Database
                    className={`h-3 w-3 animate-pulse ${
                      isDark ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
                    }`}
                  />
                  <span>{isAr ? 'مزامنة...' : 'Syncing...'}</span>
                </span>
              )}
            </div>
            <p
              className={`mt-0.5 text-xs ${
                isDark ? 'text-neutral-200' : 'text-[#4a0e1c]/85'
              }`}
            >
              <span
                className={`font-semibold ${
                  isDark ? 'text-white' : 'text-[#3b0814]'
                }`}
              >
                {userFullName}
              </span>
              <span
                className={`mx-1.5 ${
                  isDark ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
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
                ? 'border-rose-500/50 bg-rose-950/75 text-rose-100 hover:bg-rose-900/80'
                : 'border-rose-600/45 bg-rose-50 text-rose-900 hover:bg-rose-100'
            }`}
          >
            <ShieldAlert
              className={`h-3.5 w-3.5 ${
                isDark ? 'text-rose-300' : 'text-rose-700'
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
                <Sun className="h-3.5 w-3.5 text-[#f9dce2]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#7f1d32]" />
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
                isDark ? 'text-[#e3a7b5]' : 'text-[#7f1d32]'
              }`}
            />
            <span>{isAr ? 'EN' : 'عربي'}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className={`inline-flex items-center gap-1.5 rounded-xl border border-[#3b0814]/60 ${burgundyGradientClass} px-3.5 py-1.5 text-xs font-extrabold shadow-xs transition hover:brightness-105 active:scale-[0.99]`}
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
              ? 'border-[#d89aa8]/45 bg-[#240b12] text-[#f9dce2]'
              : 'border-[#a8324c] bg-[#fdf2f4] text-[#4a0e1c]'
          }`}
        >
          {backendError}
        </div>
      )}

      <div
        className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 border-t px-4 py-2.5 sm:px-6 ${
          isDark ? 'border-[#262626]' : 'border-[#d89aa8]/85'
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
                    ? `border border-[#3b0814]/60 ${burgundyGradientClass} shadow-xs`
                    : isDark
                    ? 'border border-[#262626] bg-[#171717] text-neutral-100 hover:border-[#d89aa8]/55 hover:bg-[#240b12] hover:text-white'
                    : 'border border-[#e3a7b5] bg-white/85 text-[#3b0814] hover:border-[#7f1d32] hover:bg-[#fdf2f4] hover:text-[#4a0e1c]'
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
                ? 'border-[#262626] bg-[#171717]'
                : 'border-[#d89aa8] bg-[#fdf2f4]'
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
                    ? `${burgundyGradientClass} shadow-2xs`
                    : isDark
                    ? 'text-neutral-200 hover:bg-[#240b12] hover:text-white'
                    : 'text-[#4a0e1c] hover:bg-[#f9dce2] hover:text-[#3b0814]'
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
