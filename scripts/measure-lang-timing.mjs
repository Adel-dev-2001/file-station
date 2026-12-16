import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

import { chromium } from '@playwright/test';

const DEFAULT_PORT = 4178;
const DEFAULT_RUNS = 7;
const BASE_PATH = '/file-station';

// Emulated slow-4G / mid-tier mobile profile: 150 ms RTT, 1.6 Mbps down, 4x CPU slowdown.
const NETWORK_PROFILE = {
  offline: false,
  latency: 150,
  downloadThroughput: Math.round((1.6 * 1024 * 1024) / 8),
  uploadThroughput: Math.round((750 * 1024) / 8),
  connectionType: 'cellular4g',
};
const CPU_THROTTLE_RATE = 4;

const LANGUAGES = [
  { code: 'en', expectedDir: 'ltr', expectedText: 'Everything you need' },
  { code: 'ar', expectedDir: 'rtl', expectedText: 'كل ما تحتاجه' },
  { code: 'ru', expectedDir: 'ltr', expectedText: 'Всё необходимое' },
];

function parseArgs(argv) {
  const opts = {
    cwd: process.cwd(),
    runs: DEFAULT_RUNS,
    port: DEFAULT_PORT,
    out: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--cwd' && argv[i + 1]) {
      opts.cwd = path.resolve(argv[++i]);
    } else if (arg === '--runs' && argv[i + 1]) {
      opts.runs = Number.parseInt(argv[++i], 10);
    } else if (arg === '--port' && argv[i + 1]) {
      opts.port = Number.parseInt(argv[++i], 10);
    } else if (arg === '--out' && argv[i + 1]) {
      opts.out = path.resolve(argv[++i]);
    }
  }
  return opts;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function waitForServer(url, timeoutMs = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until vite preview binds
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

async function measureSingleRun(browser, baseUrl, langSpec) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 823 },
    deviceScaleFactor: 1,
  });

  try {
    await context.addInitScript(() => {
      window.__h1VisibleMs = null;
      const checkH1 = () => {
        if (window.__h1VisibleMs !== null) {
          return true;
        }
        const h1 = document.querySelector('main h1');
        if (!h1) {
          return false;
        }
        const text = (h1.textContent || '').trim();
        const rect = h1.getBoundingClientRect();
        const style = window.getComputedStyle(h1);
        if (
          text.length > 0 &&
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          Number.parseFloat(style.opacity) > 0
        ) {
          // Record right after the frame commits so layout and paint are included.
          requestAnimationFrame(() => {
            if (window.__h1VisibleMs === null) {
              window.__h1VisibleMs = performance.now();
            }
          });
          return true;
        }
        return false;
      };

      const observer = new MutationObserver(() => {
        if (checkH1()) {
          observer.disconnect();
        }
      });

      const startObserving = () => {
        if (!checkH1() && document.documentElement) {
          observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            characterData: true,
          });
        }
      };

      if (document.documentElement) {
        startObserving();
      } else {
        document.addEventListener('DOMContentLoaded', startObserving, {
          once: true,
        });
      }
    });

    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', NETWORK_PROFILE);
    await cdp.send('Emulation.setCPUThrottlingRate', {
      rate: CPU_THROTTLE_RATE,
    });

    await page.goto(`${baseUrl}/?lng=${langSpec.code}`, {
      waitUntil: 'load',
      timeout: 30_000,
    });
    await page.waitForFunction(
      () =>
        window.__h1VisibleMs !== null &&
        performance.getEntriesByName('first-contentful-paint').length > 0,
      { timeout: 30_000 },
    );

    const sample = await page.evaluate(() => {
      const fcp =
        performance.getEntriesByName('first-contentful-paint')[0]?.startTime ??
        null;
      const h1 = document.querySelector('main h1');
      return {
        lang: document.documentElement.lang,
        dir: document.documentElement.dir,
        h1Text: (h1?.textContent ?? '').trim(),
        h1VisibleMs:
          window.__h1VisibleMs !== null
            ? Math.round(window.__h1VisibleMs)
            : null,
        fcpMs: fcp !== null ? Math.round(fcp) : null,
      };
    });

    if (
      sample.lang !== langSpec.code ||
      sample.dir !== langSpec.expectedDir ||
      !sample.h1Text.includes(langSpec.expectedText)
    ) {
      throw new Error(
        `Unexpected render for ${langSpec.code}: lang=${sample.lang} dir=${sample.dir} h1="${sample.h1Text}"`,
      );
    }

    return {
      h1VisibleMs: sample.h1VisibleMs,
      fcpMs: sample.fcpMs,
    };
  } finally {
    await context.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const pkg = JSON.parse(
    fs.readFileSync(path.join(opts.cwd, 'package.json'), 'utf8'),
  );
  const viteBin = path.resolve(
    opts.cwd,
    'node_modules',
    'vite',
    'bin',
    'vite.js',
  );
  const baseUrl = `http://127.0.0.1:${opts.port}${BASE_PATH}`;

  const server = spawn(
    process.execPath,
    [
      viteBin,
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      String(opts.port),
      '--strictPort',
    ],
    { cwd: opts.cwd, stdio: 'pipe' },
  );

  try {
    await waitForServer(`${baseUrl}/`);
    const browser = await chromium.launch();
    try {
      const results = {
        en: [],
        ar: [],
        ru: [],
      };

      // Interleave en/ar/ru each round so host CPU jitter affects every language evenly.
      for (let round = 1; round <= opts.runs; round += 1) {
        for (const langSpec of LANGUAGES) {
          const sample = await measureSingleRun(browser, baseUrl, langSpec);
          results[langSpec.code].push(sample);
          console.log(
            `  [round ${round}/${opts.runs} ${langSpec.code}] h1=${sample.h1VisibleMs} ms, fcp=${sample.fcpMs} ms`,
          );
        }
      }

      const summary = {};
      for (const { code } of LANGUAGES) {
        const h1Runs = results[code].map((r) => r.h1VisibleMs);
        const fcpRuns = results[code].map((r) => r.fcpMs);
        summary[code] = {
          runs: opts.runs,
          h1VisibleMedianMs: Math.round(median(h1Runs)),
          h1VisibleRunsMs: h1Runs,
          fcpMedianMs: Math.round(median(fcpRuns)),
          fcpRunsMs: fcpRuns,
        };
      }

      const deltas = {
        arVsEnH1Ms: summary.ar.h1VisibleMedianMs - summary.en.h1VisibleMedianMs,
        ruVsEnH1Ms: summary.ru.h1VisibleMedianMs - summary.en.h1VisibleMedianMs,
        arVsEnFcpMs: summary.ar.fcpMedianMs - summary.en.fcpMedianMs,
        ruVsEnFcpMs: summary.ru.fcpMedianMs - summary.en.fcpMedianMs,
      };

      const report = {
        version: pkg.version,
        cwd: opts.cwd,
        cpu: os.cpus()[0]?.model ?? 'unknown',
        nodeVersion: process.version,
        collectedAt: new Date().toISOString(),
        profile: {
          rttMs: NETWORK_PROFILE.latency,
          downloadMbps: 1.6,
          cpuThrottle: CPU_THROTTLE_RATE,
        },
        summary,
        deltas,
      };

      if (opts.out) {
        fs.mkdirSync(path.dirname(opts.out), { recursive: true });
        fs.writeFileSync(opts.out, JSON.stringify(report, null, 2));
      }

      console.log(
        `\nLanguage Timing Summary (v${pkg.version}, ${opts.runs} runs, 150 ms RTT / 1.6 Mbps / 4x CPU):`,
      );
      for (const { code } of LANGUAGES) {
        const s = summary[code];
        console.log(
          `  ${code}: h1 median=${s.h1VisibleMedianMs} ms (${s.h1VisibleRunsMs.join(', ')}), FCP median=${s.fcpMedianMs} ms (${s.fcpRunsMs.join(', ')})`,
        );
      }
      console.log(
        `  Deltas vs en (h1): ar=${deltas.arVsEnH1Ms >= 0 ? '+' : ''}${deltas.arVsEnH1Ms} ms, ru=${deltas.ruVsEnH1Ms >= 0 ? '+' : ''}${deltas.ruVsEnH1Ms} ms`,
      );
      console.log(
        `  Deltas vs en (FCP): ar=${deltas.arVsEnFcpMs >= 0 ? '+' : ''}${deltas.arVsEnFcpMs} ms, ru=${deltas.ruVsEnFcpMs >= 0 ? '+' : ''}${deltas.ruVsEnFcpMs} ms`,
      );
    } finally {
      await browser.close();
    }
  } finally {
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
