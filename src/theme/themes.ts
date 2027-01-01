
import type { ResolvedTheme } from './theme.types';

export const themes: Record<
  ResolvedTheme,
  Record<string, string>
> = {
  light: {
    background: '#F3F6FB',
    surface: '#FFFFFF',
    surfaceElevated: '#F8FAFE',
    border: '#E1E8F2',

    textPrimary: '#183153',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',

    accent: '#2864C5',
    accentHover: '#1F52A8',
    accentForeground: '#FFFFFF',

    success: '#16865B',
    warning: '#D18A19',
    danger: '#D64545',
    info: '#3478C9',
    revision: '#7654B8',
  },

  dark: {
    background: '#080808',
    surface: '#111111',
    surfaceElevated: '#191919',
    border: '#292929',

    textPrimary: '#FFFFFF',
    textSecondary: '#999999',
    textMuted: '#666666',

    accent: '#FFFFFF',
    accentHover: '#E5E5E5',
    accentForeground: '#080808',

    success: '#35B982',
    warning: '#E5A83B',
    danger: '#EF6262',
    info: '#70A7E8',
    revision: '#A78BFA',
  },
};
