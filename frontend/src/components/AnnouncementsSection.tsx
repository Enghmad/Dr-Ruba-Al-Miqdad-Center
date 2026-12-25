import React, { useEffect, useState, useCallback } from 'react';
import { Megaphone, Tag, Sparkles, Clock, Maximize2, ExternalLink, X } from 'lucide-react';

export type AnnouncementFontSize = 'md' | 'lg' | 'xl';
export type AnnouncementAlign = 'right' | 'center' | 'left';
export type AnnouncementTheme = 'burgundy' | 'gold' | 'dark';
export type AnnouncementTextColor = 'white' | 'gold' | 'rose' | 'mint' | 'black';

export interface AnnouncementLineStyle {
  text: string;
  fontSize?: AnnouncementFontSize;
  align?: AnnouncementAlign;
}

export interface AnnouncementStyleConfig {
  fontSize?: AnnouncementFontSize;
  titleFontSize?: AnnouncementFontSize;
  badgeFontSize?: AnnouncementFontSize;
  bodyFontSize?: AnnouncementFontSize;
  imageMaxHeight?: 'sm' | 'md' | 'lg';
  bold?: boolean;
  align?: AnnouncementAlign;
  theme?: AnnouncementTheme;
  textColor?: AnnouncementTextColor;
  lines?: AnnouncementLineStyle[];
}

export interface AnnouncementItem {
  id: string;
  title: string;
  description?: string | null;
  type: 'announcement' | 'offer' | 'feature' | string;
  image_url?: string | null;
  badge_text?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
  created_at?: string;
  style_config?: AnnouncementStyleConfig | null;
}

interface AnnouncementsSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  cardClasses?: string;
  subCardClasses?: string;
  refreshTrigger?: number;
  variant?: 'banner' | 'section';
}

export const getAnnouncementsApiBase = (): string => {
  const envUrl =
    (import.meta as unknown as { env?: Record<string, string> })?.env?.VITE_API_URL || '';
  if (envUrl.trim()) return envUrl.trim().replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const { hostname, port, protocol } = window.location;
    if (port === '5173' || port === '4173' || port === '3000') {
      return `${protocol}//${hostname}:4000`;
    }
  }
  return '';
};

const TITLE_PX: Record<AnnouncementFontSize, number> = {
  md: 24,
  lg: 34,
  xl: 46,
};

const BADGE_PX: Record<AnnouncementFontSize, number> = {
  md: 12,
  lg: 15,
  xl: 18,
};

const BODY_PX: Record<AnnouncementFontSize, number> = {
  md: 16,
  lg: 21,
  xl: 26,
};

const IMAGE_MAX_H: Record<'sm' | 'md' | 'lg', number> = {
  sm: 200,
  md: 300,
  lg: 440,
};

const THEME_SURFACE_MAP: Record<
  AnnouncementTheme,
  { background: string; borderColor: string; defaultColor: string }
> = {
  burgundy: {
    background: 'linear-gradient(90deg, #3b0814 0%, #5c1222 55%, #1b090e 100%)',
    borderColor: '#a8324c',
    defaultColor: '#ffffff',
  },
  gold: {
    background: 'linear-gradient(90deg, #2b1d08 0%, #4a310c 55%, #1e1406 100%)',
    borderColor: '#f59e0b',
    defaultColor: '#fef3c7',
  },
  dark: {
    background: 'linear-gradient(90deg, #09090b 0%, #18181b 55%, #09090b 100%)',
    borderColor: '#52525b',
    defaultColor: '#fafafa',
  },
};

const TEXT_COLOR_HEX_MAP: Record<AnnouncementTextColor, string> = {
  white: '#ffffff',
  gold: '#fde68a',
  rose: '#fecdd3',
  mint: '#a7f3d0',
  black: '#111827',
};

function splitLines(text: string, defaultSize: AnnouncementFontSize, defaultAlign: AnnouncementAlign): AnnouncementLineStyle[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((line) => ({
    text: line,
    fontSize: defaultSize,
    align: defaultAlign,
  }));
}

export const AnnouncementsSection: React.FC<AnnouncementsSectionProps> = ({
  language,
  cardClasses = '',
  refreshTrigger = 0,
  variant = 'section',
}) => {
  const isAr = language === 'ar';
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [lightboxItem, setLightboxItem] = useState<AnnouncementItem | null>(null);

  const fetchActive = useCallback(async () => {
    try {
      const res = await fetch(`${getAnnouncementsApiBase()}/api/announcements`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      const list: AnnouncementItem[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.announcements)
        ? data.announcements
        : [];
      const now = Date.now();
      setItems(
        list.filter((item) => {
          if (item.is_active === false) return false;
          if (!item.end_date) return true;
          const exp = Date.parse(item.end_date);
          return Number.isNaN(exp) || exp > now;
        })
      );
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void fetchActive();
  }, [fetchActive, refreshTrigger]);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  if (items.length === 0) return null;

  const getTypeLabel = (type: string) => {
    if (type === 'offer') return isAr ? 'عرض مؤقت' : 'Limited Offer';
    if (type === 'feature') return isAr ? 'ميزة مؤقتة' : 'Featured';
    return isAr ? 'إعلان هام' : 'Announcement';
  };

  const openImageInNewTab = (src: string) => {
    if (src.startsWith('data:image/')) {
      const win = window.open('', '_blank', 'noopener,noreferrer');
      if (win) {
        win.document.write(
          `<!doctype html><html><head><title>Preview</title><style>body{margin:0;background:#09090b;display:flex;align-items:center;justify-content:center;min-height:100vh;}img{max-width:100%;max-height:100vh;object-fit:contain;}</style></head><body><img src="${src}" alt="Announcement" /></body></html>`
        );
        win.document.close();
      }
      return;
    }
    window.open(src, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <section
        className={
          variant === 'banner'
            ? 'w-full space-y-3'
            : `overflow-hidden space-y-3 p-3 sm:p-5 ${cardClasses}`
        }
      >
        {items.map((item) => {
          const cfg = item.style_config || {};
          const baseSize: AnnouncementFontSize =
            cfg.fontSize === 'md' || cfg.fontSize === 'lg' || cfg.fontSize === 'xl'
              ? cfg.fontSize
              : 'lg';
          const titleSize: AnnouncementFontSize = cfg.titleFontSize || baseSize;
          const badgeSize: AnnouncementFontSize = cfg.badgeFontSize || 'md';
          const bodySize: AnnouncementFontSize = cfg.bodyFontSize || baseSize;
          const imgMaxH = IMAGE_MAX_H[cfg.imageMaxHeight || 'md'];

          const alignKey: AnnouncementAlign =
            cfg.align === 'right' || cfg.align === 'center' || cfg.align === 'left'
              ? cfg.align
              : isAr
              ? 'right'
              : 'left';

          const themeKey: AnnouncementTheme =
            cfg.theme === 'burgundy' || cfg.theme === 'gold' || cfg.theme === 'dark'
              ? cfg.theme
              : 'burgundy';

          const surface = THEME_SURFACE_MAP[themeKey];
          const resolvedColor =
            cfg.textColor && TEXT_COLOR_HEX_MAP[cfg.textColor]
              ? TEXT_COLOR_HEX_MAP[cfg.textColor]
              : surface.defaultColor;

          const titleWeight = cfg.bold === false ? 500 : 900;
          const bodyWeight = cfg.bold === false ? 400 : 700;
          const justifyMeta =
            alignKey === 'center' ? 'center' : alignKey === 'left' ? 'flex-start' : 'flex-end';

          const lines: AnnouncementLineStyle[] =
            Array.isArray(cfg.lines) && cfg.lines.length > 0
              ? cfg.lines
              : item.description
              ? splitLines(item.description, bodySize, alignKey)
              : [];

          const TypeIcon = item.type === 'offer' ? Tag : item.type === 'feature' ? Sparkles : Megaphone;
          const expiryLabel = item.end_date
            ? new Date(item.end_date).toLocaleDateString(isAr ? 'ar-SY' : 'en-US', {
                month: 'short',
                day: 'numeric',
              })
            : null;

          return (
            <div
              key={item.id}
              dir="ltr"
              style={{
                background: surface.background,
                borderColor: surface.borderColor,
                color: resolvedColor,
              }}
              className="w-full rounded-2xl border-2 px-5 py-6 sm:px-8 sm:py-7 shadow-lg"
            >
              <div
                dir={isAr ? 'rtl' : 'ltr'}
                style={{ textAlign: alignKey }}
                className="flex w-full flex-col gap-4"
              >
                <div
                  style={{ justifyContent: justifyMeta }}
                  className="flex w-full flex-wrap items-center gap-2"
                >
                  <span
                    style={{ fontSize: `${BADGE_PX[badgeSize]}px` }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1 font-black text-white"
                  >
                    <TypeIcon className="h-4 w-4" />
                    {getTypeLabel(item.type)}
                  </span>
                  {item.badge_text && (
                    <span
                      style={{ fontSize: `${BADGE_PX[badgeSize]}px` }}
                      className="rounded-lg bg-amber-400 px-3 py-1 font-black text-black"
                    >
                      {item.badge_text}
                    </span>
                  )}
                  {expiryLabel && (
                    <span
                      style={{ fontSize: `${BADGE_PX[badgeSize]}px` }}
                      className="inline-flex items-center gap-1 rounded-lg bg-black/35 px-3 py-1 font-bold text-white/90"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {isAr ? `ينتهي ${expiryLabel}` : `Ends ${expiryLabel}`}
                    </span>
                  )}
                </div>

                <h2
                  style={{
                    fontSize: `${TITLE_PX[titleSize]}px`,
                    fontWeight: titleWeight,
                    color: resolvedColor,
                    textAlign: alignKey,
                    lineHeight: 1.25,
                  }}
                  className="w-full tracking-tight"
                >
                  {item.title}
                </h2>

                {lines.length > 0 && (
                  <div className="flex w-full flex-col gap-2">
                    {lines.map((line, idx) => {
                      const lAlign: AnnouncementAlign =
                        line.align === 'right' || line.align === 'center' || line.align === 'left'
                          ? line.align
                          : alignKey;
                      const lSize: AnnouncementFontSize =
                        line.fontSize === 'md' || line.fontSize === 'lg' || line.fontSize === 'xl'
                          ? line.fontSize
                          : bodySize;
                      return (
                        <p
                          key={`${idx}-${line.text.slice(0, 12)}`}
                          style={{
                            fontSize: `${BODY_PX[lSize]}px`,
                            fontWeight: bodyWeight,
                            color: resolvedColor,
                            textAlign: lAlign,
                            lineHeight: 1.6,
                          }}
                          className="w-full"
                        >
                          {line.text}
                        </p>
                      );
                    })}
                  </div>
                )}

                {item.image_url && (
                  <div
                    style={{
                      marginInlineStart:
                        alignKey === 'left' || alignKey === 'center' ? 'auto' : undefined,
                      marginInlineEnd:
                        alignKey === 'right' || alignKey === 'center' ? 'auto' : undefined,
                    }}
                    className="mt-1 w-full max-w-2xl space-y-2"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="group relative block w-full overflow-hidden rounded-xl border border-white/20 bg-black/35 text-start transition hover:border-white/50"
                      title={isAr ? 'اضغط لفتح الصورة بحجم كامل' : 'Click to open full size'}
                    >
                      <img
                        src={item.image_url}
                        alt={item.title}
                        loading="lazy"
                        style={{ maxHeight: `${imgMaxH}px` }}
                        className="w-full object-contain transition duration-200 group-hover:scale-[1.01]"
                      />
                      <span className="pointer-events-none absolute bottom-2.5 inset-e-2.5 inline-flex items-center gap-1.5 rounded-lg bg-black/75 px-3 py-1.5 text-xs font-black text-white shadow">
                        <Maximize2 className="h-3.5 w-3.5" />
                        {isAr ? 'فتح الصورة' : 'Open Image'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {lightboxItem?.image_url && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-neutral-950 text-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3">
              <h3 className="truncate text-sm font-black sm:text-base">{lightboxItem.title}</h3>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openImageInNewTab(lightboxItem.image_url!)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-black text-white transition hover:bg-white/20"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تبويب جديد' : 'New Tab'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="rounded-lg border border-white/20 bg-white/10 p-1.5 text-white transition hover:bg-rose-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-black p-3 sm:p-5">
              <img
                src={lightboxItem.image_url}
                alt={lightboxItem.title}
                className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
