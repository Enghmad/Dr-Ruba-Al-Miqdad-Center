import React, { useState, useEffect, useCallback } from 'react';
import {
  Megaphone,
  Trash2,
  Power,
  ImagePlus,
  Loader2,
  Pencil,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  getAnnouncementsApiBase,
  type AnnouncementItem,
  type AnnouncementFontSize,
  type AnnouncementAlign,
  type AnnouncementTheme,
  type AnnouncementTextColor,
  type AnnouncementLineStyle,
} from './AnnouncementsSection';

type ExtendedAnnouncementTheme =
  | AnnouncementTheme
  | 'rose'
  | 'teal'
  | 'navy'
  | 'plum'
  | 'ivory';

interface AnnouncementsManagerProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  cardClasses: string;
  subCardClasses: string;
  inputClasses: string;
  onChanged?: () => void;
}

const VALID_THEMES: ExtendedAnnouncementTheme[] = [
  'burgundy',
  'gold',
  'dark',
  'rose',
  'teal',
  'navy',
  'plum',
  'ivory',
];

const getAdminHeaders = (): Record<string, string> => {
  let actorUsername = 'admin';
  let token = '';
  if (typeof window !== 'undefined') {
    token =
      window.localStorage.getItem('token') ||
      window.localStorage.getItem('auth_token') ||
      '';
    try {
      const raw = window.sessionStorage.getItem('mc_active_session_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { username?: string };
        if (parsed.username) actorUsername = parsed.username;
      }
    } catch {
      // ignore
    }
  }
  return {
    'Content-Type': 'application/json',
    'x-user-role': 'ADMIN',
    'x-actor-username': actorUsername,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function compressImageFile(file: File, maxWidth = 900, quality = 0.72): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image'));
    el.src = dataUrl;
  });

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));

  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

const defaultEndDateInput = (days = 3): string => {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const toDatetimeLocal = (iso?: string | null): string => {
  if (!iso) return defaultEndDateInput(3);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return defaultEndDateInput(3);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const openImagePreview = (src: string) => {
  if (!src) return;
  if (src.startsWith('data:image/')) {
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (win) {
      win.document.write(
        `<!doctype html><html><head><title>Preview</title><style>body{margin:0;background:#09090b;display:flex;align-items:center;justify-content:center;min-height:100vh;}img{max-width:100%;max-height:100vh;object-fit:contain;}</style></head><body><img src="${src}" alt="Preview" /></body></html>`
      );
      win.document.close();
    }
    return;
  }
  window.open(src, '_blank', 'noopener,noreferrer');
};

function parseLines(
  text: string,
  defaultSize: AnnouncementFontSize,
  defaultAlign: AnnouncementAlign
): AnnouncementLineStyle[] {
  const parts = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return parts.map((line) => ({
    text: line,
    fontSize: defaultSize,
    align: defaultAlign,
  }));
}

export const AnnouncementsManager: React.FC<AnnouncementsManagerProps> = ({
  language,
  isDark,
  cardClasses,
  subCardClasses,
  inputClasses,
  onChanged,
}) => {
  const isAr = language === 'ar';
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingActive, setEditingActive] = useState<boolean>(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'announcement' | 'offer' | 'feature'>('announcement');
  const [badgeText, setBadgeText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [endDate, setEndDate] = useState(() => defaultEndDateInput(3));
  const [compressing, setCompressing] = useState(false);

  const [fontSize, setFontSize] = useState<AnnouncementFontSize>('lg');
  const [titleFontSize, setTitleFontSize] = useState<AnnouncementFontSize>('lg');
  const [badgeFontSize, setBadgeFontSize] = useState<AnnouncementFontSize>('md');
  const [bodyFontSize, setBodyFontSize] = useState<AnnouncementFontSize>('lg');
  const [imageMaxHeight, setImageMaxHeight] = useState<'sm' | 'md' | 'lg'>('md');

  const [boldText, setBoldText] = useState(true);
  const [textAlign, setTextAlign] = useState<AnnouncementAlign>(isAr ? 'right' : 'left');
  const [bannerTheme, setBannerTheme] = useState<ExtendedAnnouncementTheme>('burgundy');
  const [textColor, setTextColor] = useState<AnnouncementTextColor>('white');
  const [lines, setLines] = useState<AnnouncementLineStyle[]>([]);

  const loadAdminItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${getAnnouncementsApiBase()}/api/admin/announcements`, {
        headers: getAdminHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminItems();
  }, [loadAdminItems]);

  const resetForm = () => {
    setEditingId(null);
    setEditingActive(true);
    setTitle('');
    setDescription('');
    setBadgeText('');
    setImageUrl('');
    setType('announcement');
    setEndDate(defaultEndDateInput(3));
    setFontSize('lg');
    setTitleFontSize('lg');
    setBadgeFontSize('md');
    setBodyFontSize('lg');
    setImageMaxHeight('md');
    setBoldText(true);
    setTextAlign(isAr ? 'right' : 'left');
    setBannerTheme('burgundy');
    setTextColor('white');
    setLines([]);
  };

  const startEditing = (item: AnnouncementItem) => {
    setEditingId(item.id);
    setEditingActive(item.is_active !== false);
    const nextDesc = item.description || '';
    setTitle(item.title || '');
    setDescription(nextDesc);
    setType(item.type === 'offer' || item.type === 'feature' ? item.type : 'announcement');
    setBadgeText(item.badge_text || '');
    setImageUrl(item.image_url || '');
    setEndDate(toDatetimeLocal(item.end_date));

    const cfg = item.style_config || {};
    const baseSize: AnnouncementFontSize =
      cfg.fontSize === 'md' || cfg.fontSize === 'lg' || cfg.fontSize === 'xl'
        ? cfg.fontSize
        : 'lg';
    const nextAlign: AnnouncementAlign =
      cfg.align === 'right' || cfg.align === 'center' || cfg.align === 'left'
        ? cfg.align
        : isAr
        ? 'right'
        : 'left';

    setFontSize(baseSize);
    setTitleFontSize(cfg.titleFontSize || baseSize);
    setBadgeFontSize(cfg.badgeFontSize || 'md');
    setBodyFontSize(cfg.bodyFontSize || baseSize);
    setImageMaxHeight(cfg.imageMaxHeight || 'md');
    setBoldText(cfg.bold !== false);
    setTextAlign(nextAlign);
    const rawTheme = cfg.theme as ExtendedAnnouncementTheme | undefined;
    setBannerTheme(
      rawTheme && VALID_THEMES.includes(rawTheme) ? rawTheme : 'burgundy'
    );
    setTextColor(
      cfg.textColor === 'white' ||
        cfg.textColor === 'gold' ||
        cfg.textColor === 'rose' ||
        cfg.textColor === 'mint' ||
        cfg.textColor === 'black'
        ? cfg.textColor
        : 'white'
    );
    setLines(
      Array.isArray(cfg.lines) && cfg.lines.length > 0
        ? cfg.lines
        : parseLines(nextDesc, cfg.bodyFontSize || baseSize, nextAlign)
    );
    setFeedback(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    setFeedback(null);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch {
      setFeedback({
        type: 'err',
        text: isAr ? 'تعذر معالجة الصورة المختارة.' : 'Could not process the selected image.',
      });
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setFeedback(null);

    const isEditing = Boolean(editingId);
    const url = isEditing
      ? `${getAnnouncementsApiBase()}/api/announcements/${encodeURIComponent(editingId!)}`
      : `${getAnnouncementsApiBase()}/api/announcements`;

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      type,
      badge_text: badgeText.trim() || null,
      image_url: imageUrl.trim() || null,
      end_date: endDate ? new Date(endDate).toISOString() : null,
      is_active: isEditing ? editingActive : true,
      style_config: {
        fontSize,
        titleFontSize,
        badgeFontSize,
        bodyFontSize,
        imageMaxHeight,
        bold: boldText,
        align: textAlign,
        theme: bannerTheme,
        textColor,
        lines: lines.length > 0 ? lines : parseLines(description, bodyFontSize, textAlign),
      },
    };

    try {
      let res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify(payload),
      });

      if (isEditing && res.status === 404) {
        res = await fetch(url, {
          method: 'PATCH',
          headers: getAdminHeaders(),
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error ||
            (isEditing
              ? isAr
                ? 'فشل تعديل الإعلان (تأكد من إعادة تشغيل السيرفر على 4000)'
                : 'Failed to update (restart server on 4000)'
              : isAr
              ? 'فشل نشر الإعلان'
              : 'Failed to publish')
        );
      }

      resetForm();
      setFeedback({
        type: 'ok',
        text: isEditing
          ? isAr
            ? 'تم حفظ تعديلات الإعلان بنجاح.'
            : 'Announcement updated.'
          : isAr
          ? 'تم نشر الإعلان المؤقت بنجاح.'
          : 'Temporary announcement published.',
      });
      await loadAdminItems();
      onChanged?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : isAr ? 'حدث خطأ' : 'Error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: AnnouncementItem) => {
    try {
      const res = await fetch(
        `${getAnnouncementsApiBase()}/api/announcements/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          headers: getAdminHeaders(),
          body: JSON.stringify({ is_active: !item.is_active }),
        }
      );
      if (res.ok) {
        if (editingId === item.id) {
          setEditingActive(!item.is_active);
        }
        await loadAdminItems();
        onChanged?.();
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(
        `${getAnnouncementsApiBase()}/api/announcements/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: getAdminHeaders(),
        }
      );
      if (res.ok) {
        if (editingId === id) {
          resetForm();
        }
        await loadAdminItems();
        onChanged?.();
      }
    } catch {
      // ignore
    }
  };

  const isDataUrlImage = imageUrl.startsWith('data:image/');

  return (
    <section className={`space-y-4 p-4 sm:p-5 ${cardClasses}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#7f1d32] dark:text-[#f9dce2]" />
          <h3 className="text-sm font-black sm:text-base">
            {isAr
              ? 'إدارة الإعلانات والعروض والميزات المؤقتة'
              : 'Manage Temporary Announcements & Offers'}
          </h3>
        </div>
        {editingId && (
          <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-black text-amber-700 dark:text-amber-300">
            {isAr ? 'وضع التعديل' : 'Editing Mode'}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isAr ? 'عنوان الإعلان أو العرض *' : 'Title *'}
          className={inputClasses}
        />

        <select
          value={type}
          onChange={(e) => setType(e.target.value as 'announcement' | 'offer' | 'feature')}
          className={inputClasses}
        >
          <option value="announcement">{isAr ? 'إعلان عام' : 'Announcement'}</option>
          <option value="offer">{isAr ? 'عرض / خصم مؤقت' : 'Temporary Offer'}</option>
          <option value="feature">{isAr ? 'ميزة مؤقتة' : 'Featured Item'}</option>
        </select>

        <input
          type="text"
          value={badgeText}
          onChange={(e) => setBadgeText(e.target.value)}
          placeholder={isAr ? 'شارة (مثال: خصم 20%)' : 'Badge (e.g. 20% OFF)'}
          className={inputClasses}
        />

        <input
          type="datetime-local"
          required
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className={inputClasses}
          title={isAr ? 'تاريخ انتهاء الصلاحية' : 'Expiration date'}
        />

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:col-span-2">
          <select
            value={fontSize}
            onChange={(e) => {
              const s = e.target.value as AnnouncementFontSize;
              setFontSize(s);
              setTitleFontSize(s);
              setBodyFontSize(s);
            }}
            className={inputClasses}
          >
            <option value="md">{isAr ? 'حجم عام متوسط' : 'Base MD'}</option>
            <option value="lg">{isAr ? 'حجم عام كبير' : 'Base LG'}</option>
            <option value="xl">{isAr ? 'حجم عام ضخم' : 'Base XL'}</option>
          </select>

          <select
            value={bannerTheme}
            onChange={(e) => setBannerTheme(e.target.value as ExtendedAnnouncementTheme)}
            className={inputClasses}
          >
            <option value="burgundy">{isAr ? 'خلفية عنابية' : 'Burgundy BG'}</option>
            <option value="gold">{isAr ? 'خلفية ذهبية' : 'Gold BG'}</option>
            <option value="dark">{isAr ? 'خلفية داكنة' : 'Dark BG'}</option>
            <option value="rose">{isAr ? 'خلفية وردية ناعمة' : 'Soft Rose BG'}</option>
            <option value="teal">{isAr ? 'خلفية زمردية طبية' : 'Medical Teal BG'}</option>
            <option value="navy">{isAr ? 'خلفية زرقاء ملكية' : 'Royal Navy BG'}</option>
            <option value="plum">{isAr ? 'خلفية بنفسجية هادئة' : 'Plum BG'}</option>
            <option value="ivory">{isAr ? 'خلفية عاجية فاتحة' : 'Ivory BG'}</option>
          </select>

          <select
            value={textColor}
            onChange={(e) => setTextColor(e.target.value as AnnouncementTextColor)}
            className={inputClasses}
          >
            <option value="white">{isAr ? 'لون خط أبيض' : 'White Text'}</option>
            <option value="gold">{isAr ? 'لون خط ذهبي' : 'Gold Text'}</option>
            <option value="rose">{isAr ? 'لون خط وردي' : 'Rose Text'}</option>
            <option value="mint">{isAr ? 'لون خط نعناعي' : 'Mint Text'}</option>
            <option value="black">{isAr ? 'لون خط أسود' : 'Black Text'}</option>
          </select>

          <select
            value={textAlign}
            onChange={(e) => setTextAlign(e.target.value as AnnouncementAlign)}
            className={inputClasses}
          >
            <option value="right">{isAr ? 'محاذاة يمين' : 'Align Right'}</option>
            <option value="center">{isAr ? 'توسيط النص' : 'Align Center'}</option>
            <option value="left">{isAr ? 'محاذاة يسار' : 'Align Left'}</option>
          </select>

          <label className="flex items-center gap-2 rounded-xl border border-black/15 px-3 py-2 text-xs font-black dark:border-white/15">
            <input
              type="checkbox"
              checked={boldText}
              onChange={(e) => setBoldText(e.target.checked)}
            />
            <span>{isAr ? 'خط عريض' : 'Bold'}</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:col-span-2">
          <select
            value={titleFontSize}
            onChange={(e) => setTitleFontSize(e.target.value as AnnouncementFontSize)}
            className={inputClasses}
          >
            <option value="md">{isAr ? 'عنوان: متوسط' : 'Title: MD'}</option>
            <option value="lg">{isAr ? 'عنوان: كبير' : 'Title: LG'}</option>
            <option value="xl">{isAr ? 'عنوان: ضخم' : 'Title: XL'}</option>
          </select>

          <select
            value={badgeFontSize}
            onChange={(e) => setBadgeFontSize(e.target.value as AnnouncementFontSize)}
            className={inputClasses}
          >
            <option value="md">{isAr ? 'شارة: صغيرة' : 'Badge: SM'}</option>
            <option value="lg">{isAr ? 'شارة: متوسطة' : 'Badge: MD'}</option>
            <option value="xl">{isAr ? 'شارة: كبيرة' : 'Badge: LG'}</option>
          </select>

          <select
            value={bodyFontSize}
            onChange={(e) => setBodyFontSize(e.target.value as AnnouncementFontSize)}
            className={inputClasses}
          >
            <option value="md">{isAr ? 'تفاصيل: متوسط' : 'Body: MD'}</option>
            <option value="lg">{isAr ? 'تفاصيل: كبير' : 'Body: LG'}</option>
            <option value="xl">{isAr ? 'تفاصيل: ضخم' : 'Body: XL'}</option>
          </select>

          <select
            value={imageMaxHeight}
            onChange={(e) => setImageMaxHeight(e.target.value as 'sm' | 'md' | 'lg')}
            className={inputClasses}
          >
            <option value="sm">{isAr ? 'صورة: صغيرة' : 'Image: Small'}</option>
            <option value="md">{isAr ? 'صورة: متوسطة' : 'Image: Medium'}</option>
            <option value="lg">{isAr ? 'صورة: كبيرة' : 'Image: Large'}</option>
          </select>
        </div>

        <textarea
          rows={3}
          value={description}
          onChange={(e) => {
            const val = e.target.value;
            setDescription(val);
            setLines(parseLines(val, bodyFontSize, textAlign));
          }}
          placeholder={
            isAr
              ? 'اكتب كل سطر في سطر مستقل للتحكم بحجمه ومحاذاة كل سطر...'
              : 'Write each line on a new line...'
          }
          className={`${inputClasses} sm:col-span-2`}
        />

        {lines.length > 0 && (
          <div
            className={`sm:col-span-2 space-y-2 rounded-xl border border-black/15 p-3 dark:border-white/15 ${subCardClasses}`}
          >
            <div className="text-xs font-black">
              {isAr ? 'تحكم بحجم ومحاذاة كل سطر:' : 'Per-line size & alignment:'}
            </div>
            {lines.map((line, idx) => (
              <div
                key={`line-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 p-2 dark:border-white/10"
              >
                <span className="min-w-0 flex-1 truncate text-xs font-bold">{line.text}</span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <select
                    value={line.fontSize || bodyFontSize}
                    onChange={(e) => {
                      const nextSize = e.target.value as AnnouncementFontSize;
                      setLines((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, fontSize: nextSize } : l))
                      );
                    }}
                    className="rounded border border-black/15 bg-white px-2 py-1 text-xs text-black dark:border-white/15 dark:bg-neutral-900 dark:text-white"
                  >
                    <option value="md">{isAr ? 'سطر متوسط' : 'MD'}</option>
                    <option value="lg">{isAr ? 'سطر كبير' : 'LG'}</option>
                    <option value="xl">{isAr ? 'سطر ضخم' : 'XL'}</option>
                  </select>
                  <select
                    value={line.align || textAlign}
                    onChange={(e) => {
                      const nextAlign = e.target.value as AnnouncementAlign;
                      setLines((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, align: nextAlign } : l))
                      );
                    }}
                    className="rounded border border-black/15 bg-white px-2 py-1 text-xs text-black dark:border-white/15 dark:bg-neutral-900 dark:text-white"
                  >
                    <option value="right">{isAr ? 'يمين' : 'Right'}</option>
                    <option value="center">{isAr ? 'وسط' : 'Center'}</option>
                    <option value="left">{isAr ? 'يسار' : 'Left'}</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition ${
              isDark
                ? 'border-[#333] bg-[#1a1a1a] text-white hover:bg-[#242424]'
                : 'border-slate-300 bg-white text-black hover:bg-slate-50'
            }`}
          >
            {compressing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            <span>{isAr ? 'اختيار صورة وضغطها' : 'Pick & Compress Image'}</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>

          <input
            type="text"
            value={isDataUrlImage ? '' : imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder={
              isDataUrlImage
                ? isAr
                  ? 'تم إرفاق صورة مضغوطة'
                  : 'Compressed image attached'
                : isAr
                ? 'أو الصق رابط صورة...'
                : 'Or paste image URL...'
            }
            className={`${inputClasses} flex-1 min-w-45`}
          />

          <button
            type="submit"
            disabled={submitting || compressing}
            style={{
              background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
              color: '#ffffff',
            }}
            className="rounded-xl px-4 py-2 text-xs font-black disabled:opacity-60"
          >
            {submitting
              ? isAr
                ? 'جاري الحفظ...'
                : 'Saving...'
              : editingId
              ? isAr
                ? 'حفظ التعديل'
                : 'Save Changes'
              : isAr
              ? 'نشر'
              : 'Publish'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-black/20 px-3 py-2 text-xs font-black hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
              <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
            </button>
          )}
        </div>

        {imageUrl && (
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <img
              src={imageUrl}
              alt="preview"
              className="h-16 w-24 rounded-lg object-cover border border-black/10"
            />
            <button
              type="button"
              onClick={() => openImagePreview(imageUrl)}
              className="inline-flex items-center gap-1 text-xs font-bold underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{isAr ? 'فتح الصورة' : 'Open Image'}</span>
            </button>
            <button
              type="button"
              onClick={() => setImageUrl('')}
              className="text-xs font-bold text-rose-600 underline"
            >
              {isAr ? 'إزالة الصورة' : 'Remove image'}
            </button>
          </div>
        )}
      </form>

      {feedback && (
        <div
          className={`rounded-xl px-3 py-2 text-xs font-bold ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="space-y-2">
        {loading && items.length === 0 ? (
          <p className="text-xs font-bold opacity-70">
            {isAr ? 'جاري التحميل...' : 'Loading...'}
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-3 p-3 text-xs ${subCardClasses}`}
            >
              <div className="min-w-0">
                <div className="font-black truncate">{item.title}</div>
                <div className="opacity-75 text-[11px]">
                  {item.type} •{' '}
                  {item.is_active
                    ? isAr
                      ? 'نشط'
                      : 'Active'
                    : isAr
                    ? 'متوقف'
                    : 'Paused'}
                  {item.end_date ? ` • ${new Date(item.end_date).toLocaleDateString()}` : ''}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startEditing(item)}
                  className="rounded-lg border border-black/15 p-1.5 hover:bg-black/5 dark:border-white/15"
                  title={isAr ? 'تعديل' : 'Edit'}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleActive(item)}
                  className="rounded-lg border border-black/15 p-1.5 hover:bg-black/5 dark:border-white/15"
                  title={isAr ? 'تفعيل/إيقاف' : 'Toggle'}
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 hover:bg-rose-500/10"
                  title={isAr ? 'حذف' : 'Delete'}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
