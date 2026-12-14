import { useEffect } from 'react';

import { useTranslation } from 'react-i18next';

import { changeAppLanguage } from '@/i18n';

import type { ChangeLanguageResult } from '@/i18n';

export function useDocumentLanguage() {
  const { i18n } = useTranslation();
  const currentLang = (i18n.resolvedLanguage ?? i18n.language ?? 'en').split(
    '-',
  )[0];

  useEffect(() => {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = i18n.dir(currentLang);
  }, [currentLang, i18n]);

  const changeLanguage = (lng: string): Promise<ChangeLanguageResult> => {
    return changeAppLanguage(lng).catch(() => ({
      ok: false,
      requestedLang: 'en',
      activeLang:
        currentLang === 'ar' || currentLang === 'ru' ? currentLang : 'en',
    }));
  };

  return {
    currentLang,
    changeLanguage,
  };
}
