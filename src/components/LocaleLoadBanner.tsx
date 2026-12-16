import { useState, useSyncExternalStore } from 'react';

import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import {
  changeAppLanguage,
  dismissLocaleLoadError,
  getLocaleLoadError,
  normalizeSupportedLanguage,
  subscribeLocaleLoadError,
} from '@/i18n';

import type { SupportedLanguage } from '@/i18n';

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  ar: 'Arabic (العربية)',
  ru: 'Russian (Русский)',
};

export function LocaleLoadBanner() {
  const { t, i18n } = useTranslation();
  const failedLang = useSyncExternalStore(
    subscribeLocaleLoadError,
    getLocaleLoadError,
    () => null,
  );
  const [isRetrying, setIsRetrying] = useState(false);

  if (!failedLang) {
    return null;
  }

  const activeLang =
    normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language) ?? 'en';
  // Render in English when the requested locale is missing, or in the currently loaded UI language.
  const bannerLng: SupportedLanguage =
    activeLang !== failedLang &&
    i18n.hasResourceBundle(activeLang, 'translation')
      ? activeLang
      : 'en';

  const handleRetry = () => {
    if (isRetrying) {
      return;
    }
    setIsRetrying(true);
    void changeAppLanguage(failedLang).finally(() => {
      setIsRetrying(false);
    });
  };

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="locale-error-banner"
      className="border-b border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/90 dark:text-amber-100"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <AlertTriangle
            className="h-4 w-4 shrink-0 text-amber-800 dark:text-amber-300"
            aria-hidden="true"
          />
          <p className="leading-snug font-medium">
            {t('localeError.message', {
              lng: bannerLng,
              language: LANGUAGE_LABELS[failedLang],
              current: LANGUAGE_LABELS[activeLang],
            })}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleRetry}
            disabled={isRetrying}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-amber-900 focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2 focus-visible:ring-offset-amber-50 focus-visible:outline-none disabled:opacity-60 dark:bg-amber-400 dark:text-gray-950 dark:hover:bg-amber-300 dark:focus-visible:ring-amber-300 dark:focus-visible:ring-offset-amber-950"
          >
            <RefreshCw
              className={
                isRetrying ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'
              }
              aria-hidden="true"
            />
            <span>
              {isRetrying
                ? t('localeError.retrying', { lng: bannerLng })
                : t('localeError.retry', { lng: bannerLng })}
            </span>
          </button>
          <button
            type="button"
            onClick={dismissLocaleLoadError}
            aria-label={t('localeError.dismiss', { lng: bannerLng })}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-800/30 text-amber-950 transition-colors hover:bg-amber-200/70 focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2 focus-visible:ring-offset-amber-50 focus-visible:outline-none dark:border-amber-300/30 dark:text-amber-100 dark:hover:bg-amber-900/70 dark:focus-visible:ring-amber-300 dark:focus-visible:ring-offset-amber-950"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
