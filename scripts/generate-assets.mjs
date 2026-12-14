import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

import sharp from 'sharp';

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const publicDir = path.join(rootDir, 'public');
const interFilesDir = path.join(
  rootDir,
  'node_modules',
  '@fontsource',
  'inter',
  'files',
);

const INTER_WEIGHTS = [400, 500, 600, 700, 800, 900];

function buildEmbeddedInterFontCss() {
  return INTER_WEIGHTS.map((weight) => {
    const filePath = path.join(
      interFilesDir,
      `inter-latin-${weight}-normal.woff2`,
    );
    const base64 = fs.readFileSync(filePath).toString('base64');
    return `@font-face {
      font-family: 'Inter';
      font-style: normal;
      font-weight: ${weight};
      font-display: block;
      src: url(data:font/woff2;base64,${base64}) format('woff2');
    }`;
  }).join('\n');
}

function buildHtmlDocument(svgMarkup, width, height, background) {
  const fontCss = buildEmbeddedInterFontCss();
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <style>
      ${fontCss}
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: ${width}px;
        height: ${height}px;
        overflow: hidden;
        background: ${background};
        font-family: 'Inter', sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      svg { display: block; width: ${width}px; height: ${height}px; }
    </style>
  </head>
  <body>
    ${svgMarkup}
  </body>
</html>`;
}

function buildFullBleedIconSvg({ fontSize, textY }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <defs>
    <linearGradient id="fsGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e11d48"/>
      <stop offset="100%" stop-color="#fb7185"/>
    </linearGradient>
  </defs>
  <rect width="32" height="32" fill="url(#fsGrad)"/>
  <text
    x="16"
    y="${textY}"
    font-family="'Inter', sans-serif"
    font-size="${fontSize}"
    font-weight="900"
    letter-spacing="-0.5"
    text-anchor="middle"
    fill="#ffffff"
  >FS</text>
</svg>`;
}

async function tryLoadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright'].filter(
    Boolean,
  );
  for (const specifier of candidates) {
    try {
      const target = path.isAbsolute(specifier)
        ? pathToFileURL(specifier).href
        : specifier;
      return await import(target);
    } catch {
      // Try next candidate.
    }
  }
  return null;
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function renderSvgItemsWithChromium(items) {
  const playwright = await tryLoadPlaywright();

  if (playwright?.chromium) {
    const browser = await playwright.chromium.launch();
    try {
      for (const item of items) {
        const page = await browser.newPage({
          viewport: { width: item.width, height: item.height },
          deviceScaleFactor: 1,
        });
        try {
          const html = buildHtmlDocument(
            item.svg,
            item.width,
            item.height,
            item.opaque ? '#e11d48' : 'transparent',
          );
          await page.setContent(html, { waitUntil: 'load' });
          await page.evaluate('document.fonts.ready');
          const rawBuffer = await page.screenshot({
            type: 'png',
            omitBackground: !item.opaque,
          });
          const pipeline = sharp(rawBuffer).resize(item.width, item.height);
          if (item.opaque) {
            pipeline.flatten({ background: '#e11d48' });
          }
          await pipeline.png({ compressionLevel: 9 }).toFile(item.outputPath);
        } finally {
          await page.close();
        }
      }
      return;
    } finally {
      await browser.close();
    }
  }

  const chromePath = findChromeExecutable();
  if (!chromePath) {
    throw new Error(
      'Unable to render PNG assets: install Playwright or set CHROME_PATH to a Chromium/Chrome executable.',
    );
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-assets-'));
  try {
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const htmlPath = path.join(tmpDir, `asset-${i}.html`);
      const rawPngPath = path.join(tmpDir, `asset-${i}.png`);
      const html = buildHtmlDocument(
        item.svg,
        item.width,
        item.height,
        item.opaque ? '#e11d48' : 'transparent',
      );
      fs.writeFileSync(htmlPath, html, 'utf8');
      const args = [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        `--window-size=${item.width},${item.height}`,
        `--screenshot=${rawPngPath}`,
      ];
      if (!item.opaque) {
        args.push('--default-background-color=00000000');
      }
      args.push(pathToFileURL(htmlPath).href);
      execFileSync(chromePath, args, { stdio: 'pipe' });

      const pipeline = sharp(rawPngPath).resize(item.width, item.height);
      if (item.opaque) {
        pipeline.flatten({ background: '#e11d48' });
      }
      await pipeline.png({ compressionLevel: 9 }).toFile(item.outputPath);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function readCornerAlphas(pngPath) {
  const { data, info } = await sharp(pngPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const coords = [
    [0, 0],
    [info.width - 1, 0],
    [0, info.height - 1],
    [info.width - 1, info.height - 1],
  ];
  return coords.map(([x, y]) => data[(y * info.width + x) * 4 + 3]);
}

async function generateAssets() {
  const ogSvg = fs.readFileSync(path.join(publicDir, 'og-image.svg'), 'utf8');
  const faviconSvg = fs.readFileSync(
    path.join(publicDir, 'favicon.svg'),
    'utf8',
  );
  const appleTouchSvg = buildFullBleedIconSvg({ fontSize: 14, textY: 21.5 });
  // Safe-zone padding keeps the foreground inside the central 80% circle for maskable icons.
  const maskableSvg = buildFullBleedIconSvg({ fontSize: 10.5, textY: 19.7 });

  const outputs = [
    {
      name: 'og-image.png',
      svg: ogSvg,
      width: 1200,
      height: 630,
      opaque: true,
      outputPath: path.join(publicDir, 'og-image.png'),
    },
    {
      name: 'icon-192.png',
      svg: faviconSvg,
      width: 192,
      height: 192,
      opaque: false,
      outputPath: path.join(publicDir, 'icon-192.png'),
    },
    {
      name: 'icon-512.png',
      svg: faviconSvg,
      width: 512,
      height: 512,
      opaque: false,
      outputPath: path.join(publicDir, 'icon-512.png'),
    },
    {
      name: 'apple-touch-icon.png',
      svg: appleTouchSvg,
      width: 180,
      height: 180,
      opaque: true,
      outputPath: path.join(publicDir, 'apple-touch-icon.png'),
    },
    {
      name: 'maskable-512.png',
      svg: maskableSvg,
      width: 512,
      height: 512,
      opaque: true,
      outputPath: path.join(publicDir, 'maskable-512.png'),
    },
  ];

  await renderSvgItemsWithChromium(outputs);

  for (const item of outputs) {
    const corners = await readCornerAlphas(item.outputPath);
    if (item.opaque && corners.some((alpha) => alpha !== 255)) {
      throw new Error(
        `${item.name} must have opaque corners (255), got [${corners.join(', ')}]`,
      );
    }
    console.log(
      `${item.name}: ${item.width}x${item.height} cornerAlphas=[${corners.join(',')}]`,
    );
  }
}

generateAssets().catch((error) => {
  console.error(error);
  process.exit(1);
});
