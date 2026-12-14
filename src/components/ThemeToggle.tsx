import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/hooks/useTheme';

import type { Theme } from '@/types/theme';

const NEXT_THEME: Record<Theme, Theme> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();

  const nextTheme = NEXT_THEME[theme];
  const currentLabel =
    theme === 'light'
      ? t('common.themeLight')
      : theme === 'dark'
        ? t('common.themeDark')
        : t('common.themeSystem');
  const nextActionLabel =
    nextTheme === 'light'
      ? t('common.switchToLightMode')
      : nextTheme === 'dark'
        ? t('common.switchToDarkMode')
        : t('common.switchToSystemMode');

  const fullLabel = `${currentLabel}. ${nextActionLabel}`;

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-white"
      title={fullLabel}
      aria-label={fullLabel}
    >
      {theme === 'light' && <Sun className="h-5 w-5" aria-hidden="true" />}
      {theme === 'dark' && <Moon className="h-5 w-5" aria-hidden="true" />}
      {theme === 'system' && <Monitor className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
}
