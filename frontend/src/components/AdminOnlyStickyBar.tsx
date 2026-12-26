import { useEffect, useState } from 'react';

export interface AdminNavSection {
  id: string;
  label: string;
  icon?: string;
}

const ADMIN_WINDOWS: AdminNavSection[] = [
  { id: 'admin-all', label: 'الكل', icon: '🗂️' },
  { id: 'admin-announcements', label: 'الإعلانات', icon: '📢' },
  { id: 'admin-specialties', label: 'التخصصات', icon: '🩺' },
  { id: 'admin-doctors', label: 'الأطباء', icon: '👨‍⚕️' },
  { id: 'admin-staff', label: 'الكوادر', icon: '👥' },
  { id: 'admin-patients', label: 'المرضى', icon: '🧾' },
  { id: 'admin-financials', label: 'المالية', icon: '💰' },
  { id: 'admin-users', label: 'الحسابات', icon: '🔐' },
];

interface AdminOnlyStickyBarProps {
  isAdmin: boolean;
  sections?: AdminNavSection[];
  activeId?: string;
  onSelect?: (id: string) => void;
  mode?: 'scroll' | 'tabs';
  headerHeight?: number;
  darkMode?: boolean;
  pinMode?: 'fixed' | 'sticky';
  enableScrollSpy?: boolean;
}

export default function AdminOnlyStickyBar({
  isAdmin,
  sections = ADMIN_WINDOWS,
  activeId,
  onSelect,
  mode = 'scroll',
  headerHeight = 72,
  darkMode = true,
  pinMode = 'fixed',
  enableScrollSpy = true,
}: AdminOnlyStickyBarProps) {
  const [currentId, setCurrentId] = useState<string>(activeId || sections[0]?.id || '');
  const [measuredTop, setMeasuredTop] = useState<number>(headerHeight);

  useEffect(() => {
    if (activeId) setCurrentId(activeId);
  }, [activeId]);

  useEffect(() => {
    if (!isAdmin || pinMode !== 'fixed') return;

    const updateHeaderOffset = () => {
      const headerEl = document.querySelector('header');
      if (headerEl) {
        const rect = headerEl.getBoundingClientRect();
        const nextTop = rect.bottom > 0 ? rect.bottom : rect.height;
        setMeasuredTop(Math.max(0, Math.round(nextTop)));
      } else {
        setMeasuredTop(headerHeight);
      }
    };

    updateHeaderOffset();
    window.addEventListener('resize', updateHeaderOffset);
    window.addEventListener('scroll', updateHeaderOffset, { passive: true });

    let observer: ResizeObserver | null = null;
    const headerEl = document.querySelector('header');
    if (headerEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateHeaderOffset);
      observer.observe(headerEl);
    }

    return () => {
      window.removeEventListener('resize', updateHeaderOffset);
      window.removeEventListener('scroll', updateHeaderOffset);
      observer?.disconnect();
    };
  }, [isAdmin, pinMode, headerHeight]);

  useEffect(() => {
    if (!isAdmin || !enableScrollSpy || mode !== 'scroll') return;

    const handleScrollSpy = () => {
      const offset = (pinMode === 'fixed' ? measuredTop : headerHeight) + 96;
      let activeCandidate = sections[0]?.id || '';

      for (const sec of sections) {
        if (sec.id === 'admin-all') continue;
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset) {
          activeCandidate = sec.id;
        }
      }

      if (window.scrollY < 120 && sections[0]?.id === 'admin-all') {
        activeCandidate = 'admin-all';
      }

      if (activeCandidate) {
        setCurrentId(activeCandidate);
      }
    };

    handleScrollSpy();
    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollSpy);
  }, [isAdmin, enableScrollSpy, mode, pinMode, measuredTop, headerHeight, sections]);

  if (!isAdmin) return null;

  const goToSection = (id: string) => {
    setCurrentId(id);
    onSelect?.(id);

    if (mode === 'scroll') {
      if (id === 'admin-all') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;
      const offset = (pinMode === 'fixed' ? measuredTop : headerHeight) + 64;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const positionClasses =
    pinMode === 'fixed' ? 'fixed inset-x-0 z-40' : 'sticky z-30';

  const topStyle =
    pinMode === 'fixed'
      ? { top: `${measuredTop}px` }
      : { top: `${headerHeight}px` };

  return (
    <div
      dir="rtl"
      style={topStyle}
      className={`${positionClasses} backdrop-blur-md border-b transition-colors ${
        darkMode
          ? 'bg-[#1b0b10]/95 border-[#7a1628]/45 shadow-[0_6px_24px_rgba(0,0,0,0.45)]'
          : 'bg-[#fff7f8]/95 border-[#7a1628]/20 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2">
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar">
          {sections.map((sec) => {
            const active = currentId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => goToSection(sec.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer border ${
                  active
                    ? 'bg-[#7a1628] text-white border-[#a8243d] shadow-sm'
                    : darkMode
                      ? 'bg-white/6 text-rose-100/90 border-white/10 hover:bg-[#7a1628]/35 hover:text-white'
                      : 'bg-white text-[#5c1120] border-[#7a1628]/15 hover:bg-rose-100/80'
                }`}
              >
                {sec.icon ? <span>{sec.icon}</span> : null}
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
