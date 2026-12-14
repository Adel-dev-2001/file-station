import { isWithinTextInputLimit, TEXT_TOOL_LIMITS } from './textLimits';
import {
  BIT_WS,
  DELEGATE_FLAGS,
  G_BASE,
  G_CONTROL,
  G_EXTEND,
  WORD_CLASS_RANGES,
} from './wordClassWhitelist';

export interface TextStats {
  words: number;
  chars: number;
  charsNoSpaces: number;
  sentences: number;
  paragraphs: number;
}

export const EMPTY_TEXT_STATS: TextStats = {
  words: 0,
  chars: 0,
  charsNoSpaces: 0,
  sentences: 0,
  paragraphs: 0,
};

export interface WordCountResult {
  stats: TextStats;
  tooLarge: boolean;
}

// Keep title abbreviations case-sensitive so lowercase units like "ms." end sentences normally.
const TITLE_ABBR = /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.$/;
const MID_ABBR = /\b(?:vs|e\.g|i\.e)\.$/i;
const ETC_ABBR = /\betc\.$/i;
const WHITESPACE_ONLY = /^\s+$/;
// Follow UAX #29 (SB8): ?/!/؟ end sentences; periods/ellipses treat a following lowercase letter as continuation.
const REGEX_SENTENCE_SPLIT =
  /(?:(?<=[?!؟]+["'”’)\]]*)(?:\s+|$)|(?<=(?:\.{2,}|(?<!\.)\.(?!\d))["'”’)\]]*)(?:\s+(?!["'“‘([]*\p{Ll})|$))/u;
const HIGH_WS = new Set([
  0x1680, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff,
]);
const isHighWs = (c: number): boolean =>
  (c >= 0x2000 && c <= 0x200a) || HIGH_WS.has(c);

const LOW_LIMIT = 0x0700;
const LOW_TABLE = new Uint8Array(LOW_LIMIT).fill(DELEGATE_FLAGS);
const LATIN_EXT_TABLE = new Uint8Array(0x100).fill(DELEGATE_FLAGS);
const PUNCT_TABLE = new Uint8Array(0x70).fill(DELEGATE_FLAGS);
const EXTRA_TABLE = new Map<number, number>();
for (const [start, end, flags] of WORD_CLASS_RANGES) {
  for (let cp = start; cp <= end; cp += 1) {
    if (cp < LOW_LIMIT) LOW_TABLE[cp] = flags;
    else if (cp >= 0x1e00 && cp <= 0x1eff) LATIN_EXT_TABLE[cp - 0x1e00] = flags;
    else if (cp >= 0x2000 && cp <= 0x206f) PUNCT_TABLE[cp - 0x2000] = flags;
    else EXTRA_TABLE.set(cp, flags);
  }
}

const isWordEdgeIgnorable = (c: number): boolean =>
  c === 0xfeff ||
  c === 0x200b ||
  c === 0x2060 ||
  (c < LOW_LIMIT ? (LOW_TABLE[c] & BIT_WS) !== 0 : isHighWs(c));

// Strip leading/trailing whitespace, BOM, ZWSP, and WJ so edge format/space chars
// cannot fold into trailing segments (e.g. "갘갘\uFEFF", "x_\uFEFF") or make "\u202F\u202F" a word.
export function trimWordEdges(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && isWordEdgeIgnorable(text.charCodeAt(start))) start += 1;
  while (end > start && isWordEdgeIgnorable(text.charCodeAt(end - 1))) end -= 1;
  return start === 0 && end === text.length ? text : text.slice(start, end);
}

export function getWhitelistFlags(cp: number): number {
  if (cp < LOW_LIMIT) return LOW_TABLE[cp];
  if (cp >= 0x1e00 && cp <= 0x1eff) return LATIN_EXT_TABLE[cp - 0x1e00];
  if (cp >= 0x2000 && cp <= 0x206f) return PUNCT_TABLE[cp - 0x2000];
  return EXTRA_TABLE.get(cp) ?? DELEGATE_FLAGS;
}

const isLowSurrogate = (code: number): boolean =>
  code >= 0xdc00 && code <= 0xdfff;

// Verified CJK/Kana/Fullwidth code points that are always standalone G_BASE graphemes
// (words still delegate to Intl.Segmenter, avoiding a second full grapheme pass).
const isSimpleCjkGraphemeBase = (c: number): boolean =>
  (c >= 0x4e00 && c <= 0x9fff) ||
  (c >= 0x3041 && c <= 0x3096) ||
  (c >= 0x30a1 && c <= 0x30fa) ||
  c === 0x30fc ||
  (c >= 0x3000 && c <= 0x3002) ||
  (c >= 0xff01 && c <= 0xff5e);

// Stride-16 UAX #29 WB4-WB13b FSM (9 states x 11 classes).
// Bit 4 (+16) adds 1 word; -1 delegates to Intl.Segmenter (non-whitelisted CPs or ENL+Extend).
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

const segmenterCache = new Map<string, Intl.Segmenter>();
const hasIntlSegmenter = (): boolean =>
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function';

function getSegmenter(
  locale: string,
  gran: 'grapheme' | 'word' | 'sentence',
): Intl.Segmenter {
  const key = `${locale}\0${gran}`;
  let seg = segmenterCache.get(key);
  if (!seg) {
    seg = new Intl.Segmenter(locale, { granularity: gran });
    segmenterCache.set(key, seg);
  }
  return seg;
}

const shouldMerge = (prev: string, next: string): boolean =>
  prev.charCodeAt(prev.length - 1) === 0x2e &&
  (TITLE_ABBR.test(prev) ||
    MID_ABBR.test(prev) ||
    (ETC_ABBR.test(prev) && /^[a-z]/.test(next)));

function countMerged(segments: Iterable<string | { segment: string }>): number {
  let count = 0;
  let prev: string | null = null;
  for (const item of segments) {
    const raw = typeof item === 'string' ? item : item.segment;
    const trimmed = raw.trim();
    if (trimmed) {
      if (prev && shouldMerge(prev, trimmed)) prev = `${prev} ${trimmed}`;
      else {
        prev = trimmed;
        count += 1;
      }
    }
    if (raw.includes('\n')) prev = null;
  }
  return count;
}

export function countSentencesWithRegex(text: string): number {
  if (!text.trim()) return 0;
  let count = 0;
  for (const rawLine of text.split('\n')) {
    const cleanLine = rawLine.trim();
    if (cleanLine) count += countMerged(cleanLine.split(REGEX_SENTENCE_SPLIT));
  }
  return count;
}

export function countSentences(text: string, locale = 'en'): number {
  if (!text.trim()) return 0;
  return hasIntlSegmenter()
    ? countMerged(getSegmenter(locale, 'sentence').segment(text))
    : countSentencesWithRegex(text);
}

export function countGraphemes(text: string, locale = 'en'): number {
  if (!text) return 0;
  let count = 0;
  let inCluster = false;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 0x0a || code === 0x0d) {
      if (code === 0x0a || text.charCodeAt(i + 1) !== 0x0a) count += 1;
      inCluster = false;
      continue;
    }
    const flags =
      code < LOW_LIMIT
        ? LOW_TABLE[code]
        : code >= 0xd800 &&
            code <= 0xdbff &&
            isLowSurrogate(text.charCodeAt(i + 1))
          ? ((i += 1), DELEGATE_FLAGS)
          : getWhitelistFlags(code);
    const g = flags & 0x30;
    if (
      g === G_BASE ||
      (flags === DELEGATE_FLAGS && isSimpleCjkGraphemeBase(code))
    ) {
      count += 1;
      inCluster = true;
    } else if (g === G_EXTEND) {
      if (!inCluster) {
        count += 1;
        inCluster = true;
      }
    } else if (g === G_CONTROL) {
      count += 1;
      inCluster = false;
    } else {
      if (!hasIntlSegmenter()) return Array.from(text).length;
      let n = 0;
      for (const s of getSegmenter(locale, 'grapheme').segment(text))
        if (s.segment) n += 1;
      return n;
    }
  }
  return count;
}

export const countWords = (text: string, locale = 'en'): number =>
  countTextStats(text, locale).words;

/**
 * Computes text statistics using a verified whitelist fast path (covering words,
 * combining-mark/ZWNJ grapheme clusters, and paragraphs in one pass) and delegates
 * every non-whitelisted scalar value to Intl.Segmenter.
 */
export function countTextStats(text: string, locale = 'en'): TextStats {
  if (!text) return EMPTY_TEXT_STATS;
  const useSeg = hasIntlSegmenter();
  let wordStart = 0;
  let wordEnd = text.length;
  while (wordStart < wordEnd && isWordEdgeIgnorable(text.charCodeAt(wordStart)))
    wordStart += 1;
  while (
    wordEnd > wordStart &&
    isWordEdgeIgnorable(text.charCodeAt(wordEnd - 1))
  )
    wordEnd -= 1;
  const hasWordText = wordStart < wordEnd;

  let [chars, charsNoSpaces, paragraphs, words, wordState] = [0, 0, 0, 0, 0];
  let [lineHasNonWs, inCluster, clusterIsWs] = [false, false, false];
  let [needsGraphemeSeg, needsWordSeg] = [false, !useSeg];

  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 0x0a || code === 0x0d) {
      if (code === 0x0a) {
        chars += 1;
        if (lineHasNonWs) {
          paragraphs += 1;
          lineHasNonWs = false;
        }
      } else if (text.charCodeAt(i + 1) !== 0x0a) chars += 1;
      inCluster = false;
      clusterIsWs = false;
      wordState = 0;
      continue;
    }

    // Once both words and graphemes are delegated (or text has no word content), only paragraph breaks need scanning.
    if (useSeg && (!hasWordText || needsWordSeg) && needsGraphemeSeg) {
      if (
        !lineHasNonWs &&
        !(code < LOW_LIMIT ? (LOW_TABLE[code] & BIT_WS) !== 0 : isHighWs(code))
      )
        lineHasNonWs = true;
      continue;
    }

    const flags =
      code < LOW_LIMIT
        ? LOW_TABLE[code]
        : code >= 0xd800 &&
            code <= 0xdbff &&
            isLowSurrogate(text.charCodeAt(i + 1))
          ? ((i += 1), DELEGATE_FLAGS)
          : getWhitelistFlags(code);
    const isWs =
      flags !== DELEGATE_FLAGS ? (flags & BIT_WS) !== 0 : isHighWs(code);
    if (!isWs) lineHasNonWs = true;

    if (!needsGraphemeSeg) {
      const g = flags & 0x30;
      if (
        g === G_BASE ||
        (flags === DELEGATE_FLAGS && isSimpleCjkGraphemeBase(code))
      ) {
        chars += 1;
        inCluster = true;
        clusterIsWs = isWs;
        if (!isWs) charsNoSpaces += 1;
      } else if (g === G_EXTEND) {
        if (!inCluster) {
          chars += 1;
          inCluster = true;
          clusterIsWs = isWs;
          if (!isWs) charsNoSpaces += 1;
        } else if (!isWs && clusterIsWs) {
          charsNoSpaces += 1;
          clusterIsWs = false;
        }
      } else if (g === G_CONTROL) {
        chars += 1;
        inCluster = false;
        clusterIsWs = false;
        if (!isWs) charsNoSpaces += 1;
      } else {
        needsGraphemeSeg = true;
        inCluster = false;
      }
    }

    if (hasWordText && !needsWordSeg && i >= wordStart && i < wordEnd) {
      const next = WORD_TRANS[(wordState << 4) | (flags & 0x0f)];
      if (next < 0) needsWordSeg = true;
      else {
        words += next >> 4;
        wordState = next & 0x0f;
      }
    }
  }
  if (lineHasNonWs) paragraphs += 1;

  if (needsGraphemeSeg) {
    chars = 0;
    charsNoSpaces = 0;
    if (useSeg) {
      for (const { segment } of getSegmenter(locale, 'grapheme').segment(
        text,
      )) {
        if (!segment) continue;
        chars += 1;
        if (segment.length === 1) {
          const c = segment.charCodeAt(0);
          if (!(c < LOW_LIMIT ? (LOW_TABLE[c] & BIT_WS) !== 0 : isHighWs(c)))
            charsNoSpaces += 1;
        } else if (segment !== '\r\n' && !WHITESPACE_ONLY.test(segment))
          charsNoSpaces += 1;
      }
    } else {
      for (const cp of text) {
        chars += 1;
        if (!WHITESPACE_ONLY.test(cp)) charsNoSpaces += 1;
      }
    }
  }

  let sentences = 0;
  if (!useSeg) {
    words = hasWordText
      ? text.slice(wordStart, wordEnd).split(/\s+/).filter(Boolean).length
      : 0;
    if (paragraphs > 0) sentences = countSentencesWithRegex(text);
  } else {
    if (!hasWordText) {
      words = 0;
    } else if (needsWordSeg) {
      words = 0;
      const wordSlice =
        wordStart === 0 && wordEnd === text.length
          ? text
          : text.slice(wordStart, wordEnd);
      for (const s of getSegmenter(locale, 'word').segment(wordSlice))
        if (s.isWordLike) words += 1;
    }
    if (paragraphs > 0)
      sentences = countMerged(getSegmenter(locale, 'sentence').segment(text));
  }

  return { words, chars, charsNoSpaces, sentences, paragraphs };
}

export function countTextStatsWithinLimit(
  text: string,
  locale = 'en',
  maxChars: number = TEXT_TOOL_LIMITS.maxInputChars,
): WordCountResult {
  return isWithinTextInputLimit(text, maxChars)
    ? { stats: countTextStats(text, locale), tooLarge: false }
    : { stats: EMPTY_TEXT_STATS, tooLarge: true };
}
