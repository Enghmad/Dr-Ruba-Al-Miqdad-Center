import React, { useState } from 'react';
import {
  Sparkles,
  AlertTriangle,
  Sun,
  Moon,
  Languages,
  LogOut,
  ChevronDown,
  Stethoscope,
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
  specialties: SpecialtyItem[];
  activeSpecialtyId: string;
  onSelectSpecialty: (id: string) => void;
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
  specialties,
  activeSpecialtyId,
  onSelectSpecialty,
  onToggleEmergency,
  onToggleTheme,
  onToggleLanguage,
  onLogout,
}) => {
  const isAr = language === 'ar';
  const [specsOpen, setSpecsOpen] = useState(false);

  const activeSpecialty =
    specialties.find((s) => s.id === activeSpecialtyId) || specialties[0];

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
      className="border-b border-[#d89aa8]/30 px-3 py-2.5 text-white sm:px-6 sm:py-4"
    >
      <div className="mx-auto max-w-7xl space-y-2.5">
        {/* الصف العلوي: العنوان + شارة الدور + أزرار التحكم المضغوطة */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 sm:h-10 sm:w-10">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="truncate text-sm font-black tracking-tight sm:text-lg">
                  {centerName}
                </h1>
                <span className="rounded-full border border-white/25 bg-black/25 px-2 py-0.5 text-[10px] font-bold">
                  {roleBadge}
                </span>
              </div>
              <p className="hidden truncate text-[11px] text-[#f9dce2]/90 sm:block">
                {supervisorText}
              </p>
            </div>
          </div>

          {/* أزرار التحكم: صف واحد مضغوط على الموبايل */}
          <div className="flex items-center justify-between gap-1.5 sm:justify-end">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleEmergency}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300/40 bg-[#7f1d32] px-2 py-1 text-[11px] font-black text-white transition hover:brightness-110"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{isAr ? 'طوارئ' : 'SOS'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${compactActionBtn}`}
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Moon className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="hidden xs:inline sm:inline">
                  {isDark ? (isAr ? 'نهاري' : 'Light') : isAr ? 'ليلي' : 'Dark'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleLanguage}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-black transition ${compactActionBtn}`}
              >
                <Languages className="h-3.5 w-3.5 shrink-0" />
                <span>{isAr ? 'EN' : 'AR'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${compactActionBtn}`}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>{isAr ? 'خروج' : 'Logout'}</span>
            </button>
          </div>
        </div>

        {/* التخصصات: زر طيّ/فتح على الموبايل، وشريط أفقي/شبكة على الديسكتوب */}
        <div className="md:hidden">
          <button
            type="button"
            onClick={() => setSpecsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-[#d89aa8]/35 bg-black/35 px-3 py-2 text-xs font-black"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Stethoscope className="h-3.5 w-3.5 shrink-0 text-[#f9dce2]" />
              <span>
                {isAr ? 'التخصص:' : 'Specialty:'}{' '}
                {activeSpecialty?.name[language] ?? ''}
              </span>
            </span>
            <span className="flex items-center gap-1 text-[11px] text-[#f9dce2]">
              <span>{specsOpen ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'تغيير' : 'Change'}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  specsOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {specsOpen && (
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#d89aa8]/25 bg-[#121212]/95 p-2">
              {specialties.map((spec) => {
                const active = spec.id === activeSpecialtyId;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => {
                      onSelectSpecialty(spec.id);
                      setSpecsOpen(false);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-right text-[11px] font-bold transition ${
                      active
                        ? 'bg-[#a8324c] text-white'
                        : 'bg-[#1b1b1b] text-[#f9dce2] hover:bg-[#2a1017]'
                    }`}
                  >
                    {spec.name[language]}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden flex-wrap gap-2 md:flex">
          {specialties.map((spec) => {
            const active = spec.id === activeSpecialtyId;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => onSelectSpecialty(spec.id)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-black transition ${
                  active
                    ? 'border-white bg-white text-[#4a0e1c]'
                    : 'border-[#d89aa8]/35 bg-black/25 text-white hover:bg-black/40'
                }`}
              >
                {spec.name[language]}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
