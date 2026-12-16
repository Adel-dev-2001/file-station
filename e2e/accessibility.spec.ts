import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';

import type { Locator, Page } from '@playwright/test';

interface RouteMeta {
  path: string;
}

const routesMeta = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/routes.meta.json'), 'utf8'),
) as RouteMeta[];

const BASE_PATH = '/file-station';
const ALL_PATHS = [...routesMeta.map((r) => r.path), '/not-a-real-route'];
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const SAMPLE_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

interface FocusStyleSnapshot {
  outlineStyle: string;
  outlineWidth: string;
  outlineColor: string;
  boxShadow: string;
  borderTopColor: string;
  borderRightColor: string;
  borderBottomColor: string;
  borderLeftColor: string;
  borderTopWidth: string;
  borderRightWidth: string;
  borderBottomWidth: string;
  borderLeftWidth: string;
  backgroundColor: string;
}

interface FocusCheckResult {
  key: string;
  hasVisibleChange: boolean;
}

declare global {
  interface Window {
    __unfocusedStyles?: WeakMap<Element, FocusStyleSnapshot>;
  }
}

function buildUrl(routePath: string, lang = 'en'): string {
  const clean = routePath === '/' ? '/' : `${routePath}/`;
  return `${BASE_PATH}${clean}?lng=${lang}`;
}

async function applyTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.addInitScript((selectedTheme: string) => {
    window.localStorage.setItem('file-station-theme', selectedTheme);
  }, theme);
}

async function expectZeroAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

async function snapshotUnfocusedStyles(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const map = new WeakMap<Element, FocusStyleSnapshot>();
    const all = document.querySelectorAll('*');
    for (const node of all) {
      const s = window.getComputedStyle(node);
      map.set(node, {
        outlineStyle: s.outlineStyle,
        outlineWidth: s.outlineWidth,
        outlineColor: s.outlineColor,
        boxShadow: s.boxShadow,
        borderTopColor: s.borderTopColor,
        borderRightColor: s.borderRightColor,
        borderBottomColor: s.borderBottomColor,
        borderLeftColor: s.borderLeftColor,
        borderTopWidth: s.borderTopWidth,
        borderRightWidth: s.borderRightWidth,
        borderBottomWidth: s.borderBottomWidth,
        borderLeftWidth: s.borderLeftWidth,
        backgroundColor: s.backgroundColor,
      });
    }
    window.__unfocusedStyles = map;
  });
}

async function checkActiveElementFocusChange(
  page: Page,
): Promise<FocusCheckResult | null> {
  return page.evaluate(async () => {
    // Allow CSS focus transitions (e.g. transition-shadow / transition-colors) to advance.
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );

    const el = document.activeElement;
    if (!el || el === document.body || el.tagName === 'HTML') {
      return null;
    }

    const snapshots = window.__unfocusedStyles;
    const hasNodeFocusChange = (node: Element): boolean => {
      const before = snapshots?.get(node);
      if (!before) return false;
      const after = window.getComputedStyle(node);

      const outlineVisible =
        after.outlineStyle !== 'none' &&
        Number.parseFloat(after.outlineWidth) > 0 &&
        after.outlineColor !== 'rgba(0, 0, 0, 0)';
      const outlineChanged =
        outlineVisible &&
        (after.outlineStyle !== before.outlineStyle ||
          after.outlineWidth !== before.outlineWidth ||
          after.outlineColor !== before.outlineColor);

      const shadowChanged =
        after.boxShadow !== 'none' && after.boxShadow !== before.boxShadow;

      const borderChanged =
        (after.borderTopColor !== before.borderTopColor &&
          Number.parseFloat(after.borderTopWidth) > 0) ||
        (after.borderRightColor !== before.borderRightColor &&
          Number.parseFloat(after.borderRightWidth) > 0) ||
        (after.borderBottomColor !== before.borderBottomColor &&
          Number.parseFloat(after.borderBottomWidth) > 0) ||
        (after.borderLeftColor !== before.borderLeftColor &&
          Number.parseFloat(after.borderLeftWidth) > 0);

      const bgChanged = after.backgroundColor !== before.backgroundColor;

      return outlineChanged || shadowChanged || borderChanged || bgChanged;
    };

    // Inspect the focused element and up to 3 ancestors to detect focus-within styling
    // while ignoring static card shadows (whose BEFORE and AFTER boxShadow are identical).
    let changed = false;
    let cursor: Element | null = el;
    for (let depth = 0; depth < 4 && cursor; depth += 1) {
      if (hasNodeFocusChange(cursor)) {
        changed = true;
        break;
      }
      cursor = cursor.parentElement;
    }

    const buildDomPath = (node: Element): string => {
      const segments: string[] = [];
      let current: Element | null = node;
      while (current) {
        let index = 0;
        let sibling = current.previousElementSibling;
        while (sibling) {
          index += 1;
          sibling = sibling.previousElementSibling;
        }
        const idPart = current.id ? `#${current.id}` : '';
        segments.push(`${current.tagName}${idPart}[${index}]`);
        current = current.parentElement;
      }
      return segments.reverse().join('>');
    };

    return {
      key: buildDomPath(el),
      hasVisibleChange: changed,
    };
  });
}

test.describe('WCAG 2A/2AA axe-core audits', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`reports zero axe violations across all 13 routes and 404 (${theme})`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await applyTheme(page, theme);

      for (const routePath of ALL_PATHS) {
        await page.goto(buildUrl(routePath), { waitUntil: 'networkidle' });
        await page.waitForSelector('main h1');
        const results = await new AxeBuilder({ page })
          .withTags(WCAG_TAGS)
          .analyze();
        expect(
          results.violations,
          `axe violations on ${routePath} (${theme})`,
        ).toEqual([]);
      }
    });

    test(`reports zero axe violations across interactive states (${theme})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await applyTheme(page, theme);

      // Desktop nav disclosure open
      await page.goto(buildUrl('/'), { waitUntil: 'networkidle' });
      await page.click('button[aria-controls="nav-menu-documents"]');
      await expect(page.locator('#nav-menu-documents')).toBeVisible();
      await expectZeroAxeViolations(page);

      // Language menu open
      await page.click('button[aria-controls="language-menu"]');
      await expect(page.locator('#language-menu')).toBeVisible();
      await expectZeroAxeViolations(page);

      // Image converter loaded
      await page.goto(buildUrl('/image-converter'), {
        waitUntil: 'networkidle',
      });
      await page.setInputFiles('#image-upload', {
        name: 'sample.png',
        mimeType: 'image/png',
        buffer: SAMPLE_PNG_BUFFER,
      });
      await expect(
        page.locator('input[type="radio"][value="image/jpeg"]'),
      ).toBeAttached();
      await expectZeroAxeViolations(page);

      // Extension tools file loaded
      await page.goto(buildUrl('/extension-tools'), {
        waitUntil: 'networkidle',
      });
      await page.setInputFiles('#ext-upload', {
        name: 'document.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('sample'),
      });
      await expect(page.locator('#new-extension-input')).toBeVisible();
      await expectZeroAxeViolations(page);

      // QR over-capacity alert
      await page.goto(buildUrl('/qr-generator'), { waitUntil: 'networkidle' });
      await page.fill('#qr-input', 'a'.repeat(1300));
      await expect(page.locator('#qr-capacity-error')).toBeVisible();
      await expectZeroAxeViolations(page);

      // Locale-load failure fallback banner
      const arPattern = /\/assets\/ar-[^/]+\.js$/;
      await page.route(arPattern, (route) => route.abort());
      try {
        await page.goto(buildUrl('/', 'ar'), { waitUntil: 'networkidle' });
        await expect(page.getByTestId('locale-error-banner')).toBeVisible();
        await expectZeroAxeViolations(page);
      } finally {
        await page.unroute(arPattern);
      }
    });

    test(`reports zero axe violations with mobile menu open (${theme})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await applyTheme(page, theme);
      await page.goto(buildUrl('/'), { waitUntil: 'networkidle' });
      await page.click('button[aria-controls="mobile-navigation"]');
      await expect(page.locator('#mobile-navigation')).toBeVisible();
      await expectZeroAxeViolations(page);
    });
  }

  for (const lang of ['ar', 'ru'] as const) {
    test(`reports zero axe violations across all 13 routes and 404 (light, ${lang})`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await applyTheme(page, 'light');

      for (const routePath of ALL_PATHS) {
        await page.goto(buildUrl(routePath, lang), {
          waitUntil: 'networkidle',
        });
        await page.waitForSelector('main h1');
        await expect(page.locator('html')).toHaveAttribute(
          'dir',
          lang === 'ar' ? 'rtl' : 'ltr',
        );
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        const results = await new AxeBuilder({ page })
          .withTags(WCAG_TAGS)
          .analyze();
        expect(
          results.violations,
          `axe violations on ${routePath} (light, ${lang})`,
        ).toEqual([]);
      }
    });
  }
});

test.describe('Before/after focus-indicator verification', () => {
  test('focus detector flags a textarea with outline-none focus:ring-0 inside a shadowed card', async ({
    page,
  }) => {
    await page.setContent(`
      <!doctype html>
      <html>
        <head>
          <style>
            .card {
              padding: 16px;
              background: #ffffff;
              box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
            }
            .outline-none { outline: none; }
            .focus\\:ring-0:focus { outline: none; box-shadow: none; }
          </style>
        </head>
        <body>
          <div class="card">
            <textarea
              id="unfocused-style-trap"
              class="outline-none focus:ring-0"
              style="border: 1px solid #d1d5db; background: #ffffff; box-shadow: none;"
            ></textarea>
          </div>
        </body>
      </html>
    `);

    await snapshotUnfocusedStyles(page);
    await page.keyboard.press('Tab');
    const result = await checkActiveElementFocusChange(page);

    expect(result).not.toBeNull();
    expect(result?.key).toContain('TEXTAREA#unfocused-style-trap');
    expect(result?.hasVisibleChange).toBe(false);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`keyboard Tab traversal produces a real visible style change on every interactive element (${theme})`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await applyTheme(page, theme);

      const MAX_TAB_STOPS = 150;
      const missingFocus: Array<{ route: string; target: string }> = [];
      const incompleteCycles: Array<{ route: string; visitedCount: number }> =
        [];

      for (const routePath of ALL_PATHS) {
        await page.goto(buildUrl(routePath), { waitUntil: 'networkidle' });
        await page.waitForSelector('main h1');
        await snapshotUnfocusedStyles(page);

        let firstKey: string | null = null;
        let completedCycle = false;
        const visited = new Set<string>();

        for (let step = 0; step < MAX_TAB_STOPS; step += 1) {
          await page.keyboard.press('Tab');
          const info = await checkActiveElementFocusChange(page);
          if (!info) {
            if (firstKey !== null) {
              completedCycle = true;
            }
            break;
          }
          if (firstKey === null) {
            firstKey = info.key;
          } else if (info.key === firstKey) {
            completedCycle = true;
            break;
          }

          if (!visited.has(info.key)) {
            visited.add(info.key);
            if (!info.hasVisibleChange) {
              missingFocus.push({ route: routePath, target: info.key });
            }
          }
        }

        if (!completedCycle || firstKey === null) {
          incompleteCycles.push({
            route: routePath,
            visitedCount: visited.size,
          });
        }
      }

      expect(incompleteCycles).toEqual([]);
      expect(missingFocus).toEqual([]);
    });
  }
});

async function createSamplePdfBuffer(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  return Buffer.from(await doc.save());
}

async function checkControlFocusNotClipped(
  page: Page,
  locator: Locator,
): Promise<string[]> {
  await locator.scrollIntoViewIfNeeded();
  // Enter keyboard modality across Chromium, Firefox, and WebKit before focusing.
  await page.keyboard.press('Tab');
  const handle = await locator.elementHandle();
  if (!handle) {
    return ['Control element not found'];
  }

  await page.evaluate((el) => {
    (el as HTMLElement).focus({ preventScroll: false });
  }, handle);

  return page.evaluate((el) => {
    const htmlEl = el as HTMLElement;
    // Hidden sr-only inputs (e.g. Image format radios) render their focus ring on the wrapping label.
    let visualEl: HTMLElement = htmlEl;
    const rawRect = htmlEl.getBoundingClientRect();
    if (
      htmlEl.classList.contains('sr-only') ||
      (rawRect.width <= 2 && rawRect.height <= 2)
    ) {
      let parent = htmlEl.parentElement;
      while (parent && parent !== document.body) {
        const pcs = getComputedStyle(parent);
        if (
          (pcs.boxShadow && pcs.boxShadow !== 'none') ||
          (pcs.outlineStyle !== 'none' &&
            Number.parseFloat(pcs.outlineWidth) > 0)
        ) {
          visualEl = parent;
          break;
        }
        parent = parent.parentElement;
      }
    }

    const vcs = getComputedStyle(visualEl);
    const rect = visualEl.getBoundingClientRect();

    let outlineExpand = 0;
    if (vcs.outlineStyle === 'auto') {
      outlineExpand = Math.max(
        3,
        (Number.parseFloat(vcs.outlineWidth) || 0) +
          Math.max(0, Number.parseFloat(vcs.outlineOffset) || 0),
      );
    } else if (vcs.outlineStyle !== 'none') {
      const ow = Number.parseFloat(vcs.outlineWidth) || 0;
      const oo = Number.parseFloat(vcs.outlineOffset) || 0;
      if (ow > 0) {
        outlineExpand = ow + Math.max(0, oo);
      }
    }

    let shadowExpand = 0;
    if (vcs.boxShadow && vcs.boxShadow !== 'none') {
      const layers: string[] = [];
      let current = '';
      let depth = 0;
      for (const ch of vcs.boxShadow) {
        if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        if (ch === ',' && depth === 0) {
          layers.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      if (current.trim()) layers.push(current.trim());

      for (const layer of layers) {
        if (/\binset\b/.test(layer)) continue;
        const pxValues = layer
          .replace(/(?:rgba?|oklch|color)\([^)]*\)/g, '')
          .match(/-?\d+(?:\.\d+)?px/g);
        if (pxValues && pxValues.length >= 2) {
          const ox = Math.abs(Number.parseFloat(pxValues[0]) || 0);
          const oy = Math.abs(Number.parseFloat(pxValues[1]) || 0);
          const blur = Math.max(0, Number.parseFloat(pxValues[2] ?? '0') || 0);
          const spread = Math.max(
            0,
            Number.parseFloat(pxValues[3] ?? '0') || 0,
          );
          shadowExpand = Math.max(
            shadowExpand,
            Math.max(ox, oy) + spread + blur,
          );
        }
      }
    }

    const isRange =
      htmlEl.tagName === 'INPUT' && htmlEl.getAttribute('type') === 'range';
    // Enforce at least 4px focus-ring clearance (and 6px for range thumbs/outline-offset: 4px)
    // so clipping is caught even when an engine uses synthetic focus heuristics.
    const minRing = isRange ? 6 : 4;
    const expandH = Math.max(outlineExpand, shadowExpand, minRing);
    const expandV = Math.max(outlineExpand, shadowExpand, minRing);

    const ringRect = {
      left: rect.left - expandH,
      right: rect.right + expandH,
      top: rect.top - expandV,
      bottom: rect.bottom + expandV,
    };

    const elRadii = {
      tl: Number.parseFloat(vcs.borderTopLeftRadius) || 0,
      tr: Number.parseFloat(vcs.borderTopRightRadius) || 0,
      br: Number.parseFloat(vcs.borderBottomRightRadius) || 0,
      bl: Number.parseFloat(vcs.borderBottomLeftRadius) || 0,
    };

    const issues: string[] = [];
    let ancestor = visualEl.parentElement;
    while (ancestor && ancestor !== document.documentElement) {
      const acs = getComputedStyle(ancestor);
      const clipsX = acs.overflowX !== 'visible';
      const clipsY = acs.overflowY !== 'visible';
      if (clipsX || clipsY) {
        const ar = ancestor.getBoundingClientRect();
        const bTop = Number.parseFloat(acs.borderTopWidth) || 0;
        const bRight = Number.parseFloat(acs.borderRightWidth) || 0;
        const bBottom = Number.parseFloat(acs.borderBottomWidth) || 0;
        const bLeft = Number.parseFloat(acs.borderLeftWidth) || 0;
        const clipBox = {
          left: ar.left + bLeft,
          right: ar.right - bRight,
          top: ar.top + bTop,
          bottom: ar.bottom - bBottom,
        };

        if (clipsX && ringRect.left < clipBox.left - 0.5) {
          issues.push(
            `left clipped by ${(clipBox.left - ringRect.left).toFixed(1)}px`,
          );
        }
        if (clipsX && ringRect.right > clipBox.right + 0.5) {
          issues.push(
            `right clipped by ${(ringRect.right - clipBox.right).toFixed(1)}px`,
          );
        }
        if (clipsY && ringRect.top < clipBox.top - 0.5) {
          issues.push(
            `top clipped by ${(clipBox.top - ringRect.top).toFixed(1)}px`,
          );
        }
        if (clipsY && ringRect.bottom > clipBox.bottom + 0.5) {
          issues.push(
            `bottom clipped by ${(ringRect.bottom - clipBox.bottom).toFixed(1)}px`,
          );
        }

        if (clipsX && clipsY) {
          const corners = [
            {
              name: 'top-left',
              r: Math.max(
                0,
                (Number.parseFloat(acs.borderTopLeftRadius) || 0) -
                  Math.max(bTop, bLeft),
              ),
              cx: clipBox.left,
              cy: clipBox.top,
              dx: 1,
              dy: 1,
              px: ringRect.left + Math.min(elRadii.tl, 12) * 0.293,
              py: ringRect.top + Math.min(elRadii.tl, 12) * 0.293,
            },
            {
              name: 'top-right',
              r: Math.max(
                0,
                (Number.parseFloat(acs.borderTopRightRadius) || 0) -
                  Math.max(bTop, bRight),
              ),
              cx: clipBox.right,
              cy: clipBox.top,
              dx: -1,
              dy: 1,
              px: ringRect.right - Math.min(elRadii.tr, 12) * 0.293,
              py: ringRect.top + Math.min(elRadii.tr, 12) * 0.293,
            },
            {
              name: 'bottom-right',
              r: Math.max(
                0,
                (Number.parseFloat(acs.borderBottomRightRadius) || 0) -
                  Math.max(bBottom, bRight),
              ),
              cx: clipBox.right,
              cy: clipBox.bottom,
              dx: -1,
              dy: -1,
              px: ringRect.right - Math.min(elRadii.br, 12) * 0.293,
              py: ringRect.bottom - Math.min(elRadii.br, 12) * 0.293,
            },
            {
              name: 'bottom-left',
              r: Math.max(
                0,
                (Number.parseFloat(acs.borderBottomLeftRadius) || 0) -
                  Math.max(bBottom, bLeft),
              ),
              cx: clipBox.left,
              cy: clipBox.bottom,
              dx: 1,
              dy: -1,
              px: ringRect.left + Math.min(elRadii.bl, 12) * 0.293,
              py: ringRect.bottom - Math.min(elRadii.bl, 12) * 0.293,
            },
          ];

          for (const corner of corners) {
            if (corner.r <= 2) continue;
            const centerX = corner.cx + corner.dx * corner.r;
            const centerY = corner.cy + corner.dy * corner.r;
            const inQuadX =
              corner.dx > 0 ? corner.px < centerX : corner.px > centerX;
            const inQuadY =
              corner.dy > 0 ? corner.py < centerY : corner.py > centerY;
            if (inQuadX && inQuadY) {
              const dist = Math.hypot(corner.px - centerX, corner.py - centerY);
              if (dist > corner.r + 0.5) {
                issues.push(
                  `${corner.name} rounded corner clipped by ${(dist - corner.r).toFixed(1)}px`,
                );
              }
            }
          }
        }
      }
      ancestor = ancestor.parentElement;
    }

    return issues;
  }, handle);
}

test.describe('Card focus-ring and slider clipping guards', () => {
  for (const lang of ['en', 'ar'] as const) {
    test(`first and last interactive controls of every tool card and sliders at min/max are not clipped (${lang})`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      const samplePdf = await createSamplePdfBuffer();
      const failures: Array<{ target: string; issues: string[] }> = [];

      const scenarios: Array<{
        name: string;
        path: string;
        setup: () => Promise<void>;
        slider?: { selector: string; min: string; max: string };
      }> = [
        {
          name: 'json-tool',
          path: '/json-tool',
          setup: async () => {
            await page.fill('#json-input', '{"a":1,"b":2}');
            await page.locator('main button').first().click();
            await expect(page.getByTestId('json-output')).toContainText('"a"');
          },
        },
        {
          name: 'pdf-tools',
          path: '/pdf-tools',
          setup: async () => {
            await page.setInputFiles('#pdf-upload', [
              {
                name: 'first.pdf',
                mimeType: 'application/pdf',
                buffer: samplePdf,
              },
              {
                name: 'second.pdf',
                mimeType: 'application/pdf',
                buffer: samplePdf,
              },
            ]);
            await expect(page.locator('main ul li')).toHaveCount(2);
          },
        },
        {
          name: 'image-converter',
          path: '/image-converter',
          setup: async () => {
            await page.setInputFiles('#image-upload', {
              name: 'tiny.png',
              mimeType: 'image/png',
              buffer: SAMPLE_PNG_BUFFER,
            });
            await page.locator('label:has(input[value="image/jpeg"])').click();
            await expect(page.locator('#image-quality')).toBeVisible();
          },
          slider: { selector: '#image-quality', min: '10', max: '100' },
        },
        {
          name: 'extension-tools',
          path: '/extension-tools',
          setup: async () => {
            await page.setInputFiles('#ext-upload', {
              name: 'notes.txt',
              mimeType: 'text/plain',
              buffer: Buffer.from('hello'),
            });
            await page.fill('#new-extension-input', 'md');
          },
        },
        {
          name: 'qr-generator',
          path: '/qr-generator',
          setup: async () => {
            await page.fill('#qr-input', 'https://example.com');
            await expect(page.locator('canvas')).toBeVisible();
          },
          slider: { selector: '#qr-size', min: '128', max: '512' },
        },
        {
          name: 'pass-gen',
          path: '/pass-gen',
          setup: async () => {
            await expect(page.getByTestId('generated-password')).toBeVisible();
          },
          slider: { selector: '#password-length', min: '6', max: '64' },
        },
        {
          name: 'base64-tool',
          path: '/base64-tool',
          setup: async () => {
            await page.fill('#base64-input', 'File Station');
          },
        },
        {
          name: 'url-tool',
          path: '/url-tool',
          setup: async () => {
            await page.fill('#url-input', 'https://example.com/?q=hello world');
          },
        },
        {
          name: 'word-count',
          path: '/word-count',
          setup: async () => {
            await page.fill('#word-count-input', 'Hello world. Second line.');
          },
        },
      ];

      const expectedDir = lang === 'ar' ? 'rtl' : 'ltr';

      for (const scenario of scenarios) {
        await page.goto(buildUrl(scenario.path, lang), {
          waitUntil: 'networkidle',
        });
        await page.waitForSelector('main h1');
        // Fail loudly if a locale fails to load and silently falls back to English LTR.
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(page.locator('html')).toHaveAttribute('dir', expectedDir);
        await scenario.setup();

        const cards = page.locator('main div.rounded-3xl.border');
        const cardCount = await cards.count();
        expect(cardCount, `Expected cards on ${scenario.name}`).toBeGreaterThan(
          0,
        );

        if (scenario.name === 'json-tool') {
          // Verify Card still clips the JSON footer bar to its rounded corners.
          const footerClipping = await cards.first().evaluate((card) => {
            const cs = getComputedStyle(card);
            return {
              overflow: cs.overflow,
              radius: Number.parseFloat(cs.borderBottomLeftRadius) || 0,
            };
          });
          expect(footerClipping.overflow).toBe('hidden');
          expect(footerClipping.radius).toBeGreaterThanOrEqual(24);
        }

        for (let ci = 0; ci < cardCount; ci += 1) {
          const card = cards.nth(ci);
          const controls = card.locator(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          );
          const ctrlCount = await controls.count();
          if (ctrlCount === 0) continue;

          const targets = ctrlCount === 1 ? [0] : [0, ctrlCount - 1];
          for (const idx of targets) {
            const label = `${scenario.name} [${lang}] card#${ci} ${idx === 0 ? 'first' : 'last'}`;
            const issues = await checkControlFocusNotClipped(
              page,
              controls.nth(idx),
            );
            if (issues.length > 0) {
              failures.push({ target: label, issues });
            }
          }
        }

        if (scenario.slider) {
          for (const [edge, value] of [
            ['min', scenario.slider.min],
            ['max', scenario.slider.max],
          ] as const) {
            const slider = page.locator(scenario.slider.selector);
            await slider.fill(value);
            const issues = await checkControlFocusNotClipped(page, slider);
            if (issues.length > 0) {
              failures.push({
                target: `${scenario.name} [${lang}] slider ${edge}=${value}`,
                issues,
              });
            }
          }
        }
      }

      expect(failures).toEqual([]);
    });
  }
});
