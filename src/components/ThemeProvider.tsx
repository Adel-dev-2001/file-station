import { useEffect, useState } from 'react';

import { ThemeProviderContext } from '@/hooks/useTheme';

import type { Theme, ThemeProviderProps } from '@/types/theme';

function readThemePreference(key: string, fallback: Theme): Theme {
  try {
    const saved = localStorage.getItem(key);
    return saved === 'light' || saved === 'dark' || saved === 'system'
      ? saved
      : fallback;
  } catch {
    return fallback;
  }
}

function saveThemePreference(key: string, value: Theme): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in private/restricted modes.
  }
}

function applyThemeClass(theme: Theme): void {
  const root = window.document.documentElement;
  root.classList.remove('light', 'dark');

  if (theme === 'system') {
    const resolved = window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
    root.classList.add(resolved);
    return;
  }

  root.classList.add(theme);
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'file-station-theme',
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() =>
    readThemePreference(storageKey, defaultTheme),
  );

  useEffect(() => {
    applyThemeClass(theme);

    if (theme !== 'system') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => applyThemeClass('system');
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const setTheme = (nextTheme: Theme) => {
    saveThemePreference(storageKey, nextTheme);
    setThemeState(nextTheme);
  };

  return (
    <ThemeProviderContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeProviderContext.Provider>
  );
}
