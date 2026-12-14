import { expect, test } from '@playwright/test';

const BASE_PATH = '/file-station';

test.describe('Functional regressions', () => {
  test('QR generator handles 500, 1300 lowercase, 2000, and 3000 characters without reaching ErrorBoundary', async ({
    page,
  }) => {
    await page.goto(`${BASE_PATH}/qr-generator/?lng=en`, {
      waitUntil: 'networkidle',
    });

    const cases = [
      { value: 'a'.repeat(500), expectCanvas: true, expectAlert: false },
      { value: 'A'.repeat(1300), expectCanvas: true, expectAlert: false },
      { value: 'a'.repeat(1300), expectCanvas: false, expectAlert: true },
      { value: '9'.repeat(3000), expectCanvas: true, expectAlert: false },
      { value: 'a'.repeat(2000), expectCanvas: false, expectAlert: true },
      { value: 'a'.repeat(3000), expectCanvas: false, expectAlert: true },
    ];

    for (const item of cases) {
      await page.fill('#qr-input', item.value);
      await expect(page.getByText('Something went wrong')).toHaveCount(0);
      await expect(page.locator('canvas[role="img"]')).toHaveCount(
        item.expectCanvas ? 1 : 0,
      );
      await expect(
        page.locator('#qr-capacity-error[role="alert"]'),
      ).toHaveCount(item.expectAlert ? 1 : 0);
    }
  });

  test('JSON formatter preserves big integers and trailing decimal zeros, and clears stale output on edit', async ({
    page,
  }) => {
    await page.goto(`${BASE_PATH}/json-tool/?lng=en`, {
      waitUntil: 'networkidle',
    });

    await page.fill(
      '#json-input',
      '{"big":12345678901234567890,"dec":1.10,"sci":1e3,"neg":-0}',
    );
    await page.getByRole('button', { name: 'Format JSON' }).click();

    const output = page.getByTestId('json-output');
    await expect(output).toContainText('12345678901234567890');
    await expect(output).toContainText('1.10');
    await expect(output).toContainText('1e3');
    await expect(output).toContainText('-0');

    // Editing input clears stale valid state and output immediately.
    await page.fill('#json-input', '{"big": 1}');
    await expect(output).toHaveText('');
    await expect(page.getByText('Valid JSON')).toHaveCount(0);

    // Invalid JSON shows localized line, column, and reason (never raw engine text).
    await page.fill('#json-input', '{"a":}');
    await page.getByRole('button', { name: 'Format JSON' }).click();
    await expect(output).toContainText('Line 1, column 6: Missing value.');
  });

  test('3 MB Base64 input keeps app-owned processing under 1000 ms and shows non-blocking large-input warning', async ({
    page,
  }, testInfo) => {
    await page.goto(`${BASE_PATH}/base64-tool/?lng=en`, {
      waitUntil: 'networkidle',
    });

    const metrics = await page.evaluate(async () => {
      const payload = 'A'.repeat(3 * 1024 * 1024);
      const ta = document.getElementById('base64-input') as HTMLTextAreaElement;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        'value',
      )?.set;

      // Measure the browser's own textarea value assignment separately (informational).
      const nativeStart = performance.now();
      setter?.call(ta, payload);
      const nativeAssignMs = performance.now() - nativeStart;

      // Observe longtask entries where the engine supports PerformanceObserver('longtask').
      const longTasks: number[] = [];
      let observer: PerformanceObserver | null = null;
      try {
        observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            longTasks.push(entry.duration);
          }
        });
        observer.observe({ type: 'longtask', buffered: false });
      } catch {
        observer = null;
      }

      // React 19 flushes discrete input events synchronously, isolating app-owned
      // Base64 encoding, preview truncation, and DOM commit from WebKit's native textarea layout.
      const appStart = performance.now();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      const appWorkMs = performance.now() - appStart;

      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const paintDoneMs = performance.now() - appStart;
      observer?.disconnect();

      return {
        nativeAssignMs: Number(nativeAssignMs.toFixed(1)),
        appWorkMs: Number(appWorkMs.toFixed(1)),
        paintDoneMs: Number(paintDoneMs.toFixed(1)),
        maxLongTaskMs:
          longTasks.length > 0
            ? Number(Math.max(...longTasks).toFixed(1))
            : null,
      };
    });

    testInfo.annotations.push({
      type: 'base64-3mb-metrics',
      description: JSON.stringify(metrics),
    });

    expect(metrics.appWorkMs).toBeLessThan(1000);
    await expect(page.getByRole('status')).toContainText(
      /Large input \(over 1,000,000 characters\)/i,
      { timeout: 10_000 },
    );
    await expect(page.getByText(/Preview truncated/i)).toBeVisible({
      timeout: 10_000,
    });
  });

  test('Word Counter counts "The delay is 20 ms. Next." as 2 sentences', async ({
    page,
  }) => {
    await page.goto(`${BASE_PATH}/word-count/?lng=en`, {
      waitUntil: 'networkidle',
    });
    await page.getByLabel('Text input').fill('The delay is 20 ms. Next.');

    await expect(page.getByTestId('word-count-sentences')).toHaveText('2');
  });

  test('denied clipboard never shows "Copied!" and shows a localized error alert', async ({
    page,
  }) => {
    await page.goto(`${BASE_PATH}/base64-tool/?lng=en`, {
      waitUntil: 'networkidle',
    });

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: () => Promise.reject(new Error('Permission denied')),
        },
      });
      document.execCommand = () => false;
    });

    await page.fill('#base64-input', 'hello');
    await page.getByRole('button', { name: 'Copy to clipboard' }).click();

    await expect(page.getByText('Copied!')).toHaveCount(0);
    await expect(page.locator('p[role="alert"]')).toContainText(
      'Could not copy to clipboard',
    );
  });

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`all home page sections and headings stay visible at opacity 1 without scrolling or JS observers (reduced-motion: ${reducedMotion})`, async ({
      browser,
    }) => {
      for (const disableObserver of [false, true]) {
        const context = await browser.newContext({
          reducedMotion,
          viewport: { width: 1280, height: 800 },
        });
        try {
          if (disableObserver) {
            await context.addInitScript(() => {
              Object.defineProperty(window, 'IntersectionObserver', {
                configurable: true,
                writable: true,
                value: undefined,
              });
            });
          }

          const page = await context.newPage();
          await page.goto(`${BASE_PATH}/?lng=en`, { waitUntil: 'networkidle' });
          await page.waitForSelector('main h1');

          const report = await page.evaluate(() => {
            const sections = [...document.querySelectorAll('main section')].map(
              (sec, index) => {
                const style = window.getComputedStyle(sec);
                return {
                  index,
                  opacity: style.opacity,
                  visibility: style.visibility,
                  display: style.display,
                };
              },
            );
            const headings = [
              ...document.querySelectorAll('main section h1, main section h2'),
            ].map((heading) => {
              const style = window.getComputedStyle(heading);
              const rect = heading.getBoundingClientRect();
              return {
                text: heading.textContent?.trim() ?? '',
                opacity: style.opacity,
                visibility: style.visibility,
                width: rect.width,
                height: rect.height,
              };
            });
            return { scrollY: window.scrollY, sections, headings };
          });

          expect(report.scrollY).toBe(0);
          expect(report.sections.length).toBeGreaterThanOrEqual(7);
          for (const sec of report.sections) {
            expect(sec.opacity, `section #${sec.index}`).toBe('1');
            expect(sec.visibility, `section #${sec.index}`).toBe('visible');
            expect(sec.display, `section #${sec.index}`).not.toBe('none');
          }

          expect(report.headings.length).toBeGreaterThanOrEqual(7);
          for (const heading of report.headings) {
            expect(heading.opacity, heading.text).toBe('1');
            expect(heading.visibility, heading.text).toBe('visible');
            expect(heading.width, heading.text).toBeGreaterThan(0);
            expect(heading.height, heading.text).toBeGreaterThan(0);
          }
        } finally {
          await context.close();
        }
      }
    });
  }

  test('blocked ar and ru locale chunks fall back to English with zero page errors and recover on Retry', async ({
    browser,
  }) => {
    const cases = [
      {
        lang: 'ar',
        dir: 'rtl',
        chunkPattern: /\/assets\/ar-[^/]+\.js$/,
        expectedHeading: 'كل ما تحتاجه لإدارة',
      },
      {
        lang: 'ru',
        dir: 'ltr',
        chunkPattern: /\/assets\/ru-[^/]+\.js$/,
        expectedHeading: 'Всё необходимое для управления',
      },
    ] as const;

    for (const item of cases) {
      const context = await browser.newContext();
      try {
        const page = await context.newPage();
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.route(item.chunkPattern, (route) => route.abort());
        await page.goto(`${BASE_PATH}/?lng=${item.lang}`, {
          waitUntil: 'networkidle',
        });

        await expect(page.locator('main h1')).toContainText(
          'Everything you need to manage',
        );
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

        const banner = page.getByTestId('locale-error-banner');
        await expect(banner).toBeVisible();
        await expect(banner).toHaveAttribute('role', 'status');
        expect(pageErrors).toEqual([]);

        await page.unroute(item.chunkPattern);
        await banner.getByRole('button', { name: 'Retry' }).click();

        await expect(page.locator('html')).toHaveAttribute('lang', item.lang);
        await expect(page.locator('html')).toHaveAttribute('dir', item.dir);
        await expect(page.locator('main h1')).toContainText(
          item.expectedHeading,
        );
        await expect(banner).toHaveCount(0);
        expect(pageErrors).toEqual([]);
      } finally {
        await context.close();
      }
    }
  });

  test('switching language with a failing locale chunk keeps the UI usable and shows retryable banner', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(`${BASE_PATH}/?lng=en`, { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    const arPattern = /\/assets\/ar-[^/]+\.js$/;
    await page.route(arPattern, (route) => route.abort());

    await page.locator('button[aria-controls="language-menu"]').click();
    await page.getByRole('button', { name: 'العربية' }).click();

    const banner = page.getByTestId('locale-error-banner');
    await expect(banner).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(pageErrors).toEqual([]);

    // Dismiss hides the banner without breaking navigation.
    await banner.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(banner).toHaveCount(0);

    // Trigger again, unblock, and confirm Retry recovers.
    await page.locator('button[aria-controls="language-menu"]').click();
    await page.getByRole('button', { name: 'العربية' }).click();
    await expect(banner).toBeVisible();

    await page.unroute(arPattern);
    await banner.getByRole('button', { name: 'Retry' }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(banner).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
});
