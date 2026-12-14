import { describe, expect, it } from 'vitest';

import { getOgLocale } from '@/hooks/usePageMeta';

describe('getOgLocale', () => {
  it('maps supported base languages and regional variants to Open Graph locales', () => {
    expect(getOgLocale('en')).toBe('en_US');
    expect(getOgLocale('en-GB')).toBe('en_US');
    expect(getOgLocale('ar')).toBe('ar_AR');
    expect(getOgLocale('ar-EG')).toBe('ar_AR');
    expect(getOgLocale('ru')).toBe('ru_RU');
    expect(getOgLocale('ru-RU')).toBe('ru_RU');
  });

  it('falls back to en_US for unknown or undefined languages', () => {
    expect(getOgLocale('fr')).toBe('en_US');
    expect(getOgLocale('')).toBe('en_US');
    expect(getOgLocale(undefined)).toBe('en_US');
  });
});
