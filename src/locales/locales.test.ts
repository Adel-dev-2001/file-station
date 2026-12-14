import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

import ar from '@/locales/ar.json';
import en from '@/locales/en.json';
import ru from '@/locales/ru.json';
import { APP_ROUTES } from '@/routes';

function getNestedValue(
  obj: Record<string, unknown>,
  dottedKey: string,
): unknown {
  return dottedKey.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !entry.name.endsWith('.test.ts')
    ) {
      files.push(full);
    }
  }
  return files;
}

function collectUsedKeys(): Set<string> {
  const srcRoot = path.resolve(process.cwd(), 'src');
  const files = collectSourceFiles(srcRoot);
  const usedKeys = new Set<string>();

  const patterns = [
    /\bt\(\s*['"]([a-zA-Z0-9_.-]+)['"]/g,
    /\b(?:nameKey|navNameKey|titleKey|descKey|bodyKey|lastUpdatedKey|introKey|labelKey|qKey|aKey)\s*[:=]\s*['"]([a-zA-Z0-9_.-]+)['"]/g,
  ];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of patterns) {
      for (const match of content.matchAll(pattern)) {
        usedKeys.add(match[1]);
      }
    }
  }

  const routesMetaPath = path.join(srcRoot, 'routes.meta.json');
  const routesMeta = JSON.parse(
    fs.readFileSync(routesMetaPath, 'utf8'),
  ) as Array<{
    titleKey?: string;
    descKey?: string;
    navNameKey?: string;
  }>;
  for (const route of routesMeta) {
    if (route.titleKey) usedKeys.add(route.titleKey);
    if (route.descKey) usedKeys.add(route.descKey);
    if (route.navNameKey) usedKeys.add(route.navNameKey);
  }

  return usedKeys;
}

describe('i18n locales', () => {
  const enKeys = flattenKeys(en);
  const arKeys = flattenKeys(ar);
  const ruKeys = flattenKeys(ru);

  it('keeps identical key sets across en, ar, and ru locales', () => {
    expect(arKeys).toEqual(enKeys);
    expect(ruKeys).toEqual(enKeys);
  });

  it('contains no empty translation strings', () => {
    for (const [localeName, data] of [
      ['en', en],
      ['ar', ar],
      ['ru', ru],
    ] as const) {
      const checkNonEmpty = (obj: Record<string, unknown>, prefix = '') => {
        for (const [k, v] of Object.entries(obj)) {
          const full = prefix ? `${prefix}.${k}` : k;
          if (v && typeof v === 'object') {
            checkNonEmpty(v as Record<string, unknown>, full);
          } else {
            expect(typeof v, `${localeName}:${full}`).toBe('string');
            expect(
              (v as string).trim().length,
              `${localeName}:${full}`,
            ).toBeGreaterThan(0);
          }
        }
      };
      checkNonEmpty(data);
    }
  });

  it('resolves every static translation key referenced in src/', () => {
    const enKeySet = new Set(enKeys);
    const usedKeys = collectUsedKeys();
    const missing = [...usedKeys].filter((key) => !enKeySet.has(key));
    expect(missing).toEqual([]);
  });

  it('contains no unused translation keys', () => {
    const usedKeys = collectUsedKeys();
    const unused = enKeys.filter((key) => !usedKeys.has(key));
    expect(unused).toEqual([]);
  });

  it('keeps every route meta description between 70 and 160 characters in all locales', () => {
    const locales = [
      ['en', en],
      ['ar', ar],
      ['ru', ru],
    ] as const;

    for (const route of APP_ROUTES) {
      for (const [localeName, data] of locales) {
        const value = getNestedValue(data, route.descKey);
        expect(typeof value, `${localeName}:${route.path}`).toBe('string');
        const len = (value as string).length;
        expect(
          len,
          `${localeName}:${route.path} (${route.descKey}) length ${len}`,
        ).toBeGreaterThanOrEqual(70);
        expect(
          len,
          `${localeName}:${route.path} (${route.descKey}) length ${len}`,
        ).toBeLessThanOrEqual(160);
      }
    }
  });
});
