import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { isMainThread, parentPort, Worker, workerData } from 'worker_threads';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');

// Word classes (bits 0..3)
const W_OTHER = 0;
const W_AL = 1;
const W_HL = 2;
const W_NUM = 3;
const W_EXT = 4;
const W_ENL = 5;
const W_MID_NL = 6;
const W_MID_LET = 7;
const W_MID_NUM = 8;
const W_DQ = 9;
const W_DEL = 10;

// Grapheme classes (bits 4..5)
const G_BASE = 0x00;
const G_EXT = 0x10;
const G_CTRL = 0x20;
const G_DEL = 0x30;

// Whitespace flag (bit 6)
const BIT_WS = 0x40;
const DELEGATE_FLAGS = W_DEL | G_DEL;

// Stride-16 UAX #29 WB4-WB13b FSM (must stay identical to src/lib/wordCount.ts).
const WORD_TRANS = new Int8Array(9 * 16);
[
  [0, 17, 18, 19, 0, 8, 0, 0, 0, 0, -1],
  [0, 1, 2, 3, 1, 7, 4, 4, 0, 0, -1],
  [0, 1, 2, 3, 2, 7, 4, 4, 0, 5, -1],
  [0, 1, 2, 3, 3, 7, 6, 0, 6, 0, -1],
  [0, 1, 2, 19, -1, 8, 0, 0, 0, 0, -1],
  [0, 17, 2, 19, 5, 8, 0, 0, 0, 0, -1],
  [0, 17, 18, 3, 6, 8, 0, 0, 0, 0, -1],
  [0, 1, 2, 3, -1, 7, 0, 0, 0, 0, -1],
  [0, 17, 18, 19, 8, 23, 0, 0, 0, 0, -1],
].forEach((row, s) => WORD_TRANS.set(row, s << 4));

// All 22 mandatory differential probes tested for EVERY Unicode scalar value.
function buildRequiredProbes(c) {
  return [
    c,
    c + c,
    `${c} ${c}`,
    `${c}.${c}`,
    `${c}'${c}`,
    `${c}\u2019${c}`,
    `${c}:${c}`,
    `${c}_${c}`,
    `${c}-${c}`,
    `1${c}`,
    `${c}1`,
    `1.${c}`,
    `${c}.1`,
    `${c}\u200C`,
    `${c}\u200D`,
    `${c}\u2060`,
    `${c}\u00AD`,
    `${c}\u0301`,
    `${c}\u30FC`,
    `\u30FC${c}`,
    `a${c}`,
    `${c}a`,
  ];
}

// Extra class-separation probes ensuring each whitelisted code point matches ONE unique class.
function buildSeparationProbes(c) {
  return [
    ...buildRequiredProbes(c),
    `${c}\u200C${c}`,
    `a${c}a`,
    `1${c}1`,
    `a${c}1`,
    `1${c}a`,
    `a${c}${c}a`,
    `1${c}${c}1`,
    `a.${c}a`,
    `1.${c}1`,
    `\u05D0${c}`,
    `${c}\u05D0`,
    `\u05D0${c}\u05D0`,
    `\u05D0${c}${c}\u05D0`,
    `${c}"${c}`,
    `${c},${c}`,
    `_${c}`,
    `${c}_`,
    `a_${c}`,
  ];
}

// Candidate blocks assigned since Unicode 14.0 or earlier so Node 20/22/24 agree.
const CANDIDATE_RANGES = [
  [0x0009, 0x000d],
  [0x0020, 0x007e],
  [0x00a0, 0x024f],
  [0x0300, 0x03ff],
  [0x0400, 0x04ff],
  [0x0590, 0x05ff],
  [0x0606, 0x06ff],
  [0x1e00, 0x1eff],
  [0x2000, 0x2060],
  [0x20ac, 0x20ac],
];

// Exclude Extended_Pictographic, bidi controls, Prepend marks, ZWJ, and NNBSP.
const EXCLUDED_CPS = new Set([
  0x00a9, 0x00ae, 0x061c, 0x06dd, 0x200d, 0x200e, 0x200f, 0x2028, 0x2029,
  0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x202f, 0x203c, 0x2049,
]);

const ASSIGNED = /^\P{Cn}$/u;
const EXTENDED_PICTOGRAPHIC = /^\p{Extended_Pictographic}$/u;
const WS_ONLY = /^\s+$/;

const REF_WC = new Map([
  [0x20, W_OTHER],
  [0x2e, W_MID_NL],
  [0x27, W_MID_NL],
  [0x2019, W_MID_NL],
  [0x3a, W_MID_LET],
  [0x5f, W_ENL],
  [0x2d, W_OTHER],
  [0x31, W_NUM],
  [0x61, W_AL],
  [0x22, W_DQ],
  [0x2c, W_MID_NUM],
  [0x05d0, W_HL],
  [0x200c, W_EXT],
  [0x2060, W_EXT],
  [0x00ad, W_EXT],
  [0x0301, W_EXT],
]);

const REF_G = new Map([
  [0x61, G_BASE],
  [0x20, G_BASE | BIT_WS],
  [0x0a, G_CTRL | BIT_WS],
  [0x0d, G_CTRL | BIT_WS],
  [0x0301, G_EXT],
  [0x064e, G_EXT],
  [0x05b0, G_EXT],
  [0x0627, G_BASE],
  [0x05d0, G_BASE],
]);

function countIcuWords(seg, text) {
  let words = 0;
  for (const s of seg.segment(text)) {
    if (s.isWordLike) words += 1;
  }
  return words;
}

function countIcuGraphemes(seg, text) {
  let chars = 0;
  let charsNoSpaces = 0;
  for (const s of seg.segment(text)) {
    if (!s.segment) continue;
    chars += 1;
    if (!WS_ONLY.test(s.segment)) charsNoSpaces += 1;
  }
  return { chars, charsNoSpaces };
}

function runFsmWords(text, getWordClass) {
  let state = 0;
  let words = 0;
  for (let i = 0; i < text.length; i += 1) {
    const cp = text.codePointAt(i);
    if (cp > 0xffff) i += 1;
    const next = WORD_TRANS[(state << 4) | getWordClass(cp)];
    if (next < 0) return -1;
    words += next >> 4;
    state = next & 0x0f;
  }
  return words;
}

function runFsmGraphemes(text, getFlags) {
  let chars = 0;
  let charsNoSpaces = 0;
  let inCluster = false;
  let clusterIsWs = false;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 0x0a) {
      chars += 1;
      inCluster = false;
      clusterIsWs = false;
      continue;
    }
    if (code === 0x0d) {
      if (text.charCodeAt(i + 1) !== 0x0a) chars += 1;
      inCluster = false;
      clusterIsWs = false;
      continue;
    }
    const flags = getFlags(code);
    const g = flags & 0x30;
    const isWs = (flags & BIT_WS) !== 0;
    if (g === G_BASE) {
      chars += 1;
      inCluster = true;
      if (isWs) {
        clusterIsWs = true;
      } else {
        clusterIsWs = false;
        charsNoSpaces += 1;
      }
    } else if (g === G_EXT) {
      if (!inCluster) {
        chars += 1;
        inCluster = true;
        clusterIsWs = isWs;
        if (!isWs) charsNoSpaces += 1;
      } else if (!isWs && clusterIsWs) {
        charsNoSpaces += 1;
        clusterIsWs = false;
      }
    } else if (g === G_CTRL) {
      chars += 1;
      inCluster = false;
      clusterIsWs = false;
      if (!isWs) charsNoSpaces += 1;
    } else {
      return null;
    }
  }
  return { chars, charsNoSpaces };
}

function discoverWhitelist(wordSeg, graphSeg) {
  // First verify all 11^4 = 14,641 4-token FSM class combinations (incl. both '.' and "'") against Intl.Segmenter.
  const reps = [
    ' ',
    'a',
    '\u05D0',
    '1',
    '\u0301',
    '_',
    '.',
    "'",
    ':',
    ',',
    '"',
  ];
  const repMap = new Map([
    [0x20, W_OTHER],
    [0x61, W_AL],
    [0x05d0, W_HL],
    [0x31, W_NUM],
    [0x0301, W_EXT],
    [0x5f, W_ENL],
    [0x2e, W_MID_NL],
    [0x27, W_MID_NL],
    [0x3a, W_MID_LET],
    [0x2c, W_MID_NUM],
    [0x22, W_DQ],
  ]);
  for (let a = 0; a < reps.length; a += 1) {
    for (let b = 0; b < reps.length; b += 1) {
      for (let c = 0; c < reps.length; c += 1) {
        for (let d = 0; d < reps.length; d += 1) {
          const sample = reps[a] + reps[b] + reps[c] + reps[d];
          const got = runFsmWords(sample, (cp) => repMap.get(cp) ?? W_DEL);
          if (got < 0) continue;
          const exp = countIcuWords(wordSeg, sample);
          if (got !== exp) {
            throw new Error(
              `FSM mismatch on ${JSON.stringify(sample)}: got ${got}, expected ${exp}`,
            );
          }
        }
      }
    }
  }

  const entries = [];
  for (const [lo, hi] of CANDIDATE_RANGES) {
    for (let cp = lo; cp <= hi; cp += 1) {
      if (EXCLUDED_CPS.has(cp)) continue;
      const c = String.fromCodePoint(cp);
      if (!ASSIGNED.test(c) || EXTENDED_PICTOGRAPHIC.test(c)) continue;

      const probes = buildSeparationProbes(c);
      const expected = probes.map((p) => countIcuWords(wordSeg, p));
      const matchedWordClasses = [];
      for (let wc = 0; wc <= 9; wc += 1) {
        const lookup = (x) => (x === cp ? wc : (REF_WC.get(x) ?? W_DEL));
        let ok = true;
        for (let p = 0; p < probes.length; p += 1) {
          const got = runFsmWords(probes[p], lookup);
          if (got >= 0 && got !== expected[p]) {
            ok = false;
            break;
          }
        }
        if (ok) matchedWordClasses.push(wc);
      }
      if (matchedWordClasses.length !== 1) continue;
      const wc = matchedWordClasses[0];

      const wsFlag = WS_ONLY.test(c) ? BIT_WS : 0;
      let gc = G_DEL;
      if (cp === 0x0a || cp === 0x0d) {
        gc = G_CTRL;
      } else {
        const gProbes = [
          c,
          c + c,
          `a${c}`,
          `${c}a`,
          ` ${c}`,
          `${c} `,
          `\n${c}`,
          `${c}\n`,
          `\r\n${c}`,
          `a${c}\u0301`,
          ` ${c}\u0301`,
          `${c}\u0301`,
          `\u0627${c}\u0627`,
          `\u05D0${c}\u05D0`,
        ];
        const gExp = gProbes.map((p) => countIcuGraphemes(graphSeg, p));
        for (const candidateG of [G_BASE, G_EXT, G_CTRL]) {
          const gLookup = (x) =>
            x === cp ? candidateG | wsFlag : (REF_G.get(x) ?? G_DEL);
          let ok = true;
          for (let p = 0; p < gProbes.length; p += 1) {
            const got = runFsmGraphemes(gProbes[p], gLookup);
            if (
              !got ||
              got.chars !== gExp[p].chars ||
              got.charsNoSpaces !== gExp[p].charsNoSpaces
            ) {
              ok = false;
              break;
            }
          }
          if (ok) {
            gc = candidateG;
            break;
          }
        }
      }
      if (gc === G_DEL) continue;
      entries.push([cp, wc | gc | wsFlag]);
    }
  }

  // Merge contiguous code points with identical bit-packed flags into inclusive ranges.
  const ranges = [];
  for (const [cp, flags] of entries) {
    const last = ranges[ranges.length - 1];
    if (last && last[1] + 1 === cp && last[2] === flags) {
      last[1] = cp;
    } else {
      ranges.push([cp, cp, flags]);
    }
  }
  return { count: entries.length, ranges };
}

function formatWhitelistModule(ranges, count) {
  const hex = (n, pad = 4) => `0x${n.toString(16).padStart(pad, '0')}`;
  const lines = ranges.map(
    ([start, end, flags]) =>
      `  [${hex(start)}, ${hex(end)}, ${hex(flags, 2)}],`,
  );
  return `// Auto-generated by scripts/verify-word-classes.mjs --write.
// Regenerate and verify with: npm run verify:wordclasses
// Verified fast-path code points (${count} scalar values across Latin, Greek, Cyrillic,
// Hebrew + points, Arabic/Persian/Urdu + tashkeel/ZWNJ, and verified punctuation).
// Every code point outside these ranges delegates to Intl.Segmenter.

export const W_OTHER = 0;
export const W_ALETTER = 1;
export const W_HEBREW = 2;
export const W_NUMERIC = 3;
export const W_EXTEND = 4;
export const W_ENL = 5;
export const W_MID_NL = 6;
export const W_MID_LET = 7;
export const W_MID_NUM = 8;
export const W_DQ = 9;
export const W_DELEGATE = 10;

export const G_BASE = 0x00;
export const G_EXTEND = 0x10;
export const G_CONTROL = 0x20;
export const G_DELEGATE = 0x30;

export const BIT_WS = 0x40;
export const DELEGATE_FLAGS = W_DELEGATE | G_DELEGATE;

// Each tuple is [startCodePoint, endCodePointInclusive, wordClass | graphemeClass | wsFlag].
export const WORD_CLASS_RANGES: ReadonlyArray<
  readonly [number, number, number]
> = [
${lines.join('\n')}
];
`;
}

if (!isMainThread) {
  const { moduleUrl, startCp, endCp } = workerData;
  const { countTextStats, getWhitelistFlags, trimWordEdges } = await import(
    moduleUrl
  );
  const wordSeg = new Intl.Segmenter('en', { granularity: 'word' });
  const countEdgeIcuWords = (text) => {
    const trimmed = trimWordEdges(text);
    return trimmed ? countIcuWords(wordSeg, trimmed) : 0;
  };

  let testedScalarValues = 0;
  let whitelistedTested = 0;
  let nonWhitelistedTested = 0;
  let whitelistMismatches = 0;
  let nonWhitelistMismatches = 0;
  const failures = [];

  const recordFailure = (cp, whitelisted, probe, actual, expected) => {
    if (whitelisted) whitelistMismatches += 1;
    else nonWhitelistMismatches += 1;
    if (failures.length < 25) {
      failures.push({
        cp: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
        whitelisted,
        probe,
        actual,
        expected,
      });
    }
  };

  for (let cp = startCp; cp <= endCp; cp += 1) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    testedScalarValues += 1;

    const c = String.fromCodePoint(cp);
    const flags = getWhitelistFlags(cp);
    const isWhitelisted = flags !== DELEGATE_FLAGS;

    if (isWhitelisted) {
      whitelistedTested += 1;
      const probes = buildSeparationProbes(c);
      for (const probe of probes) {
        const expected = countEdgeIcuWords(probe);
        const actual = countTextStats(probe, 'en').words;
        if (actual !== expected) {
          recordFailure(cp, true, probe, actual, expected);
        }
      }
    } else {
      nonWhitelistedTested += 1;
      const probes = buildRequiredProbes(c);
      // Edge-ignorable non-whitelisted chars (e.g. U+FEFF, U+202F, U+3000) must be checked
      // probe-by-probe since trimming applies at string boundaries.
      const isEdgeChar = trimWordEdges(c).length === 0;
      if (isEdgeChar) {
        for (const probe of probes) {
          const exp = countEdgeIcuWords(probe);
          const act = countTextStats(probe, 'en').words;
          if (act !== exp) {
            recordFailure(cp, false, probe, act, exp);
          }
        }
      } else {
        // Test single char, c+c, and c+U+2060 individually, plus remaining probes in a LF batch.
        const individualProbes = [0, 1, 15];
        for (const p of individualProbes) {
          const exp = countEdgeIcuWords(probes[p]);
          const act = countTextStats(probes[p], 'en').words;
          if (act !== exp) {
            recordFailure(cp, false, probes[p], act, exp);
          }
        }

        const batchedIndices = [];
        const batchedProbes = [];
        for (let p = 0; p < probes.length; p += 1) {
          if (!individualProbes.includes(p)) {
            batchedIndices.push(p);
            batchedProbes.push(probes[p]);
          }
        }
        const batch = batchedProbes.join('\n');
        const batchExpected = countEdgeIcuWords(batch);
        const batchActual = countTextStats(batch, 'en').words;
        if (batchActual !== batchExpected) {
          for (const p of batchedIndices) {
            const probe = probes[p];
            const exp = countEdgeIcuWords(probe);
            const act = countTextStats(probe, 'en').words;
            if (act !== exp) {
              recordFailure(cp, false, probe, act, exp);
            }
          }
        }
      }
    }
  }

  parentPort.postMessage({
    testedScalarValues,
    whitelistedTested,
    nonWhitelistedTested,
    whitelistMismatches,
    nonWhitelistMismatches,
    failures,
  });
} else {
  const writeMode = process.argv.includes('--write');

  if (writeMode) {
    const wordSeg = new Intl.Segmenter('en', { granularity: 'word' });
    const graphSeg = new Intl.Segmenter('en', { granularity: 'grapheme' });
    const { count, ranges } = discoverWhitelist(wordSeg, graphSeg);
    const outPath = path.join(rootDir, 'src', 'lib', 'wordClassWhitelist.ts');
    fs.writeFileSync(outPath, formatWhitelistModule(ranges, count), 'utf8');
    console.log(
      `Wrote ${outPath} (${count} verified code points in ${ranges.length} merged ranges).`,
    );
    process.exit(0);
  }

  const { build } = await import('vite');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-wordclass-'));
  const t0 = performance.now();

  try {
    await build({
      root: rootDir,
      logLevel: 'silent',
      build: {
        outDir: tmpDir,
        emptyOutDir: true,
        minify: false,
        lib: {
          entry: path.join(rootDir, 'src', 'lib', 'wordCount.ts'),
          formats: ['es'],
          fileName: () => 'wordCount.mjs',
        },
      },
    });

    const moduleUrl = `file:///${path
      .join(tmpDir, 'wordCount.mjs')
      .replace(/\\/g, '/')}`;

    // Verify all 11^4 = 14,641 4-token FSM class combinations (incl. both '.' and "'") against real countTextStats.
    const { countTextStats, trimWordEdges } = await import(moduleUrl);
    const wordSeg = new Intl.Segmenter('en', { granularity: 'word' });
    const reps = [
      ' ',
      'a',
      '\u05D0',
      '1',
      '\u0301',
      '_',
      '.',
      "'",
      ':',
      ',',
      '"',
    ];
    let fsmQuadMismatches = 0;
    for (let a = 0; a < reps.length; a += 1) {
      for (let b = 0; b < reps.length; b += 1) {
        for (let c = 0; c < reps.length; c += 1) {
          for (let d = 0; d < reps.length; d += 1) {
            const sample = reps[a] + reps[b] + reps[c] + reps[d];
            const trimmed = trimWordEdges(sample);
            const expected = trimmed ? countIcuWords(wordSeg, trimmed) : 0;
            if (countTextStats(sample, 'en').words !== expected) {
              fsmQuadMismatches += 1;
            }
          }
        }
      }
    }

    const totalRange = 0x110000;
    const workerCount = Math.max(1, Math.min(os.cpus().length, 8));
    const chunkSize = Math.ceil(totalRange / workerCount);

    const results = await Promise.all(
      Array.from({ length: workerCount }, (_, idx) => {
        const startCp = idx * chunkSize;
        const endCp = Math.min(totalRange - 1, startCp + chunkSize - 1);
        return new Promise((resolve, reject) => {
          const worker = new Worker(__filename, {
            workerData: { moduleUrl, startCp, endCp },
          });
          worker.on('message', resolve);
          worker.on('error', reject);
        });
      }),
    );

    const summary = results.reduce(
      (acc, r) => ({
        testedScalarValues: acc.testedScalarValues + r.testedScalarValues,
        whitelistedTested: acc.whitelistedTested + r.whitelistedTested,
        nonWhitelistedTested: acc.nonWhitelistedTested + r.nonWhitelistedTested,
        whitelistMismatches: acc.whitelistMismatches + r.whitelistMismatches,
        nonWhitelistMismatches:
          acc.nonWhitelistMismatches + r.nonWhitelistMismatches,
        failures: acc.failures.concat(r.failures).slice(0, 25),
      }),
      {
        testedScalarValues: 0,
        whitelistedTested: 0,
        nonWhitelistedTested: 0,
        whitelistMismatches: 0,
        nonWhitelistMismatches: 0,
        failures: [],
      },
    );

    const elapsedSec = ((performance.now() - t0) / 1000).toFixed(2);
    console.log(
      `Unicode Word-Class Verification (Node ${process.version}, ${workerCount} workers, ${elapsedSec} s)`,
    );
    console.log(
      `  Scalar values tested:     ${summary.testedScalarValues.toLocaleString('en')} (all BMP + astral, excluding surrogates)`,
    );
    console.log(
      `  Whitelisted code points:  ${summary.whitelistedTested.toLocaleString('en')} (mismatches: ${summary.whitelistMismatches})`,
    );
    console.log(
      `  Delegated scalar values:  ${summary.nonWhitelistedTested.toLocaleString('en')} (mismatches: ${summary.nonWhitelistMismatches})`,
    );
    console.log(`  FSM 14,641-quad check:    mismatches: ${fsmQuadMismatches}`);

    if (
      summary.whitelistMismatches > 0 ||
      summary.nonWhitelistMismatches > 0 ||
      fsmQuadMismatches > 0
    ) {
      console.error('Sample failures:', summary.failures);
      process.exitCode = 1;
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
