import fs from 'fs';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n, {
  changeAppLanguage,
  detectInitialLanguage,
  dismissLocaleLoadError,
  getLocaleLoadError,
  initI18n,
  LANGUAGE_STORAGE_KEY,
  normalizeSupportedLanguage,
  subscribeLocaleLoadError,
} from '@/i18n';
import ar from '@/locales/ar.json';
import en from '@/locales/en.json';
import ru from '@/locales/ru.json';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe('lazy i18n initialization, switching, and failure recovery', () => {
  beforeEach(() => {
    dismissLocaleLoadError();
    if (i18n.isInitialized) {
      i18n.removeResourceBundle('ar', 'translation');
      i18n.removeResourceBundle('ru', 'translation');
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    dismissLocaleLoadError();
  });

  it('normalizes regional language tags and falls back to null for unsupported codes', () => {
    expect(normalizeSupportedLanguage('en-US')).toBe('en');
    expect(normalizeSupportedLanguage('ar-EG')).toBe('ar');
    expect(normalizeSupportedLanguage('ru_RU')).toBe('ru');
    expect(normalizeSupportedLanguage('fr-FR')).toBeNull();
    expect(normalizeSupportedLanguage('')).toBeNull();
  });

  it('detects language in priority order: querystring > localStorage > navigator > htmlTag > en', () => {
    expect(
      detectInitialLanguage({
        search: '?lng=ar',
        stored: 'ru',
        navigatorLanguages: ['en-US'],
        htmlLang: 'en',
      }),
    ).toBe('ar');

    expect(
      detectInitialLanguage({
        search: '',
        stored: 'ru-RU',
        navigatorLanguages: ['ar-EG'],
        htmlLang: 'en',
      }),
    ).toBe('ru');

    expect(
      detectInitialLanguage({
        search: '',
        stored: null,
        navigatorLanguages: ['fr-FR', 'ar-SA'],
        htmlLang: 'en',
      }),
    ).toBe('ar');

    expect(
      detectInitialLanguage({
        search: '',
        stored: null,
        navigatorLanguages: ['de-DE'],
        navigatorLanguage: 'de-DE',
        htmlLang: 'en',
      }),
    ).toBe('en');
  });

  it('keeps only the active locale loaded initially and dynamically loads others on switch', async () => {
    const initResult = await initI18n('en');
    expect(initResult).toEqual({
      requestedLang: 'en',
      renderedLang: 'en',
      failedLang: null,
    });
    expect(i18n.resolvedLanguage).toBe('en');
    expect(i18n.hasResourceBundle('en', 'translation')).toBe(true);
    expect(i18n.hasResourceBundle('ar', 'translation')).toBe(false);
    expect(i18n.hasResourceBundle('ru', 'translation')).toBe(false);
    expect(i18n.t('home.tag')).toBe(en.home.tag);

    const arResult = await changeAppLanguage('ar');
    expect(arResult).toEqual({
      ok: true,
      requestedLang: 'ar',
      activeLang: 'ar',
    });
    expect(i18n.resolvedLanguage).toBe('ar');
    expect(i18n.hasResourceBundle('ar', 'translation')).toBe(true);
    expect(i18n.t('home.tag')).toBe(ar.home.tag);

    const ruResult = await changeAppLanguage('ru');
    expect(ruResult).toEqual({
      ok: true,
      requestedLang: 'ru',
      activeLang: 'ru',
    });
    expect(i18n.resolvedLanguage).toBe('ru');
    expect(i18n.hasResourceBundle('ru', 'translation')).toBe(true);
    expect(i18n.t('home.tag')).toBe(ru.home.tag);
  });

  it('retries a failing dynamic locale import once and succeeds on retry', async () => {
    let attempts = 0;
    const loader = vi.fn(async (lng: 'ar' | 'ru') => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('Transient chunk failure');
      }
      return lng === 'ar' ? ar : ru;
    });

    const docEl = { lang: 'en', dir: 'ltr' };
    const storage = createMemoryStorage();
    vi.stubGlobal('document', { documentElement: docEl });
    vi.stubGlobal('window', {
      location: { search: '' },
      localStorage: storage,
    });

    const result = await initI18n('ar', { loader, retryDelayMs: 0 });
    expect(loader).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      requestedLang: 'ar',
      renderedLang: 'ar',
      failedLang: null,
    });
    expect(getLocaleLoadError()).toBeNull();
    expect(docEl).toEqual({ lang: 'ar', dir: 'rtl' });
    expect(storage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
    expect(i18n.t('home.tag')).toBe(ar.home.tag);
  });

  it('falls back to English without overwriting stored language when retry still fails', async () => {
    const loader = vi.fn(async () => {
      throw new Error('Failed to fetch dynamically imported module');
    });

    const docEl = { lang: 'ar', dir: 'rtl' };
    const storage = createMemoryStorage({ [LANGUAGE_STORAGE_KEY]: 'ar' });
    vi.stubGlobal('document', { documentElement: docEl });
    vi.stubGlobal('window', {
      location: { search: '' },
      localStorage: storage,
    });

    const listener = vi.fn();
    const unsubscribe = subscribeLocaleLoadError(listener);
    try {
      const result = await initI18n('ar', { loader, retryDelayMs: 0 });
      expect(loader).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        requestedLang: 'ar',
        renderedLang: 'en',
        failedLang: 'ar',
      });
      expect(i18n.resolvedLanguage).toBe('en');
      expect(i18n.t('home.tag')).toBe(en.home.tag);
      expect(docEl).toEqual({ lang: 'en', dir: 'ltr' });
      // Stored preference must stay untouched so the next visit retries Arabic.
      expect(storage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
      expect(getLocaleLoadError()).toBe('ar');
      expect(listener).toHaveBeenCalled();

      dismissLocaleLoadError();
      expect(getLocaleLoadError()).toBeNull();
      expect(storage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
    } finally {
      unsubscribe();
    }
  });

  it('keeps the current language and reports failure when changeAppLanguage fails', async () => {
    const docEl = { lang: 'en', dir: 'ltr' };
    const storage = createMemoryStorage({ [LANGUAGE_STORAGE_KEY]: 'ar' });
    vi.stubGlobal('document', { documentElement: docEl });
    vi.stubGlobal('window', {
      location: { search: '' },
      localStorage: storage,
    });

    await initI18n('ar', { loader: async () => ar, retryDelayMs: 0 });
    expect(i18n.resolvedLanguage).toBe('ar');

    const failingLoader = vi.fn(async () => {
      throw new Error('Network aborted');
    });

    const result = await changeAppLanguage('ru', {
      loader: failingLoader,
      retryDelayMs: 0,
    });

    expect(failingLoader).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      ok: false,
      requestedLang: 'ru',
      activeLang: 'ar',
    });
    expect(i18n.resolvedLanguage).toBe('ar');
    expect(docEl).toEqual({ lang: 'ar', dir: 'rtl' });
    expect(storage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
    expect(getLocaleLoadError()).toBe('ru');
  });

  it('excludes non-default locale bundles from the initial landing JS chunk when dist/ exists', (ctx) => {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
      if (process.env.CI === 'true') {
        expect.fail(
          'dist/index.html is missing in CI. Run `npm run build` before `npm test`.',
        );
      }
      ctx.skip(
        'dist/ not built; run `npm run build` before running this check',
      );
    }

    const indexHtml = fs.readFileSync(indexPath, 'utf8');
    const rawBase = process.env.VITE_BASE_PATH || '/file-station/';
    const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const escapedBase = normalizedBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const entryMatch = indexHtml.match(
      new RegExp(
        `<script\\s+type="module"[^>]+src="${escapedBase}(assets/index-[^"]+\\.js)"`,
        'i',
      ),
    );
    expect(entryMatch).not.toBeNull();

    const entryJs = fs.readFileSync(path.join(distDir, entryMatch![1]), 'utf8');
    // Arabic and Russian locale payloads must live in lazy chunks, not the initial bundle.
    expect(entryJs).not.toContain(ar.home.subtitle);
    expect(entryJs).not.toContain(ru.home.subtitle);

    const assets = fs.readdirSync(path.join(distDir, 'assets'));
    expect(assets.some((f) => /^ar-[A-Za-z0-9_-]+\.js$/.test(f))).toBe(true);
    expect(assets.some((f) => /^ru-[A-Za-z0-9_-]+\.js$/.test(f))).toBe(true);
  });
});
