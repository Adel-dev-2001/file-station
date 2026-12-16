import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';

import {
  APP_ROUTES,
  findRouteByPath,
  getRoutesByCategory,
  NAV_CATEGORIES,
  normalizePathname,
} from '@/routes';
import routesMeta from '@/routes.meta.json';

interface PrerenderModule {
  buildRouteHtml: (
    template: string,
    options: {
      title: string;
      description: string;
      canonicalUrl?: string;
      siteUrl: string;
      includeJsonLd: boolean;
      version: string;
      noindex: boolean;
      noscriptLinks?: Array<{ href: string; label: string }>;
    },
  ) => string;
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

describe('routes manifest', () => {
  it('defines unique paths starting with a slash', () => {
    const paths = APP_ROUTES.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const routePath of paths) {
      expect(routePath.startsWith('/')).toBe(true);
    }
  });

  it('stays in sync with src/routes.meta.json', () => {
    expect(APP_ROUTES.map((route) => route.path)).toEqual(
      routesMeta.map((route) => route.path),
    );
  });

  it('matches routes with or without trailing slashes and returns undefined for unknown paths', () => {
    expect(findRouteByPath('/')?.path).toBe('/');
    expect(findRouteByPath('/pdf-tools')?.path).toBe('/pdf-tools');
    expect(findRouteByPath('/pdf-tools/')?.path).toBe('/pdf-tools');
    expect(findRouteByPath('/does-not-exist')).toBeUndefined();
    expect(normalizePathname('/')).toBe('/');
    expect(normalizePathname('///')).toBe('/');
    expect(normalizePathname('/terms/')).toBe('/terms');
  });

  it('populates every navigation category with routes that have icons, labels, and home cards', () => {
    for (const category of NAV_CATEGORIES) {
      const items = getRoutesByCategory(category.id);
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        expect(item.navNameKey).toBeTruthy();
        expect(item.icon).toBeTruthy();
        expect(item.homeCard).toBeTruthy();
      }
    }
  });

  it('preserves literal "$" sequences and omits canonical on noindex 404 output', async () => {
    const { buildRouteHtml } = await loadPrerenderModule();
    const template = fs.readFileSync(
      path.resolve(process.cwd(), 'index.html'),
      'utf8',
    );

    const dollarHtml = buildRouteHtml(template, {
      title: 'Price $1 & $& $$ Test',
      description: "Costs $0 with $' literal tokens.",
      canonicalUrl: 'https://example.com/file-station/',
      siteUrl: 'https://example.com/file-station',
      includeJsonLd: false,
      version: '1.2.0',
      noindex: false,
      noscriptLinks: [{ href: '/file-station/', label: 'Home' }],
    });

    expect(dollarHtml).toContain(
      '<title>Price $1 &amp; $&amp; $$ Test</title>',
    );
    expect(dollarHtml).not.toContain('name="title"');
    expect(dollarHtml).toMatch(
      /<meta\s+property="og:title"\s+content="Price \$1 &amp; \$&amp; \$\$ Test"\s*\/>/,
    );
    expect(dollarHtml).toMatch(
      /<meta\s+name="twitter:title"\s+content="Price \$1 &amp; \$&amp; \$\$ Test"\s*\/>/,
    );
    expect(dollarHtml).toContain('content="Costs $0 with $\' literal tokens."');
    expect(dollarHtml).toMatch(
      /<meta\s+name="twitter:image:alt"\s+content="File Station - Private client-side file and developer utilities"\s*\/>/,
    );
    expect(dollarHtml).toContain('<div id="root"></div>\n    <noscript>');

    const notFoundHtml = buildRouteHtml(template, {
      title: 'Not Found',
      description: 'Missing page.',
      canonicalUrl: undefined,
      siteUrl: 'https://example.com/file-station',
      includeJsonLd: false,
      version: '1.2.0',
      noindex: true,
      noscriptLinks: [{ href: '/file-station/', label: 'Home' }],
    });

    expect(notFoundHtml).toMatch(
      /<meta\s+name="robots"\s+content="noindex"\s*\/>/i,
    );
    expect(notFoundHtml).not.toContain('rel="canonical"');
    expect(notFoundHtml).toContain(
      'content="https://example.com/file-station/"',
    );
  });

  it('prerenders the exact number of routes in routes.meta.json with matching sitemap count', async () => {
    const { prerender } = await loadPrerenderModule();
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-prerender-'));
    try {
      const template = fs.readFileSync(
        path.resolve(process.cwd(), 'index.html'),
        'utf8',
      );
      fs.writeFileSync(path.join(tmpDist, 'index.html'), template, 'utf8');

      const result = prerender({
        distDir: tmpDist,
        siteUrl: 'https://adel-dev-2001.github.io/file-station',
        silent: true,
      });

      expect(result.routeCount).toBe(routesMeta.length);

      const sitemap = fs.readFileSync(
        path.join(tmpDist, 'sitemap.xml'),
        'utf8',
      );
      const urlMatches = sitemap.match(/<url>/g) ?? [];
      expect(urlMatches.length).toBe(routesMeta.length);

      const notFoundHtml = fs.readFileSync(
        path.join(tmpDist, '404.html'),
        'utf8',
      );
      expect(notFoundHtml).not.toContain('rel="canonical"');
      expect(notFoundHtml).toContain('<noscript>');
      expect(notFoundHtml).toContain('<div id="root"></div>');
    } finally {
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
  });
});
