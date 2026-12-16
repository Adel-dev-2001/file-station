import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import vm from 'vm';

import routesMeta from '@/routes.meta.json';

import {
  buildThemeInitScript,
  computeCspSha256,
  inlineThemeInitHtml,
  inlineThemeInitPlugin,
} from '../vite.theme-init';

interface PrerenderModule {
  prerender: (options?: {
    distDir?: string;
    siteUrl?: string;
    silent?: boolean;
  }) => { routeCount: number; writtenRoutes: string[] };
}

async function loadPrerenderModule(): Promise<PrerenderModule> {
  const modulePath = '../scripts/prerender.mjs';
  return (await import(/* @vite-ignore */ modulePath)) as PrerenderModule;
}

function assertPageHasValidThemeInitCsp(
  html: string,
  label: string,
  expectedScript?: string,
): { scriptBody: string; computedHash: string } {
  expect(html, `${label}: external theme-init.js must be removed`).not.toMatch(
    /theme-init\.js/i,
  );

  const cspMatch = html.match(
    /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"\s*\/?>/i,
  );
  expect(cspMatch, `${label}: missing CSP meta tag`).not.toBeNull();

  const cspContent = cspMatch![1];
  const scriptSrc = cspContent
    .split(';')
    .map((part) => part.trim())
    .find((part) => /^script-src\b/i.test(part));

  expect(scriptSrc, `${label}: missing script-src directive`).toBeTruthy();
  expect(
    scriptSrc,
    `${label}: script-src must never allow unsafe-inline`,
  ).not.toMatch(/'unsafe-inline'/i);

  const inlineScripts: string[] = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptRe.exec(html)) !== null) {
    const attrs = match[1];
    const hasSrc = /\bsrc\s*=/i.test(attrs);
    const isJsonLd = /\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs);
    if (!hasSrc && !isJsonLd) {
      inlineScripts.push(match[2]);
    }
  }

  expect(
    inlineScripts,
    `${label}: expected exactly one executable inline script`,
  ).toHaveLength(1);

  const scriptBody = inlineScripts[0];
  expect(
    scriptBody,
    `${label}: inline script must contain theme init`,
  ).toContain('file-station-theme');
  if (expectedScript !== undefined) {
    expect(scriptBody, `${label}: inline script body mismatch`).toBe(
      expectedScript,
    );
  }

  const computedHash = computeCspSha256(scriptBody);
  expect(scriptSrc, `${label}: CSP script-src hash mismatch`).toContain(
    `'${computedHash}'`,
  );

  return { scriptBody, computedHash };
}

function runInlineInitInSandbox(
  scriptBody: string,
  env: {
    search?: string;
    storedLang?: string | null;
    navigatorLanguages?: string[];
    navigatorLanguage?: string;
    htmlLang?: string;
  },
) {
  const appended: Array<{
    tag: string;
    rel: string;
    href: string;
    attrs: Record<string, string>;
  }> = [];
  const classes = new Set<string>();

  const storage = new Map<string, string>();
  if (env.storedLang) {
    storage.set('i18nextLng', env.storedLang);
  }

  const sandbox = {
    URLSearchParams,
    window: {
      location: { search: env.search ?? '' },
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
      },
      matchMedia: () => ({ matches: false }),
    },
    navigator: {
      languages: env.navigatorLanguages ?? [],
      language: env.navigatorLanguage ?? '',
    },
    document: {
      documentElement: {
        lang: env.htmlLang ?? 'en',
        classList: {
          remove: (...names: string[]) =>
            names.forEach((n) => classes.delete(n)),
          add: (...names: string[]) => names.forEach((n) => classes.add(n)),
        },
      },
      createElement: (tag: string) => {
        const el = {
          tag,
          rel: '',
          href: '',
          attrs: {} as Record<string, string>,
          setAttribute(name: string, value: string) {
            el.attrs[name] = value;
          },
        };
        return el;
      },
      head: {
        appendChild: (el: (typeof appended)[number]) => appended.push(el),
      },
    },
  };

  vm.runInNewContext(scriptBody, sandbox);
  return { appended, classes: [...classes] };
}

describe('inline theme-init CSP hash and locale preloading', () => {
  it('inlines theme-init and computes a matching sha256 hash via the Vite transformIndexHtml plugin', () => {
    const sourceHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'index.html'),
      'utf8',
    );
    const plugin = inlineThemeInitPlugin();
    const hook = plugin.transformIndexHtml;
    expect(hook).toBeTruthy();

    const handler =
      typeof hook === 'function'
        ? hook
        : hook && 'handler' in hook
          ? hook.handler
          : hook?.transform;
    expect(typeof handler).toBe('function');

    const devTransformed = inlineThemeInitHtml(sourceHtml);
    assertPageHasValidThemeInitCsp(
      devTransformed,
      'transformed index.html (dev)',
      buildThemeInitScript(),
    );

    const buildChunks = {
      ar: '/file-station/assets/ar-test.js',
      ru: '/file-station/assets/ru-test.js',
    };
    const buildTransformed = inlineThemeInitHtml(sourceHtml, buildChunks);
    assertPageHasValidThemeInitCsp(
      buildTransformed,
      'transformed index.html (build)',
      buildThemeInitScript(buildChunks),
    );
  });

  it('preloads only the matching non-English locale chunk in priority order', () => {
    const script = buildThemeInitScript({
      ar: '/file-station/assets/ar-hash.js',
      ru: '/file-station/assets/ru-hash.js',
    });

    const queryAr = runInlineInitInSandbox(script, {
      search: '?lng=ar-EG',
      storedLang: 'ru',
      navigatorLanguages: ['en-US'],
    });
    expect(queryAr.appended).toHaveLength(1);
    expect(queryAr.appended[0].rel).toBe('modulepreload');
    expect(queryAr.appended[0].href).toBe('/file-station/assets/ar-hash.js');
    expect(queryAr.appended[0].attrs.crossorigin).toBe('');

    const storedRu = runInlineInitInSandbox(script, {
      storedLang: 'ru-RU',
      navigatorLanguages: ['ar-SA'],
    });
    expect(storedRu.appended).toHaveLength(1);
    expect(storedRu.appended[0].href).toBe('/file-station/assets/ru-hash.js');

    const navAr = runInlineInitInSandbox(script, {
      navigatorLanguages: ['fr-FR', 'ar-SA'],
    });
    expect(navAr.appended).toHaveLength(1);
    expect(navAr.appended[0].href).toBe('/file-station/assets/ar-hash.js');

    const english = runInlineInitInSandbox(script, {
      search: '?lng=en',
      storedLang: 'ar',
    });
    expect(english.appended).toHaveLength(0);
  });

  it('preserves the exact inline script and matching sha256 CSP hash on every prerendered route and 404.html', async () => {
    const { prerender } = await loadPrerenderModule();
    const sourceHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'index.html'),
      'utf8',
    );
    const chunks = {
      ar: '/file-station/assets/ar-demo.js',
      ru: '/file-station/assets/ru-demo.js',
    };
    const transformed = inlineThemeInitHtml(sourceHtml, chunks);
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-csp-'));

    try {
      fs.writeFileSync(path.join(tmpDist, 'index.html'), transformed, 'utf8');
      prerender({
        distDir: tmpDist,
        siteUrl: 'https://adel-dev-2001.github.io/file-station',
        silent: true,
      });

      const htmlPaths = [
        path.join(tmpDist, 'index.html'),
        ...routesMeta
          .filter((route) => route.path !== '/')
          .map((route) =>
            path.join(
              tmpDist,
              route.path.replace(/^\/+|\/+$/g, ''),
              'index.html',
            ),
          ),
        path.join(tmpDist, '404.html'),
      ];

      expect(htmlPaths).toHaveLength(routesMeta.length + 1);
      const expectedScript = buildThemeInitScript(chunks);
      for (const htmlPath of htmlPaths) {
        const html = fs.readFileSync(htmlPath, 'utf8');
        assertPageHasValidThemeInitCsp(
          html,
          path.relative(tmpDist, htmlPath),
          expectedScript,
        );
      }
    } finally {
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
  });

  it('matches the sha256 hash in built dist/ HTML files and headers and preloads real locale chunks', (ctx) => {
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

    expect(fs.existsSync(path.join(distDir, 'theme-init.js'))).toBe(false);

    const htmlPaths = [
      indexPath,
      ...routesMeta
        .filter((route) => route.path !== '/')
        .map((route) =>
          path.join(
            distDir,
            route.path.replace(/^\/+|\/+$/g, ''),
            'index.html',
          ),
        ),
      path.join(distDir, '404.html'),
    ];

    const rawBase = process.env.VITE_BASE_PATH || '/file-station/';
    const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const assets = fs.readdirSync(path.join(distDir, 'assets'));
    const arAsset = assets.find((f) => /^ar-[A-Za-z0-9_-]+\.js$/.test(f));
    const ruAsset = assets.find((f) => /^ru-[A-Za-z0-9_-]+\.js$/.test(f));
    expect(arAsset).toBeTruthy();
    expect(ruAsset).toBeTruthy();

    let builtHash: string | null = null;
    for (const htmlPath of htmlPaths) {
      expect(fs.existsSync(htmlPath), `Missing ${htmlPath}`).toBe(true);
      const html = fs.readFileSync(htmlPath, 'utf8');
      const { scriptBody, computedHash } = assertPageHasValidThemeInitCsp(
        html,
        path.relative(distDir, htmlPath),
      );
      expect(scriptBody).toContain(`${normalizedBase}assets/${arAsset}`);
      expect(scriptBody).toContain(`${normalizedBase}assets/${ruAsset}`);
      if (builtHash === null) {
        builtHash = computedHash;
      } else {
        expect(computedHash).toBe(builtHash);
      }
    }

    const expectedToken = `'${builtHash}'`;
    const distHeaders = fs.readFileSync(path.join(distDir, '_headers'), 'utf8');
    const distHeadersScriptSrc =
      distHeaders.match(/script-src[^;\n]+/i)?.[0] ?? '';
    expect(distHeadersScriptSrc).toContain(expectedToken);
    expect(distHeadersScriptSrc).not.toMatch(/'unsafe-inline'/i);

    if (normalizedBase === '/file-station/') {
      const publicHeaders = fs.readFileSync(
        path.resolve(process.cwd(), 'public', '_headers'),
        'utf8',
      );
      expect(publicHeaders.match(/script-src[^;\n]+/i)?.[0] ?? '').toContain(
        expectedToken,
      );

      const vercelConfig = JSON.parse(
        fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8'),
      ) as {
        headers: Array<{ headers: Array<{ key: string; value: string }> }>;
      };
      const vercelCsp =
        vercelConfig.headers[0]?.headers.find(
          (h) => h.key === 'Content-Security-Policy',
        )?.value ?? '';
      expect(vercelCsp.match(/script-src[^;]+/i)?.[0] ?? '').toContain(
        expectedToken,
      );
    }
  });
});
