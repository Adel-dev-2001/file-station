import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('font subsets and formats', () => {
  it('declares only woff2 font files for used subsets and weights', () => {
    const fontsCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src', 'fonts.css'),
      'utf8',
    );
    expect(fontsCss).not.toMatch(/\.woff['")]/);

    const urls = [...fontsCss.matchAll(/url\(['"]([^'"]+)['"]\)/g)].map(
      (m) => m[1],
    );
    expect(urls.length).toBe(14);
    for (const url of urls) {
      expect(url.endsWith('.woff2')).toBe(true);
      const resolved = path.resolve(process.cwd(), 'node_modules', url);
      expect(fs.existsSync(resolved), `Missing font asset ${url}`).toBe(true);
    }
  });

  it('ships only woff2 files for cairo-arabic, cairo-latin, and inter-cyrillic in dist/', (ctx) => {
    const assetsDir = path.resolve(process.cwd(), 'dist', 'assets');
    if (!fs.existsSync(assetsDir)) {
      if (process.env.CI === 'true') {
        expect.fail(
          'dist/assets is missing in CI. Run `npm run build` before `npm test`.',
        );
      }
      ctx.skip(
        'dist/ not built; run `npm run build` before running this check',
      );
    }

    const files = fs.readdirSync(assetsDir);
    const woffFiles = files.filter((f) => f.endsWith('.woff'));
    const woff2Files = files.filter((f) => f.endsWith('.woff2'));

    expect(woffFiles).toEqual([]);
    expect(woff2Files).toHaveLength(14);
    for (const fontFile of woff2Files) {
      expect(fontFile).toMatch(
        /^(?:cairo-(?:arabic|latin)-[45678]00|inter-cyrillic-[4567]00)-normal-[A-Za-z0-9_-]+\.woff2$/,
      );
    }
  });
});
