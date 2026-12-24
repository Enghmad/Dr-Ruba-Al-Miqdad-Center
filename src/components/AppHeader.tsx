import React, { useState, useEffect } from 'react';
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

  // إغلاق قائمة التخصصات على الموبايل عند الرجوع من المتصفح أو الضغط على Escape
  useEffect(() => {
    if (!specsOpen) return;

    const handlePopState = () => setSpecsOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSpecsOpen(false);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [specsOpen]);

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
      className="border-b border-[#d89aa8]/30 px-2.5 py-2 text-white sm:px-6 sm:py-4"
    >
      <div className="mx-auto max-w-7xl space-y-2">
        {/* الصف العلوي: العنوان + شارة الدور + أزرار التحكم المضغوطة */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/15 sm:h-10 sm:w-10 sm:rounded-xl">
              <Sparkles className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-xs font-black tracking-tight sm:text-lg">
                  {centerName}
                </h1>
                <span className="shrink-0 rounded-full border border-white/25 bg-black/25 px-1.5 py-0.5 text-[9.5px] font-bold sm:px-2 sm:text-[10px]">
                  {roleBadge}
                </span>
              </div>
              <p className="hidden truncate text-[11px] text-[#f9dce2]/90 sm:block">
                {supervisorText}
              </p>
            </div>
          </div>

          {/* أزرار التحكم: صف واحد مضغوط على الموبايل */}
          <div className="flex items-center justify-between gap-1 sm:justify-end sm:gap-1.5">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={onToggleEmergency}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-rose-300/40 bg-[#7f1d32] px-2 py-1 text-[10.5px] font-black text-white transition hover:brightness-110 sm:px-2.5 sm:py-1.5 sm:text-xs"
              >
                <AlertTriangle className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                <span>{isAr ? 'طوارئ' : 'SOS'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-bold transition sm:px-2.5 sm:py-1.5 sm:text-xs ${compactActionBtn}`}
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
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-black transition sm:px-2.5 sm:py-1.5 sm:text-xs ${compactActionBtn}`}
              >
                <Languages className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                <span>{isAr ? 'EN' : 'AR'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-bold transition sm:px-2.5 sm:py-1.5 sm:text-xs ${compactActionBtn}`}
            >
              <LogOut className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span>{isAr ? 'خروج' : 'Logout'}</span>
            </button>
          </div>
        </div>

        {/* التخصصات: زر طيّ/فتح على الموبايل */}
        <div className="md:hidden">
          <button
            type="button"
            aria-expanded={specsOpen}
            onClick={() => setSpecsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-[#d89aa8]/35 bg-black/35 px-3 py-1.5 text-[11.5px] font-black"
          >
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <Stethoscope className="h-3.5 w-3.5 shrink-0 text-[#f9dce2]" />
              <span className="truncate">
                {isAr ? 'التخصص:' : 'Specialty:'}{' '}
                {activeSpecialty?.name[language] ?? ''}
              </span>
            </span>
            <span className="ms-2 flex shrink-0 items-center gap-1 text-[10.5px] text-[#f9dce2]">
              <span>{specsOpen ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'تغيير' : 'Change'}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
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
                    aria-pressed={active}
                    onClick={() => {
                      onSelectSpecialty(spec.id);
                      setSpecsOpen(false);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-start text-[11px] font-bold transition ${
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

        {/* التخصصات: شبكة على الديسكتوب */}
        <div className="hidden flex-wrap gap-2 md:flex">
          {specialties.map((spec) => {
            const active = spec.id === activeSpecialtyId;
            return (
              <button
                key={spec.id}
                type="button"
                aria-pressed={active}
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
