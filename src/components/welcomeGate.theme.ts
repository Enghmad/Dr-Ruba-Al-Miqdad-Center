import type React from 'react';

export const BURGUNDY = { deep: '#4a0e1c', mid: '#7f1d32', light: '#a8324c' };
export const FIXED_DEPOSIT_SYP = 100;
export const CENTER_LOGO_IMG = '/center.png';

export const getGateTheme = (isDark: boolean) => {
  const border = isDark ? '#262626' : '#e3a7b5';
  const textPrimary = isDark ? '#fafafa' : '#0f172a';
  const textSecondary = isDark ? '#e5e5e5' : '#1e293b';
  const textMuted = isDark ? '#a3a3a3' : '#334155';
  const accent = isDark ? '#e3a7b5' : BURGUNDY.mid;

  const primaryBtn: React.CSSProperties = {
    backgroundColor: BURGUNDY.mid,
    backgroundImage: `linear-gradient(90deg, ${BURGUNDY.deep} 0%, ${BURGUNDY.mid} 55%, ${BURGUNDY.light} 100%)`,
    border: '1px solid #3b0814',
    color: '#ffffff',
  };

  return {
    border,
    accent,
    textPrimary,
    textSecondary,
    textMuted,
    outerBg: isDark ? '#000000' : '#f1e4e7',
    shellBg: isDark ? '#121212' : '#ffffff',
    panelBg: isDark ? '#171717' : '#fdf2f4',
    rowTint: isDark ? '#0a0a0a' : '#fdf2f4',
    primaryBtn,
    badgeStyle: {
      backgroundColor: isDark ? '#000000' : '#ffffff',
      borderColor: border,
    } as React.CSSProperties,
    themeBtn: {
      backgroundColor: isDark ? '#171717' : '#fdf2f4',
      color: isDark ? '#f9dce2' : '#5c1222',
      borderColor: isDark ? '#262626' : '#d89aa8',
    } as React.CSSProperties,
    inputStyle: {
      backgroundColor: isDark ? '#000000' : '#ffffff',
      color: textPrimary,
      borderColor: isDark ? '#262626' : '#94a3b8',
    } as React.CSSProperties,
    heroStyle: (isDark
      ? {
          background: 'linear-gradient(90deg, #0a0a0a 0%, #171717 55%, #2b0d16 100%)',
          color: '#fafafa',
          borderColor: border,
        }
      : {
          background: `linear-gradient(90deg, ${BURGUNDY.deep} 0%, ${BURGUNDY.mid} 52%, ${BURGUNDY.light} 100%)`,
          color: '#ffffff',
          borderColor: border,
        }) as React.CSSProperties,
    footerStyle: (isDark
      ? { background: 'linear-gradient(180deg, #1b090f 0%, #0d0608 100%)', borderColor: border }
      : { background: `linear-gradient(180deg, ${BURGUNDY.mid} 0%, ${BURGUNDY.deep} 100%)`, borderColor: '#3b0814' }) as React.CSSProperties,
    statCard: {
      backgroundColor: isDark ? 'rgba(0,0,0,0.55)' : 'rgba(59,8,20,0.45)',
      borderColor: 'rgba(249,220,226,0.35)',
    } as React.CSSProperties,
  };
};
