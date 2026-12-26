import React from 'react';
import {
  Sparkles,
  AlertTriangle,
  Sun,
  Moon,
  Languages,
  LogOut,
} from 'lucide-react';

interface SpecialtyItem {
  id: string;
  name: { ar: string; en: string };
}

interface AppHeaderProps {
  language: 'ar' | 'en';
  isDark: boolean;
  centerName: string;
  roleBadge: string;
  supervisorText: string;
  specialties?: SpecialtyItem[];
  activeSpecialtyId?: string;
  onSelectSpecialty?: (id: string) => void;
  onToggleEmergency: () => void;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
  onLogout: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  language,
  isDark,
  centerName,
  roleBadge,
  supervisorText,
  onToggleEmergency,
  onToggleTheme,
  onToggleLanguage,
  onLogout,
}) => {
  const isAr = language === 'ar';

  const headerBg: React.CSSProperties = isDark
    ? {
        background: 'linear-gradient(135deg, #121212 0%, #240b12 60%, #3b0814 100%)',
      }
    : {
        background: 'linear-gradient(135deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
      };

  const compactActionBtn = isDark
    ? 'border-[#d89aa8]/35 bg-[#171717]/90 text-[#f9dce2] hover:bg-[#240b12]'
    : 'border-white/35 bg-white/15 text-white hover:bg-white/25';

  return (
    <header
      style={headerBg}
      className="border-b border-[#d89aa8]/30 px-2.5 py-1.5 text-white sm:px-6 sm:py-2"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/15 sm:h-8 sm:w-8">
            <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-xs font-black tracking-tight sm:text-base">
                {centerName}
              </h1>
              <span className="shrink-0 rounded-full border border-white/25 bg-black/25 px-1.5 py-0.5 text-[9.5px] font-bold sm:px-2 sm:text-[10px]">
                {roleBadge}
              </span>
            </div>
            {supervisorText && (
              <p className="hidden truncate text-[10.5px] text-[#f9dce2]/90 sm:block">
                {supervisorText}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 sm:justify-end sm:gap-1.5">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onToggleEmergency}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-rose-300/40 bg-[#7f1d32] px-2 py-1 text-[10.5px] font-black text-white transition hover:brightness-110 sm:px-2.5 sm:text-xs"
            >
              <AlertTriangle className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span>{isAr ? 'طوارئ' : 'SOS'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-bold transition sm:px-2.5 sm:text-xs ${compactActionBtn}`}
            >
              {isDark ? (
                <Sun className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              ) : (
                <Moon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              )}
              <span>
                {isDark ? (isAr ? 'نهاري' : 'Light') : isAr ? 'ليلي' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-black transition sm:px-2.5 sm:text-xs ${compactActionBtn}`}
            >
              <Languages className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span>{isAr ? 'EN' : 'AR'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-bold transition sm:px-2.5 sm:text-xs ${compactActionBtn}`}
          >
            <LogOut className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
            <span>{isAr ? 'خروج' : 'Logout'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
