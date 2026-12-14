import { expect, test } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';

interface RouteMeta {
  path: string;
}

const routesMeta = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/routes.meta.json'), 'utf8'),
) as RouteMeta[];

const BASE_PATH = '/file-station';
const ALL_PATHS = [...routesMeta.map((r) => r.path), '/not-a-real-route'];

function buildUrl(routePath: string, lang = 'en'): string {
  const clean = routePath === '/' ? '/' : `${routePath}/`;
  return `${BASE_PATH}${clean}?lng=${lang}`;
}

async function createSamplePdf(pageCount: number): Promise<Buffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i += 1) {
    doc.addPage([200, 200]);
  }
  const bytes = await doc.save();
  return Buffer.from(bytes);
}

async function createTransparentCornerPng(): Promise<Buffer> {
  // 32x32 RGBA image: transparent outer border (own 8x8 JPEG DCT blocks) and red center square.
  const size = 32;
  const raw = Buffer.alloc(size * size * 4, 0);
  for (let y = 12; y < 20; y += 1) {
    for (let x = 12; x < 20; x += 1) {
      const offset = (y * size + x) * 4;
      raw[offset] = 220;
      raw[offset + 1] = 20;
      raw[offset + 2] = 60;
      raw[offset + 3] = 255;
    }
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 4 } })
    .png()
    .toBuffer();
}

test.describe('Navigation, keyboard, theme, language, and CSP guarantees', () => {
  test('skip link receives focus first and moves focus to main', async ({
    page,
  }) => {
    await page.goto(buildUrl('/'), { waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');

    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.locator('main#main-content')).toBeFocused();
  });

  test('route change moves focus to main and updates document.title', async ({
    page,
  }) => {
    await page.goto(buildUrl('/'), { waitUntil: 'networkidle' });
    const initialTitle = await page.title();

    await page.click('button[aria-controls="nav-menu-utilities"]');
    await page.getByRole('link', { name: 'Word Counter' }).click();

    await expect(
      page.getByRole('heading', { level: 1, name: 'Word & Character Counter' }),
    ).toBeVisible();
    await expect(page.locator('main#main-content')).toBeFocused();

    const updatedTitle = await page.title();
    expect(updatedTitle).not.toBe(initialTitle);
    expect(updatedTitle).toContain('Word & Character Counter');
  });

  test('Escape closes desktop nav, language, and mobile disclosure menus and returns focus to trigger', async ({
    page,
  }) => {
    await page.goto(buildUrl('/'), { waitUntil: 'networkidle' });

    // Desktop nav disclosure
    const navTrigger = page.locator(
      'button[aria-controls="nav-menu-documents"]',
    );
    await navTrigger.click();
    await expect(page.locator('#nav-menu-documents')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#nav-menu-documents')).toHaveCount(0);
    await expect(navTrigger).toBeFocused();

    // Language disclosure
    const langTrigger = page.locator('button[aria-controls="language-menu"]');
    await langTrigger.click();
    await expect(page.locator('#language-menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#language-menu')).toHaveCount(0);
    await expect(langTrigger).toBeFocused();

    // Mobile navigation disclosure
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileTrigger = page.locator(
      'button[aria-controls="mobile-navigation"]',
    );
    await mobileTrigger.click();
    await expect(page.locator('#mobile-navigation')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-navigation')).toHaveCount(0);
    await expect(mobileTrigger).toBeFocused();
  });

  test('theme persists across reload with the dark class present at DOMContentLoaded', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.addEventListener('DOMContentLoaded', () => {
        document.documentElement.dataset.darkAtDcl = String(
          document.documentElement.classList.contains('dark'),
        );
      });
    });

    await page.goto(buildUrl('/'), { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      window.localStorage.setItem('file-station-theme', 'light');
    });
    await page.reload({ waitUntil: 'networkidle' });

    // Light -> Dark toggle
    await page
      .getByRole('button', { name: /Switch to dark mode/i })
      .first()
      .click();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);

    await page.reload({ waitUntil: 'networkidle' });
    const darkAtDcl = await page.evaluate(
      () => document.documentElement.dataset.darkAtDcl,
    );
    expect(darkAtDcl).toBe('true');
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  });

  test('language persists across reloads and ?lng= overrides the active language', async ({
    page,
  }) => {
    await page.goto(buildUrl('/', 'ar'), { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    // Reload without ?lng= should retain Arabic from localStorage.
    await page.goto(`${BASE_PATH}/`, { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    // Switch to Russian via the language menu and verify persistence.
    await page.locator('button[aria-controls="language-menu"]').click();
    await page.getByRole('button', { name: 'Русский' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });

  test('emits zero console errors and zero securitypolicyviolation events on every route', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    let currentRoute = '';

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Browsers log a resource 404 status on the intentional missing-route check.
        if (currentRoute === '/not-a-real-route' && /\b404\b/.test(text)) {
          return;
        }
        consoleErrors.push(`${currentRoute}: ${text}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(`${currentRoute}: ${err.message}`);
    });

    await page.addInitScript(() => {
      const violations: string[] = [];
      (window as Window & { __cspViolations?: string[] }).__cspViolations =
        violations;
      document.addEventListener('securitypolicyviolation', (event) => {
        violations.push(
          `${event.violatedDirective}:${event.blockedURI || 'inline'}`,
        );
      });
    });

    const cspViolations: Array<{ route: string; violations: string[] }> = [];

    for (const routePath of ALL_PATHS) {
      currentRoute = routePath;
      await page.goto(buildUrl(routePath), { waitUntil: 'networkidle' });
      await page.waitForSelector('main h1');
      const routeViolations = await page.evaluate(
        () =>
          (window as Window & { __cspViolations?: string[] }).__cspViolations ??
          [],
      );
      if (routeViolations.length > 0) {
        cspViolations.push({ route: routePath, violations: routeViolations });
      }
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(cspViolations).toEqual([]);
  });
});

test.describe('End-to-end tool workflows', () => {
  test('PDF merger combines two generated PDFs into a valid download with exact page count', async ({
    page,
  }) => {
    const pdfA = await createSamplePdf(1);
    const pdfB = await createSamplePdf(2);

    await page.goto(buildUrl('/pdf-tools'), { waitUntil: 'networkidle' });
    await page.setInputFiles('#pdf-upload', [
      { name: 'one-page.pdf', mimeType: 'application/pdf', buffer: pdfA },
      { name: 'two-pages.pdf', mimeType: 'application/pdf', buffer: pdfB },
    ]);

    await expect(page.getByText('one-page.pdf')).toBeVisible();
    await expect(page.getByText('two-pages.pdf')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Merge and Download' }).click();
    const download = await downloadPromise;

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const mergedBytes = fs.readFileSync(downloadPath!);
    const mergedDoc = await PDFDocument.load(mergedBytes);
    expect(mergedDoc.getPageCount()).toBe(3);
  });

  test('Image converter flattens transparent PNG corner to white in JPG', async ({
    page,
  }) => {
    const pngBuffer = await createTransparentCornerPng();

    await page.goto(buildUrl('/image-converter'), { waitUntil: 'networkidle' });
    await page.setInputFiles('#image-upload', {
      name: 'alpha.png',
      mimeType: 'image/png',
      buffer: pngBuffer,
    });

    await page.locator('label', { hasText: 'JPEG' }).click();
    const jpgDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Convert and save image' }).click();
    const jpgDownload = await jpgDownloadPromise;
    const jpgPath = await jpgDownload.path();
    expect(jpgPath).toBeTruthy();

    const jpgMeta = await sharp(jpgPath!).metadata();
    expect(jpgMeta.format).toBe('jpeg');
    const { data: pixels, info } = await sharp(jpgPath!)
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(info.channels).toBeGreaterThanOrEqual(3);
    // Corner pixel (0, 0) must be white (allowing minor JPEG quantization tolerance).
    expect(pixels[0]).toBeGreaterThanOrEqual(250);
    expect(pixels[1]).toBeGreaterThanOrEqual(250);
    expect(pixels[2]).toBeGreaterThanOrEqual(250);
  });

  test('Image converter outputs RIFF..WEBP when WebP encoding is supported', async ({
    page,
    browserName,
  }) => {
    const pngBuffer = await createTransparentCornerPng();

    await page.goto(buildUrl('/image-converter'), { waitUntil: 'networkidle' });
    await page.setInputFiles('#image-upload', {
      name: 'alpha.png',
      mimeType: 'image/png',
      buffer: pngBuffer,
    });

    const webpRadio = page.locator('input[type="radio"][value="image/webp"]');
    if (await webpRadio.isDisabled()) {
      await expect(
        page.getByText(/WebP encoding is not supported by this browser/i),
      ).toBeVisible();
    } else {
      await page.locator('label', { hasText: 'WEBP' }).click();

      if (browserName === 'firefox') {
        // Playwright's Firefox Juggler driver does not emit page "download" events for
        // image/webp blob anchors, so inspect the real Blob handed to URL.createObjectURL
        // (avoids fetch(blob:) which connect-src 'self' intentionally blocks).
        await page.evaluate(() => {
          const origCreate = URL.createObjectURL.bind(URL);
          (
            window as Window & {
              __lastWebpBlob?: Promise<{ mime: string; bytes: number[] }>;
            }
          ).__lastWebpBlob = new Promise((resolve) => {
            URL.createObjectURL = (obj: Blob | MediaSource) => {
              if (obj instanceof Blob && obj.type === 'image/webp') {
                void obj.arrayBuffer().then((buf) => {
                  resolve({
                    mime: obj.type,
                    bytes: Array.from(new Uint8Array(buf)),
                  });
                });
                URL.createObjectURL = origCreate;
              }
              return origCreate(obj);
            };
          });
        });

        await page
          .getByRole('button', { name: 'Convert and save image' })
          .click();
        const result = await page.evaluate(
          () =>
            (
              window as Window & {
                __lastWebpBlob?: Promise<{ mime: string; bytes: number[] }>;
              }
            ).__lastWebpBlob,
        );
        expect(result).toBeTruthy();
        expect(result!.mime).toBe('image/webp');
        const webpBytes = Buffer.from(result!.bytes);
        expect(webpBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
        expect(webpBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
      } else {
        const webpDownloadPromise = page.waitForEvent('download');
        await page
          .getByRole('button', { name: 'Convert and save image' })
          .click();
        const webpDownload = await webpDownloadPromise;
        const webpPath = await webpDownload.path();
        expect(webpPath).toBeTruthy();

        const webpBytes = fs.readFileSync(webpPath!);
        expect(webpBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
        expect(webpBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
      }
    }
  });

  test('Password generator respects character options, length, empty-group guard, and copy', async ({
    page,
  }) => {
    await page.goto(buildUrl('/pass-gen'), { waitUntil: 'networkidle' });

    const passwordOutput = page.getByTestId('generated-password');
    const initial = (await passwordOutput.textContent())?.trim() ?? '';
    expect(initial).toHaveLength(16);

    // Restrict to digits only.
    await page.getByLabel('Include Uppercase (A-Z)').uncheck();
    await page.getByLabel('Include Lowercase (a-z)').uncheck();
    await page.getByLabel('Include Symbols (!@#$)').uncheck();
    const generateBtn = page.getByRole('button', {
      name: 'Generate Password',
      exact: true,
    });
    await generateBtn.click();
    const digitsOnly = (await passwordOutput.textContent())?.trim() ?? '';
    expect(digitsOnly).toMatch(/^[0-9]{16}$/);

    // Unchecking the final group shows the alert and disables generation.
    await page.getByLabel('Include Numbers (0-9)').uncheck();
    await expect(generateBtn).toBeDisabled();
    await expect(passwordOutput).toHaveAttribute('role', 'alert');

    // Re-enable letters, change length to 24, and test copy.
    await page.getByLabel('Include Uppercase (A-Z)').check();
    await page.getByLabel('Include Lowercase (a-z)').check();
    await page.getByLabel('Password Length').fill('24');
    await generateBtn.click();
    const lettersOnly = (await passwordOutput.textContent())?.trim() ?? '';
    expect(lettersOnly).toMatch(/^[A-Za-z]{24}$/);

    await page.evaluate(() => {
      (window as Window & { __copiedText?: string }).__copiedText = '';
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (value: string) => {
            (window as Window & { __copiedText?: string }).__copiedText = value;
            return Promise.resolve();
          },
        },
      });
    });

    await page.getByRole('button', { name: 'Copy to clipboard' }).click();
    await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible();
    const copied = await page.evaluate(
      () => (window as Window & { __copiedText?: string }).__copiedText,
    );
    expect(copied).toBe(lettersOnly);
  });
});
