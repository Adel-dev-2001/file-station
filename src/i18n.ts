import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '@/locales/en.json';

export const SUPPORTED_LANGUAGES = ['en', 'ar', 'ru'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_STORAGE_KEY = 'i18nextLng';
export const LOCALE_RETRY_DELAY_MS = 300;

export type LocaleResource = typeof en;

export type LocaleLoader = (
  lng: Exclude<SupportedLanguage, 'en'>,
) => Promise<LocaleResource>;

export interface LocaleLoadOptions {
  loader?: LocaleLoader;
  retryDelayMs?: number;
}

export interface InitI18nResult {
  requestedLang: SupportedLanguage;
  renderedLang: SupportedLanguage;
  failedLang: SupportedLanguage | null;
}

export interface ChangeLanguageResult {
  ok: boolean;
  requestedLang: SupportedLanguage;
  activeLang: SupportedLanguage;
}

const LAZY_LOCALE_LOADERS: Record<
  Exclude<SupportedLanguage, 'en'>,
  () => Promise<{ default: LocaleResource }>
> = {
  ar: () => import('@/locales/ar.json'),
  ru: () => import('@/locales/ru.json'),
};

const defaultLocaleLoader: LocaleLoader = async (lng) => {
  const loaded = await LAZY_LOCALE_LOADERS[lng]();
  return loaded.default;
};

let localeLoadError: SupportedLanguage | null = null;
const localeErrorListeners = new Set<() => void>();

function notifyLocaleLoadError(): void {
  for (const listener of localeErrorListeners) {
    listener();
  }
}

export function setLocaleLoadError(lng: SupportedLanguage | null): void {
  if (localeLoadError === lng) {
    return;
  }
  localeLoadError = lng;
  notifyLocaleLoadError();
}

export function getLocaleLoadError(): SupportedLanguage | null {
  return localeLoadError;
}

export function dismissLocaleLoadError(): void {
  setLocaleLoadError(null);
}

export function subscribeLocaleLoadError(listener: () => void): () => void {
  localeErrorListeners.add(listener);
  return () => {
    localeErrorListeners.delete(listener);
  };
}

function waitMs(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function normalizeSupportedLanguage(
  raw: string | null | undefined,
): SupportedLanguage | null {
  if (!raw) {
    return null;
  }
  const base = raw.trim().toLowerCase().split(/[-_]/)[0];
  if (base === 'en' || base === 'ar' || base === 'ru') {
    return base;
  }
  return null;
}

export interface LanguageDetectionEnv {
  search?: string;
  stored?: string | null;
  navigatorLanguages?: readonly string[];
  navigatorLanguage?: string;
  htmlLang?: string;
}

export function detectInitialLanguage(
  env?: LanguageDetectionEnv,
): SupportedLanguage {
  const search =
    env?.search ??
    (typeof window !== 'undefined' ? window.location.search : '');
  const queryLang = normalizeSupportedLanguage(
    new URLSearchParams(search).get('lng'),
  );
  if (queryLang) {
    return queryLang;
  }

  let stored: string | null | undefined = env?.stored;
  if (stored === undefined && typeof window !== 'undefined') {
    try {
      stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    } catch {
      stored = null;
    }
  }
  const storedLang = normalizeSupportedLanguage(stored);
  if (storedLang) {
    return storedLang;
  }

  const navLanguages =
    env?.navigatorLanguages ??
    (typeof navigator !== 'undefined' ? navigator.languages : undefined);
  if (navLanguages) {
    for (const candidate of navLanguages) {
      const matched = normalizeSupportedLanguage(candidate);
      if (matched) {
        return matched;
      }
    }
  }

  const navLang = normalizeSupportedLanguage(
    env?.navigatorLanguage ??
      (typeof navigator !== 'undefined' ? navigator.language : undefined),
  );
  if (navLang) {
    return navLang;
  }

  const htmlLang = normalizeSupportedLanguage(
    env?.htmlLang ??
      (typeof document !== 'undefined'
        ? document.documentElement.lang
        : undefined),
  );
  if (htmlLang) {
    return htmlLang;
  }

  return 'en';
}

function persistLanguage(lng: SupportedLanguage): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

function applyDocumentLanguage(lng: SupportedLanguage): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
}

export async function ensureLocaleLoaded(
  lng: SupportedLanguage,
  options?: LocaleLoadOptions,
): Promise<LocaleResource> {
  if (lng === 'en') {
    return en;
  }
  if (i18n.isInitialized && i18n.hasResourceBundle(lng, 'translation')) {
    return i18n.getResourceBundle(lng, 'translation') as LocaleResource;
  }

  const loader = options?.loader ?? defaultLocaleLoader;
  const retryDelayMs = options?.retryDelayMs ?? LOCALE_RETRY_DELAY_MS;

  let data: LocaleResource;
  try {
    data = await loader(lng);
  } catch {
    await waitMs(retryDelayMs);
    data = await loader(lng);
  }

  if (i18n.isInitialized) {
    i18n.addResourceBundle(lng, 'translation', data, true, true);
  }
  return data;
}

export async function initI18n(
  explicitLang?: SupportedLanguage,
  options?: LocaleLoadOptions,
): Promise<InitI18nResult> {
  const requestedLang = explicitLang ?? detectInitialLanguage();
  const resources: Record<string, { translation: LocaleResource }> = {
    en: { translation: en },
  };

  let renderedLang: SupportedLanguage = requestedLang;
  let failedLang: SupportedLanguage | null = null;

  if (requestedLang !== 'en') {
    try {
      resources[requestedLang] = {
        translation: await ensureLocaleLoaded(requestedLang, options),
      };
    } catch {
      // Never blank the page on a missing locale chunk; render English and preserve stored preference.
      renderedLang = 'en';
      failedLang = requestedLang;
    }
  }

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      lng: renderedLang,
      fallbackLng: 'en',
      supportedLngs: [...SUPPORTED_LANGUAGES],
      load: 'languageOnly',
      resources,
      interpolation: {
        escapeValue: false,
      },
    });
  } else {
    if (
      renderedLang !== 'en' &&
      !i18n.hasResourceBundle(renderedLang, 'translation')
    ) {
      i18n.addResourceBundle(
        renderedLang,
        'translation',
        resources[renderedLang].translation,
        true,
        true,
      );
    }
    await i18n.changeLanguage(renderedLang);
  }

  applyDocumentLanguage(renderedLang);
  if (failedLang === null) {
    persistLanguage(renderedLang);
    setLocaleLoadError(null);
  } else {
    setLocaleLoadError(failedLang);
  }

  return {
    requestedLang,
    renderedLang,
    failedLang,
  };
}

export async function changeAppLanguage(
  rawLang: string,
  options?: LocaleLoadOptions,
): Promise<ChangeLanguageResult> {
  const target = normalizeSupportedLanguage(rawLang) ?? 'en';
  const previousLang =
    normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language) ?? 'en';

  try {
    const bundle = await ensureLocaleLoaded(target, options);
    if (!i18n.hasResourceBundle(target, 'translation')) {
      i18n.addResourceBundle(target, 'translation', bundle, true, true);
    }
    await i18n.changeLanguage(target);
    applyDocumentLanguage(target);
    persistLanguage(target);
    setLocaleLoadError(null);
    return {
      ok: true,
      requestedLang: target,
      activeLang: target,
    };
  } catch {
    // Keep the current working language active and preserve stored preference on switch failure.
    setLocaleLoadError(target);
    applyDocumentLanguage(previousLang);
    return {
      ok: false,
      requestedLang: target,
      activeLang: previousLang,
    };
  }
}

export default i18n;
