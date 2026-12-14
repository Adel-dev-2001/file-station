import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import type { OutputBundle } from 'rollup';
import type { Plugin, ResolvedConfig } from 'vite';

export type PreloadableLocale = 'ar' | 'ru';
export type LocaleChunkMap = Partial<Record<PreloadableLocale, string>>;

export const THEME_INIT_PLACEHOLDER = '<!-- theme-init -->';

// Single-line LF-free IIFE so browser HTML parsing produces identical bytes across OSes for CSP hashing.
export function buildThemeInitScript(
  localeChunks: LocaleChunkMap = {},
): string {
  const mapEntries: Partial<Record<PreloadableLocale, string>> = {};
  if (localeChunks.ar) {
    mapEntries.ar = localeChunks.ar;
  }
  if (localeChunks.ru) {
    mapEntries.ru = localeChunks.ru;
  }
  const hasLocales = Object.keys(mapEntries).length > 0;
  const themePart =
    "var k='file-station-theme';var t='system';try{var s=window.localStorage.getItem(k);if(s==='light'||s==='dark'||s==='system'){t=s;}}catch(e){}var r=t==='system'?window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light':t;document.documentElement.classList.remove('light','dark');document.documentElement.classList.add(r);";

  if (!hasLocales) {
    return `(function(){${themePart}})();`;
  }

  const serializedMap = JSON.stringify(mapEntries);
  // Mirrors detectInitialLanguage() priority (?lng= > localStorage > navigator.languages > navigator.language > htmlTag)
  // so non-English locales start downloading in parallel with the entry bundle.
  const preloadPart =
    `var m=${serializedMap};` +
    "var n=function(v){if(!v)return null;var b=String(v).trim().toLowerCase().split(/[-_]/)[0];return b==='en'||b==='ar'||b==='ru'?b:null;};" +
    'var d=null;' +
    "try{d=n(new URLSearchParams(window.location.search).get('lng'));}catch(e){}" +
    "if(!d){try{d=n(window.localStorage.getItem('i18nextLng'));}catch(e){}}" +
    'if(!d&&navigator.languages){for(var i=0;i<navigator.languages.length;i++){d=n(navigator.languages[i]);if(d)break;}}' +
    'if(!d){d=n(navigator.language)||n(document.documentElement.lang);}' +
    "if(d&&m[d]){var l=document.createElement('link');l.rel='modulepreload';l.setAttribute('crossorigin','');l.href=m[d];document.head.appendChild(l);}";

  return `(function(){${themePart}${preloadPart}})();`;
}

export const THEME_INIT_SCRIPT = buildThemeInitScript();

export function computeCspSha256(scriptContent: string): string {
  const digest = crypto
    .createHash('sha256')
    .update(scriptContent, 'utf8')
    .digest('base64');
  return `sha256-${digest}`;
}

export const THEME_INIT_CSP_HASH = computeCspSha256(THEME_INIT_SCRIPT);

export function extractLocaleChunksFromBundle(
  bundle: OutputBundle | undefined,
  base: string,
): LocaleChunkMap {
  if (!bundle) {
    return {};
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const result: LocaleChunkMap = {};

  for (const item of Object.values(bundle)) {
    if (item.type !== 'chunk') {
      continue;
    }
    const facade = (item.facadeModuleId ?? '').replace(/\\/g, '/');
    if (facade.endsWith('/src/locales/ar.json')) {
      result.ar = `${normalizedBase}${item.fileName}`;
    } else if (facade.endsWith('/src/locales/ru.json')) {
      result.ru = `${normalizedBase}${item.fileName}`;
    }
  }
  return result;
}

export function replaceScriptSrcCspHash(
  cspContent: string,
  cspHash: string,
): string {
  if (!/script-src\s+'self'/.test(cspContent)) {
    throw new Error(
      "Expected script-src 'self' in Content-Security-Policy header or meta tag",
    );
  }
  const hashToken = `'${cspHash}'`;
  // Replace any previously injected sha256 token after script-src 'self', or insert it cleanly.
  if (/script-src\s+'self'\s+'sha256-[^']+'/.test(cspContent)) {
    return cspContent.replace(
      /script-src\s+'self'\s+'sha256-[^']+'/,
      `script-src 'self' ${hashToken}`,
    );
  }
  return cspContent.replace(
    /script-src\s+'self'/,
    `script-src 'self' ${hashToken}`,
  );
}

export function inlineThemeInitHtml(
  html: string,
  localeChunks: LocaleChunkMap = {},
): string {
  if (!html.includes(THEME_INIT_PLACEHOLDER)) {
    throw new Error(
      `Expected ${THEME_INIT_PLACEHOLDER} placeholder in HTML template`,
    );
  }

  const cspPattern =
    /(<meta\s+http-equiv="Content-Security-Policy"\s+content=")([^"]*)("\s*\/?>)/i;
  if (!cspPattern.test(html)) {
    throw new Error('Expected Content-Security-Policy meta tag in HTML');
  }

  const scriptBody = buildThemeInitScript(localeChunks);
  const cspHash = computeCspSha256(scriptBody);

  let transformed = html.replace(
    THEME_INIT_PLACEHOLDER,
    () => `<script>${scriptBody}</script>`,
  );

  transformed = transformed.replace(
    cspPattern,
    (_match, prefix: string, content: string, suffix: string) => {
      const updated = replaceScriptSrcCspHash(content, cspHash);
      return `${prefix}${updated}${suffix}`;
    },
  );

  return transformed;
}

export function inlineThemeInitPlugin(): Plugin {
  let resolvedConfig: ResolvedConfig | null = null;
  let lastBuiltCspHash: string | null = null;

  return {
    name: 'inline-theme-init',
    configResolved(config) {
      resolvedConfig = config;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const base = resolvedConfig?.base ?? '/';
        const localeChunks = extractLocaleChunksFromBundle(ctx.bundle, base);
        const scriptBody = buildThemeInitScript(localeChunks);
        lastBuiltCspHash = computeCspSha256(scriptBody);
        return inlineThemeInitHtml(html, localeChunks);
      },
    },
    closeBundle() {
      if (!resolvedConfig || !lastBuiltCspHash) {
        return;
      }
      const distHeadersPath = path.resolve(
        resolvedConfig.root,
        resolvedConfig.build.outDir,
        '_headers',
      );
      if (fs.existsSync(distHeadersPath)) {
        const current = fs.readFileSync(distHeadersPath, 'utf8');
        const updated = replaceScriptSrcCspHash(current, lastBuiltCspHash);
        fs.writeFileSync(distHeadersPath, updated, 'utf8');
      }
    },
  };
}
