import { describe, expect, it } from 'vitest';

import { DELEGATE_FLAGS, WORD_CLASS_RANGES } from '@/lib/wordClassWhitelist';
import {
  countTextStats,
  getWhitelistFlags,
  trimWordEdges,
} from '@/lib/wordCount';

const wordSeg = new Intl.Segmenter('en', { granularity: 'word' });
const graphSeg = new Intl.Segmenter('en', { granularity: 'grapheme' });

function countIcuWords(text: string): number {
  const edgeTrimmed = trimWordEdges(text);
  if (!edgeTrimmed) return 0;
  let words = 0;
  for (const s of wordSeg.segment(edgeTrimmed)) {
    if (s.isWordLike) words += 1;
  }
  return words;
}

function countIcuGraphemes(text: string): {
  chars: number;
  charsNoSpaces: number;
} {
  let chars = 0;
  let charsNoSpaces = 0;
  for (const s of graphSeg.segment(text)) {
    if (!s.segment) continue;
    chars += 1;
    if (!/^\s+$/.test(s.segment)) charsNoSpaces += 1;
  }
  return { chars, charsNoSpaces };
}

function buildRequiredProbes(c: string): string[] {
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

describe('wordClassWhitelist', () => {
  it('re-verifies every whitelisted code point against the running ICU across all required probes', () => {
    let prevEnd = -1;
    let totalWhitelisted = 0;

    for (const [start, end, flags] of WORD_CLASS_RANGES) {
      expect(start).toBeGreaterThan(prevEnd);
      expect(end).toBeGreaterThanOrEqual(start);
      expect(flags).not.toBe(DELEGATE_FLAGS);
      prevEnd = end;

      for (let cp = start; cp <= end; cp += 1) {
        totalWhitelisted += 1;
        expect(getWhitelistFlags(cp)).toBe(flags);

        const c = String.fromCodePoint(cp);
        const probes = [
          ...buildRequiredProbes(c),
          `${c}\u200C${c}`,
          `a${c}a`,
          `1${c}1`,
          `\u05D0${c}\u05D0`,
          `${c}"${c}`,
          `${c},${c}`,
          `a_${c}`,
        ];

        for (const probe of probes) {
          const expectedWords = countIcuWords(probe);
          const expectedGraph = countIcuGraphemes(probe);
          const actual = countTextStats(probe, 'en');
          expect(
            actual.words,
            `U+${cp.toString(16).toUpperCase().padStart(4, '0')} words probe=${JSON.stringify(probe)}`,
          ).toBe(expectedWords);
          expect(
            actual.chars,
            `U+${cp.toString(16).toUpperCase().padStart(4, '0')} chars probe=${JSON.stringify(probe)}`,
          ).toBe(expectedGraph.chars);
          expect(
            actual.charsNoSpaces,
            `U+${cp.toString(16).toUpperCase().padStart(4, '0')} charsNoSpaces probe=${JSON.stringify(probe)}`,
          ).toBe(expectedGraph.charsNoSpaces);
        }
      }
    }

    expect(totalWhitelisted).toBeGreaterThan(1500);
  }, 30_000);

  it('delegates Hangul, Katakana prolonged sound mark, ZWJ, NNBSP, Indic, CJK, Thai, and astral code points to Intl.Segmenter', () => {
    const delegatedCodePoints = [
      0xac18, // Hangul syllable 갘
      0x11a8, // Hangul jongseong ᆨ
      0x30fc, // Katakana prolonged sound mark ー
      0x200d, // ZWJ
      0x202f, // NNBSP
      0x0915, // Devanagari क
      0x4e2d, // Han 中
      0x0e01, // Thai ก
      0x1f680, // Emoji 🚀
      0x1d400, // Mathematical Bold A 𝐀
      0x10fffe, // Unassigned astral scalar value
    ];

    for (const cp of delegatedCodePoints) {
      expect(getWhitelistFlags(cp)).toBe(DELEGATE_FLAGS);
      const c = String.fromCodePoint(cp);
      for (const probe of buildRequiredProbes(c)) {
        expect(
          countTextStats(probe, 'en').words,
          `U+${cp.toString(16).toUpperCase()} probe=${JSON.stringify(probe)}`,
        ).toBe(countIcuWords(probe));
      }
    }

    // Minimal Hangul / Katakana separator regressions reported by independent fuzzing.
    for (const sample of [
      '갘.갘',
      '갘:ー',
      'ー갘',
      '갘ᆨ',
      '갘\u200C갘',
      '갘_갘',
    ]) {
      expect(countTextStats(sample, 'en').words, sample).toBe(
        countIcuWords(sample),
      );
    }

    // Leading/trailing whitespace and BOM/ZWSP/WJ edge semantics.
    expect(countTextStats('\u202F\u202F', 'en').words).toBe(0);
    expect(countTextStats('\u00A0', 'en').words).toBe(0);
    expect(countTextStats('\u3000', 'en').words).toBe(0);
    expect(countTextStats('갘갘\uFEFF', 'en').words).toBe(1);
    expect(countTextStats('x_\uFEFF', 'en').words).toBe(1);
    expect(countTextStats('\uFEFFhello', 'en').words).toBe(1);
  });
});
