export interface UiThemeClasses {
  pageShell: string;
  card: string;
  subCard: string;
  elevatedCard: string;
  input: string;
  compactInput: string;
  primaryBtn: string;
  secondaryBtn: string;
  accentBtn: string;
  dangerBtn: string;
  badgeTeal: string;
  badgeEmerald: string;
  badgeAmber: string;
  badgeRose: string;
}

export function getMedicalThemeClasses(options: {
  isDark: boolean;
  isEmergency?: boolean;
}): UiThemeClasses {
  const { isDark, isEmergency = false } = options;

  if (isEmergency) {
    return {
      pageShell:
        'min-h-screen bg-gradient-to-b from-rose-950 via-rose-950/95 to-slate-950 text-rose-50 transition-colors duration-300',
      card: 'rounded-3xl border border-rose-500/35 bg-rose-900/45 text-rose-50 shadow-xl shadow-rose-950/40 backdrop-blur-md',
      subCard:
        'rounded-2xl border border-rose-400/20 bg-rose-950/55 text-rose-100',
      elevatedCard:
        'rounded-3xl border border-rose-400/30 bg-rose-900/60 text-rose-50 shadow-2xl',
      input:
        'w-full rounded-2xl border border-rose-500/35 bg-rose-950/70 px-4 py-2.5 text-sm text-rose-50 placeholder:text-rose-200/50 focus:border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-400/25 transition',
      compactInput:
        'w-full rounded-xl border border-rose-500/35 bg-rose-950/70 px-3.5 py-2 text-xs text-rose-50 placeholder:text-rose-200/50 focus:border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-400/25 transition',
      primaryBtn:
        'inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-rose-950/40 hover:bg-rose-500 active:scale-[0.99] transition',
      secondaryBtn:
        'inline-flex items-center justify-center gap-1.5 rounded-2xl border border-rose-400/30 bg-rose-900/40 px-3.5 py-2 text-xs font-bold text-rose-100 hover:bg-rose-800/50 transition',
      accentBtn:
        'inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition',
      dangerBtn:
        'inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30 transition',
      badgeTeal:
        'rounded-full border border-rose-400/30 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-100',
      badgeEmerald:
        'rounded-full border border-emerald-400/30 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200',
      badgeAmber:
        'rounded-full border border-amber-400/30 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200',
      badgeRose:
        'rounded-full border border-rose-300/40 bg-rose-500/30 px-2.5 py-0.5 text-[11px] font-bold text-white',
    };
  }

  if (isDark) {
    return {
      pageShell:
        'min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-950/35 via-slate-950 to-slate-950 text-slate-100 transition-colors duration-300',
      card: 'rounded-3xl border border-slate-800/90 bg-slate-900/80 text-slate-100 shadow-xl shadow-black/25 backdrop-blur-md',
      subCard:
        'rounded-2xl border border-slate-800/95 bg-slate-950/65 text-slate-100',
      elevatedCard:
        'rounded-3xl border border-teal-500/20 bg-gradient-to-b from-slate-900/95 to-slate-950/95 text-slate-100 shadow-2xl shadow-teal-950/20',
      input:
        'w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400/70 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition',
      compactInput:
        'w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-400/70 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition',
      primaryBtn:
        'inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-teal-950/50 hover:from-teal-500 hover:to-emerald-500 active:scale-[0.99] transition',
      secondaryBtn:
        'inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-800/70 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-teal-500/40 hover:bg-slate-800 transition',
      accentBtn:
        'inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-sky-500 active:scale-[0.99] transition',
      dangerBtn:
        'inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition',
      badgeTeal:
        'rounded-full border border-teal-500/25 bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-bold text-teal-300',
      badgeEmerald:
        'rounded-full border border-emerald-500/25 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300',
      badgeAmber:
        'rounded-full border border-amber-500/25 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300',
      badgeRose:
        'rounded-full border border-rose-500/25 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300',
    };
  }

  return {
    pageShell:
      'min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-50/80 via-slate-50 to-slate-100/80 text-slate-900 transition-colors duration-300',
    card: 'rounded-3xl border border-slate-200/90 bg-white/95 text-slate-900 shadow-lg shadow-slate-200/60 backdrop-blur-xs',
    subCard:
      'rounded-2xl border border-slate-200/85 bg-slate-50/90 text-slate-800',
    elevatedCard:
      'rounded-3xl border border-teal-600/20 bg-gradient-to-b from-white to-teal-50/35 text-slate-900 shadow-xl shadow-teal-900/5',
    input:
      'w-full rounded-2xl border border-slate-300/90 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition',
    compactInput:
      'w-full rounded-xl border border-slate-300/90 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/15 transition',
    primaryBtn:
      'inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-teal-900/15 hover:from-teal-600 hover:to-emerald-600 active:scale-[0.99] transition',
    secondaryBtn:
      'inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300/90 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-teal-600/40 hover:bg-teal-50/50 transition',
    accentBtn:
      'inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-sky-600 active:scale-[0.99] transition',
    dangerBtn:
      'inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition',
    badgeTeal:
      'rounded-full border border-teal-600/20 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800',
    badgeEmerald:
      'rounded-full border border-emerald-600/20 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800',
    badgeAmber:
      'rounded-full border border-amber-600/20 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800',
    badgeRose:
      'rounded-full border border-rose-600/20 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800',
  };
}
