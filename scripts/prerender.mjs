import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultDistDir = path.join(rootDir, 'dist');

const DEFAULT_SITE_URL = 'https://adel-dev-2001.github.io/file-station';

function loadSiteUrl() {
  if (process.env.VITE_SITE_URL) {
    return process.env.VITE_SITE_URL.replace(/\/+$/, '');
  }
  const envPath = path.join(rootDir, '.env');
  if (fs.existsSync(envPath)) {
    const match = fs
      .readFileSync(envPath, 'utf8')
      .match(/^VITE_SITE_URL=(.+)$/m);
    if (match) {
      return match[1]
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .replace(/\/+$/, '');
    }
  }
  return DEFAULT_SITE_URL;
}

function getNestedValue(obj, dottedKey) {
  return dottedKey.split('.').reduce((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) {
      return acc[part];
    }
    return undefined;
  }, obj);
}

export function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function loadRoutesMeta() {
  const routesPath = path.join(rootDir, 'src', 'routes.meta.json');
  const routes = JSON.parse(fs.readFileSync(routesPath, 'utf8'));
  if (!Array.isArray(routes) || routes.length === 0) {
    throw new Error('src/routes.meta.json must contain a non-empty array');
  }
  return routes;
}

function replaceMetaTag(html, attrName, attrValue, newContent) {
  const escaped = escapeHtml(newContent);
  const pattern = new RegExp(
    `(<meta\\s+${attrName}="${attrValue}"\\s+content=")[^"]*("\\s*/?>)`,
    'i',
  );
  // Function replacers prevent "$" sequences in content from being interpreted as replacement tokens.
  return html.replace(pattern, (_match, prefix, suffix) => {
    return `${prefix}${escaped}${suffix}`;
  });
}

function getBasePathname(siteUrl) {
  try {
    return new URL(siteUrl).pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function buildNoscriptBlock({ title, description, links }) {
  const listItems = links
    .map(
      ({ href, label }) =>
        `          <li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`,
    )
    .join('\n');

  return [
    '    <noscript>',
    '      <main>',
    `        <h1>${escapeHtml(title)}</h1>`,
    `        <p>${escapeHtml(description)}</p>`,
    '        <p>JavaScript is required to run File Station utilities locally in your browser.</p>',
    '        <nav aria-label="Site links">',
    '          <ul>',
    listItems,
    '          </ul>',
    '        </nav>',
    '      </main>',
    '    </noscript>',
  ].join('\n');
}

export function buildRouteHtml(
  template,
  {
    title,
    description,
    canonicalUrl,
    siteUrl,
    includeJsonLd,
    version,
    noindex,
    noscriptLinks = [],
  },
) {
  let html = template;

  html = html.replace(
    /<title>[^<]*<\/title>/i,
    () => `<title>${escapeHtml(title)}</title>`,
  );
  html = replaceMetaTag(html, 'name', 'description', description);
  html = replaceMetaTag(html, 'property', 'og:title', title);
  html = replaceMetaTag(html, 'property', 'og:description', description);
  html = replaceMetaTag(
    html,
    'property',
    'og:image',
    `${siteUrl}/og-image.png`,
  );
  html = replaceMetaTag(html, 'name', 'twitter:title', title);
  html = replaceMetaTag(html, 'name', 'twitter:description', description);
  html = replaceMetaTag(
    html,
    'name',
    'twitter:image',
    `${siteUrl}/og-image.png`,
  );

  const shareUrl = canonicalUrl || `${siteUrl}/`;
  html = replaceMetaTag(html, 'property', 'og:url', shareUrl);
  html = replaceMetaTag(html, 'name', 'twitter:url', shareUrl);

  if (noindex) {
    html = replaceMetaTag(html, 'name', 'robots', 'noindex');
    html = html.replace(/\s*<link\s+rel="canonical"[^>]*\/?>/i, () => '');
  } else if (canonicalUrl) {
    html = html.replace(
      /(<link\s+rel="canonical"\s+href=")[^"]*("\s*\/?>)/i,
      (_match, prefix, suffix) =>
        `${prefix}${escapeHtml(canonicalUrl)}${suffix}`,
    );
  }

  const jsonLdPattern =
    /\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/i;
  if (includeJsonLd) {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          '@id': `${siteUrl}/#webapp`,
          name: 'File Station',
          url: `${siteUrl}/`,
          description,
          applicationCategory: 'UtilitiesApplication, DeveloperApplication',
          operatingSystem: 'All (Web Browser)',
          browserRequirements: 'Requires JavaScript. Requires HTML5.',
          softwareVersion: version,
          inLanguage: ['en', 'ar', 'ru'],
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
          author: {
            '@type': 'Person',
            name: 'Adel Mohamed',
            url: 'https://github.com/Adel-dev-2001',
          },
        },
        {
          '@type': 'WebSite',
          '@id': `${siteUrl}/#website`,
          url: `${siteUrl}/`,
          name: 'File Station',
          description,
          inLanguage: ['en', 'ar', 'ru'],
        },
      ],
    };
    const scriptBlock = `\n    <script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c')}\n    </script>`;
    if (jsonLdPattern.test(html)) {
      html = html.replace(jsonLdPattern, () => scriptBlock);
    } else {
      html = html.replace('</head>', () => `${scriptBlock}\n  </head>`);
    }
  } else {
    html = html.replace(jsonLdPattern, () => '');
  }

  // Place <noscript> after #root rather than inside it so JS hydration causes zero layout shift.
  html = html.replace(/\s*<noscript>[\s\S]*?<\/noscript>/i, () => '');
  const noscriptBlock = buildNoscriptBlock({
    title,
    description,
    links: noscriptLinks,
  });
  html = html.replace(
    /(<div\s+id="root"><\/div>)/i,
    (_match, rootTag) => `${rootTag}\n${noscriptBlock}`,
  );

  return html;
}

export function prerender({
  distDir = defaultDistDir,
  siteUrl = loadSiteUrl(),
  silent = false,
} = {}) {
  const templatePath = path.join(distDir, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html not found. Run vite build first.');
  }

  const template = fs.readFileSync(templatePath, 'utf8');
  const en = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'locales', 'en.json'), 'utf8'),
  );
  const pkg = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'),
  );
  const routes = loadRoutesMeta();
  const appName = getNestedValue(en, 'common.fileStation') || 'File Station';
  const basePath = getBasePathname(siteUrl);

  const noscriptLinks = routes.map((route) => {
    const label =
      route.path === '/'
        ? getNestedValue(en, 'nav.home') || appName
        : getNestedValue(en, route.navNameKey || route.titleKey) || route.path;
    const href =
      route.path === '/'
        ? `${basePath}/`
        : `${basePath}/${route.path.replace(/^\/+|\/+$/g, '')}/`;
    return { href, label };
  });

  const writtenRoutes = [];

  for (const route of routes) {
    const rawTitle = getNestedValue(en, route.titleKey);
    const description = getNestedValue(en, route.descKey);
    if (!rawTitle || !description) {
      throw new Error(`Missing locale entry for route ${route.path}`);
    }

    const title = route.path === '/' ? rawTitle : `${rawTitle} | ${appName}`;
    const canonicalUrl =
      route.path === '/'
        ? `${siteUrl}/`
        : `${siteUrl}/${route.path.replace(/^\/+|\/+$/g, '')}/`;

    const html = buildRouteHtml(template, {
      title,
      description,
      canonicalUrl,
      siteUrl,
      includeJsonLd: route.path === '/',
      version: pkg.version,
      noindex: false,
      noscriptLinks,
    });

    if (route.path === '/') {
      fs.writeFileSync(templatePath, html, 'utf8');
      writtenRoutes.push(templatePath);
    } else {
      const routeDir = path.join(distDir, route.path.replace(/^\/+|\/+$/g, ''));
      fs.mkdirSync(routeDir, { recursive: true });
      const outPath = path.join(routeDir, 'index.html');
      fs.writeFileSync(outPath, html, 'utf8');
      writtenRoutes.push(outPath);
    }
  }

  if (writtenRoutes.length !== routes.length) {
    throw new Error(
      `Expected ${routes.length} prerendered routes, wrote ${writtenRoutes.length}`,
    );
  }

  const notFoundTitle = `${getNestedValue(en, 'notFound.title')} | ${appName}`;
  const notFoundDesc = getNestedValue(en, 'notFound.desc');
  const notFoundHtml = buildRouteHtml(template, {
    title: notFoundTitle,
    description: notFoundDesc,
    canonicalUrl: undefined,
    siteUrl,
    includeJsonLd: false,
    version: pkg.version,
    noindex: true,
    noscriptLinks,
  });
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');
  fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

  const today = new Date().toISOString().slice(0, 10);
  const sitemapUrls = routes
    .map((route) => {
      const loc =
        route.path === '/'
          ? `${siteUrl}/`
          : `${siteUrl}/${route.path.replace(/^\/+|\/+$/g, '')}/`;
      return `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`;
    })
    .join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`;
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap, 'utf8');

  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robots, 'utf8');

  if (!silent) {
    console.log(
      `Prerendered ${writtenRoutes.length} routes, 404.html, sitemap.xml, and robots.txt.`,
    );
  }

  return {
    routeCount: writtenRoutes.length,
    writtenRoutes,
  };
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  prerender();
}
