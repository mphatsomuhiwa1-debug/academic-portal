
import { useTheme } from './ThemeContext';
import type { ThemeMode } from './theme.types';

export function ThemeToggle() {
  const { theme, resolvedTheme, toggleTheme } = useTheme();

  const icon =
    theme === 'system'
      ? '◐'
      : resolvedTheme === 'dark'
        ? '☾'
        : '☀';

  const nextModeLabels: Record<ThemeMode, string> = {
  system: 'Light',
  light: 'Dark',
  dark: 'System',
};

const nextMode = nextModeLabels[theme];

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={`Current theme: ${theme}. Switch to ${nextMode}.`}
      aria-label={`Current theme: ${theme}. Switch to ${nextMode}.`}
      className="flex h-10 items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[var(--color-text-primary)] transition hover:opacity-80"
    >
      <span aria-hidden="true" className="text-lg">
        {icon}
      </span>

      <span className="text-xs font-medium capitalize">
        {theme}
      </span>
    </button>
  );
}
