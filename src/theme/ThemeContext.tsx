import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import type {
  ThemeMode,
  ResolvedTheme,
} from './theme.types';

import { themes } from './themes';

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'studyhub-theme';

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
);

function getSavedTheme(): ThemeMode {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEY);

    if (
      savedTheme === 'light' ||
      savedTheme === 'dark' ||
      savedTheme === 'system'
    ) {
      return savedTheme;
    }
  } catch (error) {
    console.warn('Could not read saved theme preference.', error);
  }

  return 'system';
}

function getSystemTheme(): ResolvedTheme {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }

  return 'light';
}

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemeMode>(getSavedTheme);

  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(
    getSystemTheme,
  );

  const resolvedTheme: ResolvedTheme =
    theme === 'system' ? systemTheme : theme;

  // Watch for operating system theme changes.
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(prefers-color-scheme: dark)',
    );

    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };

    setSystemTheme(mediaQuery.matches ? 'dark' : 'light');

    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  // Apply the resolved theme globally.
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  const setTheme = (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);

    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch (error) {
      console.warn('Could not save theme preference.', error);
    }
  };
useEffect(() => {
  const root = document.documentElement;

  root.dataset.theme = resolvedTheme;
  root.style.colorScheme = resolvedTheme;

  Object.entries(themes[resolvedTheme]).forEach(([key, value]) => {
    const cssName = key.replace(
      /[A-Z]/g,
      (letter) => `-${letter.toLowerCase()}`
    );

    root.style.setProperty(`--color-${cssName}`, value);
  });
}, [resolvedTheme]);

  // Cycle: System → Light → Dark → System.
  const toggleTheme = () => {
    const nextTheme: Record<ThemeMode, ThemeMode> = {
      system: 'light',
      light: 'dark',
      dark: 'system',
    };

    setTheme(nextTheme[theme]);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useTheme must be used inside a ThemeProvider.',
    );
  }

  return context;
}
