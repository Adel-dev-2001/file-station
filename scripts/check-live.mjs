import crypto from 'crypto';

const DEFAULT_BASE_URL = 'https://adel-dev-2001.github.io/file-station/';
const REQUEST_TIMEOUT_MS = 15_000;

function normalizeBaseUrl(raw) {
  const url = new URL(raw);
  if (!url.pathname.endsWith('/')) {
    url.pathname += '/';
  }
  return url.toString();
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function getTagAttributes(tag) {
  const attrs = {};
  const attrRe = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = attrRe.exec(tag)) !== null) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? '';
  }
  return attrs;
}

function extractTags(html, tagName) {
  const re = new RegExp(`<${tagName}\\b[^>]*>`, 'gi');
  const out = [];
  let match;
  while ((match = re.exec(html)) !== null) {
    out.push(getTagAttributes(match[0]));
  }
  return out;
}

function mapToTargetOrigin(rawUrl, baseOrigin, sitemapOrigin) {
  const resolved = new URL(rawUrl);
  if (
    sitemapOrigin &&
    baseOrigin !== sitemapOrigin &&
    resolved.origin === sitemapOrigin
  ) {
    resolved.protocol = new URL(baseOrigin).protocol;
    resolved.host = new URL(baseOrigin).host;
  }
  return resolved.toString();
}

const rawArg = process.argv[2] ?? DEFAULT_BASE_URL;
const baseUrl = normalizeBaseUrl(rawArg);
const baseOrigin = new URL(baseUrl).origin;

const failures = [];
let checksPassed = 0;

function pass() {
  checksPassed += 1;
}

function fail(message) {
  failures.push(message);
}

const checkedAssets = new Map();

async function checkAsset(url, expectedKind) {
  const cacheKey = `${expectedKind}:${url}`;
  if (checkedAssets.has(cacheKey)) {
    return checkedAssets.get(cacheKey);
  }

  let ok = false;
  try {
    const res = await fetchWithTimeout(url);
    const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
    await res.arrayBuffer();

    if (res.status !== 200) {
      fail(
        `${expectedKind} asset ${url} returned HTTP ${res.status} (expected 200)`,
      );
    } else if (expectedKind === 'image' && !contentType.startsWith('image/')) {
      fail(
        `${expectedKind} asset ${url} returned content-type "${contentType}" (expected image/*)`,
      );
    } else if (
      expectedKind === 'script' &&
      !/(?:javascript|ecmascript)/.test(contentType)
    ) {
      fail(
        `${expectedKind} asset ${url} returned content-type "${contentType}" (expected JavaScript MIME)`,
      );
    } else if (expectedKind === 'style' && !contentType.includes('text/css')) {
      fail(
        `${expectedKind} asset ${url} returned content-type "${contentType}" (expected text/css)`,
      );
    } else {
      pass();
      ok = true;
    }
  } catch (err) {
    fail(
      `${expectedKind} asset ${url} fetch failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  checkedAssets.set(cacheKey, ok);
  return ok;
}

console.log(`Live Smoke Check: ${baseUrl}`);

// 1. Check robots.txt
const robotsUrl = new URL('robots.txt', baseUrl).toString();
try {
  const res = await fetchWithTimeout(robotsUrl);
  const body = await res.text();
  if (res.status !== 200) {
    fail(
      `robots.txt (${robotsUrl}) returned HTTP ${res.status} (expected 200)`,
    );
  } else if (!/sitemap:/i.test(body)) {
    fail(`robots.txt (${robotsUrl}) does not declare a Sitemap directive`);
  } else {
    pass();
  }
} catch (err) {
  fail(
    `robots.txt (${robotsUrl}) fetch failed: ${err instanceof Error ? err.message : String(err)}`,
  );
}

// 2. Check sitemap.xml and extract route URLs
const sitemapUrl = new URL('sitemap.xml', baseUrl).toString();
let sitemapLocs = [];
let sitemapOrigin = null;
try {
  const res = await fetchWithTimeout(sitemapUrl);
  const xml = await res.text();
  if (res.status !== 200) {
    fail(
      `sitemap.xml (${sitemapUrl}) returned HTTP ${res.status} (expected 200)`,
    );
  } else {
    const locRe = /<loc>([^<]+)<\/loc>/gi;
    let match;
    while ((match = locRe.exec(xml)) !== null) {
      sitemapLocs.push(match[1].trim());
    }
    if (sitemapLocs.length === 0) {
      fail(`sitemap.xml (${sitemapUrl}) contained 0 <loc> entries`);
    } else {
      sitemapOrigin = new URL(sitemapLocs[0]).origin;
      pass();
    }
  }
} catch (err) {
  fail(
    `sitemap.xml (${sitemapUrl}) fetch failed: ${err instanceof Error ? err.message : String(err)}`,
  );
}

// 3. Always print home page response headers (cache-control, content-type)
let homeHeadersPrinted = false;
const printHomeHeaders = (url, res) => {
  if (homeHeadersPrinted) return;
  homeHeadersPrinted = true;
  console.log(`Home response headers (${url}):`);
  console.log(`  status:        ${res.status}`);
  console.log(
    `  content-type:  ${res.headers.get('content-type') ?? '(absent)'}`,
  );
  console.log(
    `  cache-control: ${res.headers.get('cache-control') ?? '(absent)'}`,
  );
};

if (sitemapLocs.length === 0) {
  try {
    const homeRes = await fetchWithTimeout(baseUrl);
    await homeRes.arrayBuffer();
    printHomeHeaders(baseUrl, homeRes);
  } catch (err) {
    fail(
      `Home page (${baseUrl}) fetch failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

const manifestsToCheck = new Set();

for (const loc of sitemapLocs) {
  const fetchUrl = mapToTargetOrigin(loc, baseOrigin, sitemapOrigin);
  try {
    const res = await fetchWithTimeout(fetchUrl);
    const html = await res.text();

    if (fetchUrl === baseUrl || loc === sitemapLocs[0]) {
      printHomeHeaders(fetchUrl, res);
    }

    if (res.status !== 200) {
      fail(`Route ${fetchUrl} returned HTTP ${res.status} (expected 200)`);
      continue;
    }
    pass();

    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';
    if (!title) {
      fail(`Route ${fetchUrl} is missing a non-empty <title>`);
    } else {
      pass();
    }

    const links = extractTags(html, 'link');
    const metas = extractTags(html, 'meta');
    const scripts = extractTags(html, 'script');

    const canonical = links.find(
      (l) => (l.rel ?? '').toLowerCase() === 'canonical',
    );
    if (!canonical?.href) {
      fail(`Route ${fetchUrl} is missing <link rel="canonical">`);
    } else if (canonical.href !== loc) {
      fail(
        `Route ${fetchUrl} canonical "${canonical.href}" !== sitemap URL "${loc}"`,
      );
    } else {
      pass();
    }

    const robotsMeta = metas.find(
      (m) => (m.name ?? '').toLowerCase() === 'robots',
    );
    if (robotsMeta?.content && /\bnoindex\b/i.test(robotsMeta.content)) {
      fail(
        `Route ${fetchUrl} unexpectedly sets noindex ("${robotsMeta.content}")`,
      );
    } else {
      pass();
    }

    const noscriptMatch = html.match(
      /<noscript\b[^>]*>([\s\S]*?)<\/noscript>/i,
    );
    if (!noscriptMatch || !noscriptMatch[1].trim()) {
      fail(`Route ${fetchUrl} is missing a non-empty <noscript> block`);
    } else {
      pass();
    }

    const ogImage = metas.find(
      (m) => (m.property ?? '').toLowerCase() === 'og:image',
    );
    if (!ogImage?.content) {
      fail(`Route ${fetchUrl} is missing og:image`);
    } else {
      const imgUrl = mapToTargetOrigin(
        new URL(ogImage.content, fetchUrl).toString(),
        baseOrigin,
        sitemapOrigin,
      );
      await checkAsset(imgUrl, 'image');
    }

    const twitterImage = metas.find(
      (m) => (m.name ?? '').toLowerCase() === 'twitter:image',
    );
    if (!twitterImage?.content) {
      fail(`Route ${fetchUrl} is missing twitter:image`);
    } else {
      const imgUrl = mapToTargetOrigin(
        new URL(twitterImage.content, fetchUrl).toString(),
        baseOrigin,
        sitemapOrigin,
      );
      await checkAsset(imgUrl, 'image');
    }

    const scriptSrcs = scripts.map((s) => s.src).filter(Boolean);
    if (scriptSrcs.length === 0) {
      fail(`Route ${fetchUrl} references no <script src> assets`);
    }
    const hasExternalThemeInit = scriptSrcs.some((src) =>
      /\/theme-init\.js(?:\?|$)/.test(src),
    );
    if (hasExternalThemeInit) {
      fail(
        `Route ${fetchUrl} still references render-blocking external /theme-init.js`,
      );
    }

    const cspMeta = metas.find(
      (m) =>
        (m['http-equiv'] ?? '').toLowerCase() === 'content-security-policy',
    );
    const scriptSrcDirective = (cspMeta?.content ?? '')
      .split(';')
      .map((part) => part.trim())
      .find((part) => /^script-src\b/i.test(part));

    const inlineScripts = [];
    const inlineRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let inlineMatch;
    while ((inlineMatch = inlineRe.exec(html)) !== null) {
      const attrs = getTagAttributes(`<script${inlineMatch[1]}>`);
      const type = (attrs.type ?? '').toLowerCase();
      if (!attrs.src && type !== 'application/ld+json') {
        inlineScripts.push(inlineMatch[2]);
      }
    }

    const themeScript = inlineScripts.find((code) =>
      code.includes('file-station-theme'),
    );
    if (!themeScript) {
      fail(`Route ${fetchUrl} is missing inline theme-init script`);
    } else if (!scriptSrcDirective) {
      fail(`Route ${fetchUrl} is missing CSP script-src directive`);
    } else if (/'unsafe-inline'/i.test(scriptSrcDirective)) {
      fail(`Route ${fetchUrl} CSP script-src must not allow 'unsafe-inline'`);
    } else {
      const digest = crypto
        .createHash('sha256')
        .update(themeScript, 'utf8')
        .digest('base64');
      const expectedToken = `'sha256-${digest}'`;
      if (!scriptSrcDirective.includes(expectedToken)) {
        fail(
          `Route ${fetchUrl} CSP script-src does not match inline theme-init hash ${expectedToken}`,
        );
      } else {
        pass();
      }
    }
    for (const src of scriptSrcs) {
      const scriptUrl = new URL(src, fetchUrl).toString();
      await checkAsset(scriptUrl, 'script');
    }

    const stylesheets = links
      .filter((l) => (l.rel ?? '').toLowerCase() === 'stylesheet' && l.href)
      .map((l) => l.href);
    if (stylesheets.length === 0) {
      fail(`Route ${fetchUrl} references no stylesheet`);
    }
    for (const href of stylesheets) {
      const cssUrl = new URL(href, fetchUrl).toString();
      await checkAsset(cssUrl, 'style');
    }

    const manifestLink = links.find(
      (l) => (l.rel ?? '').toLowerCase() === 'manifest' && l.href,
    );
    if (!manifestLink?.href) {
      fail(`Route ${fetchUrl} is missing <link rel="manifest">`);
    } else {
      manifestsToCheck.add(new URL(manifestLink.href, fetchUrl).toString());
    }
  } catch (err) {
    fail(
      `Route ${fetchUrl} fetch failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

// 4. Verify web app manifest and every icon it lists
for (const manifestUrl of manifestsToCheck) {
  try {
    const res = await fetchWithTimeout(manifestUrl);
    if (res.status !== 200) {
      fail(
        `Manifest ${manifestUrl} returned HTTP ${res.status} (expected 200)`,
      );
      continue;
    }
    const manifest = JSON.parse(await res.text());
    pass();
    const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
    if (icons.length === 0) {
      fail(`Manifest ${manifestUrl} lists 0 icons`);
    }
    for (const icon of icons) {
      if (!icon?.src) {
        fail(`Manifest ${manifestUrl} contains an icon entry without src`);
        continue;
      }
      const iconUrl = new URL(icon.src, manifestUrl).toString();
      await checkAsset(iconUrl, 'image');
    }
  } catch (err) {
    fail(
      `Manifest ${manifestUrl} check failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

// 5. Verify unknown path returns HTTP 404 with noindex
const notFoundUrl = new URL(
  '__smoke-check-missing-route__/',
  baseUrl,
).toString();
try {
  const res = await fetchWithTimeout(notFoundUrl);
  const html = await res.text();
  if (res.status !== 404) {
    fail(
      `Unknown route ${notFoundUrl} returned HTTP ${res.status} (expected 404)`,
    );
  } else {
    pass();
  }
  const metas = extractTags(html, 'meta');
  const robotsMeta = metas.find(
    (m) => (m.name ?? '').toLowerCase() === 'robots',
  );
  if (!robotsMeta?.content || !/\bnoindex\b/i.test(robotsMeta.content)) {
    fail(
      `Unknown route ${notFoundUrl} does not include <meta name="robots" content="noindex">`,
    );
  } else {
    pass();
  }
} catch (err) {
  fail(
    `Unknown route ${notFoundUrl} fetch failed: ${err instanceof Error ? err.message : String(err)}`,
  );
}

console.log('');
console.log(
  `Summary: ${sitemapLocs.length} sitemap routes, ${checkedAssets.size} unique assets, ${checksPassed} checks passed, ${failures.length} failed.`,
);

if (failures.length > 0) {
  console.error('\nFailures:');
  for (const item of failures) {
    console.error(`  - ${item}`);
  }
  process.exitCode = 1;
}
