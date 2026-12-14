import { describe, expect, it } from 'vitest';

import {
  countGraphemes,
  countSentences,
  countSentencesWithRegex,
  countTextStats,
  countTextStatsWithinLimit,
  countWords,
  EMPTY_TEXT_STATS,
  trimWordEdges,
} from '@/lib/wordCount';

import type { TextStats } from '@/lib/wordCount';

// Reference Intl.Segmenter implementation preserved from v1.2.1 for differential testing.
const REF_TITLE_ABBREVIATION_END = /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.$/;
const REF_MID_SENTENCE_ABBREVIATION_END = /\b(?:vs|e\.g|i\.e)\.$/i;
const REF_ETC_ABBREVIATION_END = /\betc\.$/i;

function referenceCountTextStats(text: string, locale = 'en'): TextStats {
  const mergeAbbr = (segments: string[]): string[] => {
    const merged: string[] = [];
    for (const seg of segments) {
      const trimmed = seg.trim();
      if (!trimmed) continue;
      const prev = merged[merged.length - 1];
      const shouldMerge =
        prev !== undefined &&
        (REF_TITLE_ABBREVIATION_END.test(prev) ||
          REF_MID_SENTENCE_ABBREVIATION_END.test(prev) ||
          (REF_ETC_ABBREVIATION_END.test(prev) && /^[a-z]/.test(trimmed)));
      if (shouldMerge) {
        merged[merged.length - 1] = `${prev} ${trimmed}`;
      } else {
        merged.push(trimmed);
      }
    }
    return merged;
  };

  const trimmed = text.trim();
  const wordTarget = trimWordEdges(text);
  const wordSeg = new Intl.Segmenter(locale, { granularity: 'word' });
  let words = 0;
  if (wordTarget) {
    for (const s of wordSeg.segment(wordTarget)) {
      if (s.isWordLike) words += 1;
    }
  }

  const graphSeg = new Intl.Segmenter(locale, { granularity: 'grapheme' });
  let chars = 0;
  let charsNoSpaces = 0;
  for (const s of graphSeg.segment(text)) {
    if (!s.segment) continue;
    chars += 1;
    if (!/^\s+$/.test(s.segment)) charsNoSpaces += 1;
  }

  const sentSeg = new Intl.Segmenter(locale, { granularity: 'sentence' });
  let sentences = 0;
  if (trimmed) {
    for (const line of trimmed.split(/\n+/)) {
      const cleanLine = line.trim();
      if (!cleanLine) continue;
      const segs = Array.from(
        sentSeg.segment(cleanLine),
        ({ segment }) => segment,
      );
      sentences += mergeAbbr(segs).length;
    }
  }

  const paragraphs = trimmed
    ? trimmed
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean).length
    : 0;

  return { words, chars, charsNoSpaces, sentences, paragraphs };
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('wordCount', () => {
  it('returns zeroes for empty or whitespace-only text', () => {
    expect(countTextStats('')).toEqual({
      words: 0,
      chars: 0,
      charsNoSpaces: 0,
      sentences: 0,
      paragraphs: 0,
    });
    expect(countTextStats('   \n\t  ')).toEqual({
      words: 0,
      chars: 7,
      charsNoSpaces: 0,
      sentences: 0,
      paragraphs: 0,
    });
  });

  it('distinguishes lowercase units like ms. from title-case abbreviations like Ms.', () => {
    const delayText = 'The delay is 20 ms. Next.';
    expect(countSentences(delayText, 'en')).toBe(2);
    expect(countSentencesWithRegex(delayText)).toBe(2);

    const titleText = 'Ms. Rivera and Dr. Smith arrived. Next.';
    expect(countSentences(titleText, 'en')).toBe(2);
    expect(countSentencesWithRegex(titleText)).toBe(2);

    const latinAbbrev = 'Use tools, e.g. merge or convert, etc. Done.';
    expect(countSentences(latinAbbrev, 'en')).toBe(2);
    expect(countSentencesWithRegex(latinAbbrev)).toBe(2);
  });

  it('keeps Intl.Segmenter and regex fallback aligned for tested decimals, quotes, ellipses, lowercase continuations, and ?!', () => {
    const cases: Array<[string, number]> = [
      ['Pi is 3.14. Dr. Smith arrived early!', 2],
      ['The delay is 20 ms. Next.', 2],
      ['He said "Hello." She smiled.', 2],
      ['Wait... Are you sure?', 2],
      ['Wait... what? Really!', 2],
      ['The U.S. economy grew. Wow.', 2],
      ['3.14 is pi. ok', 1],
      ['Really?! Yes.', 2],
      ['First line\nSecond line.', 2],
    ];

    for (const [sample, expected] of cases) {
      expect(countSentences(sample, 'en'), `segmenter: ${sample}`).toBe(
        expected,
      );
      expect(countSentencesWithRegex(sample), `regex: ${sample}`).toBe(
        expected,
      );
    }
  });

  it('counts Arabic sentences with Arabic question marks', () => {
    const text = 'مرحباً بك في محطة الملفات! كيف حالك اليوم؟';
    const stats = countTextStats(text, 'ar');
    expect(stats.words).toBe(8);
    expect(stats.sentences).toBe(2);
    expect(stats.paragraphs).toBe(1);
  });

  it('counts Russian text across multiple paragraphs separated by line breaks', () => {
    const text = 'Привет мир! Как дела?\n\nЭто второй абзац.';
    const stats = countTextStats(text, 'ru');
    expect(stats.words).toBe(7);
    expect(stats.sentences).toBe(3);
    expect(stats.paragraphs).toBe(2);
    expect(stats.charsNoSpaces).toBe(countGraphemes(text.replace(/\s+/g, '')));
  });

  it('counts emoji and ZWJ sequences as single grapheme characters', () => {
    expect(countGraphemes('🚀')).toBe(1);
    expect(countGraphemes('👨‍👩‍👧‍👦')).toBe(1);
    const stats = countTextStats('Hi 👨‍👩‍👧‍👦!');
    expect(stats.chars).toBe(5);
    expect(stats.charsNoSpaces).toBe(4);
  });

  it('defines charsNoSpaces as original grapheme clusters not entirely whitespace without re-segmenting', () => {
    // Deleting whitespace before re-segmenting would merge "a" + "\u0301" or "🇺" + "🇸".
    expect(countTextStats(' \u0301')).toMatchObject({
      chars: 1,
      charsNoSpaces: 1,
    });
    expect(countTextStats(' \u200C')).toMatchObject({
      chars: 1,
      charsNoSpaces: 1,
    });
    expect(countTextStats('a \u0301b')).toMatchObject({
      chars: 3,
      charsNoSpaces: 3,
    });
    expect(countTextStats('🇺 🇸')).toMatchObject({
      chars: 3,
      charsNoSpaces: 2,
    });
    expect(countTextStats('👨‍👩‍👧‍👦 \u0301')).toMatchObject({
      chars: 2,
      charsNoSpaces: 2,
    });
    expect(countTextStats('  \r\n\t ')).toMatchObject({
      chars: 5,
      charsNoSpaces: 0,
    });
    expect(countTextStats('a\r\nb')).toMatchObject({
      chars: 3,
      charsNoSpaces: 2,
    });
  });

  it('segments CJK, Thai, and documented ICU edge cases via Intl.Segmenter', () => {
    expect(countWords('日本語のテスト', 'ja')).toBeGreaterThan(1);
    expect(countWords('ภาษาไทยทดสอบการนับคำ', 'th')).toBeGreaterThan(1);
    expect(countWords('foo_bar', 'en')).toBe(1);
    expect(countWords('__', 'en')).toBe(
      referenceCountTextStats('__', 'en').words,
    );
    expect(countTextStats('Привет\u202f\u202f\u0301 test', 'ru')).toEqual(
      referenceCountTextStats('Привет\u202f\u202f\u0301 test', 'ru'),
    );
  });

  it('strips leading/trailing whitespace and BOM/ZWSP/WJ before counting words', () => {
    expect(countWords('\u202F\u202F')).toBe(0);
    expect(countWords('\u00A0')).toBe(0);
    expect(countWords('\u3000')).toBe(0);
    expect(countWords('\uFEFF\u200B\u2060')).toBe(0);
    expect(countWords('갘갘\uFEFF')).toBe(1);
    expect(countWords('x_\uFEFF')).toBe(1);
    expect(countWords('\uFEFFhello')).toBe(1);
    expect(countWords('a_\u2060')).toBe(1);
    expect(countWords('\u200Bhello\u2060')).toBe(1);
  });

  it('rejects input exceeding maxInputChars without throwing or silently truncating', () => {
    const within = countTextStatsWithinLimit('Hello world.', 'en', 12);
    expect(within.tooLarge).toBe(false);
    expect(within.stats.words).toBe(2);

    const over = countTextStatsWithinLimit('Hello world!!', 'en', 12);
    expect(over.tooLarge).toBe(true);
    expect(over.stats).toEqual(EMPTY_TEXT_STATS);
  });

  it('matches the v1.2.1 reference implementation across 5,000 randomized multilingual strings', () => {
    const rand = createMulberry32(20261124);
    const pools: Record<string, readonly string[]> = {
      enSmart: [
        'Hello',
        'world',
        '\u201CHi.\u201D',
        '\u2018lazy\u2019',
        '\u2014',
        '\u2013',
        '\u2026',
        "don't",
        'don\u2019t',
        'well-known',
        'foo_bar',
        '_',
        '__',
        'https://example.com/a-b/c.html?x=1&y=2',
        'Dr.',
        'Ms.',
        '20',
        'ms.',
        '3.14',
        '1,000',
        '1,000.50',
        'a:b',
        '12:30',
        'e.g.',
        'etc.',
        '.',
        '!',
        '?',
        '...',
        '?!',
        ' ',
        '  ',
        '\t',
        '\n',
        '\r\n',
        '\r',
        '\n\n',
      ],
      ru: [
        'Привет',
        'мир',
        'Файловая',
        'станция',
        'что-то',
        '«привет»',
        'ёж',
        '—',
        '!',
        '?',
        '.',
        '...',
        '3,14',
        ' ',
        '\n',
        '\r\n',
        '\n\n',
      ],
      ar: [
        'مرحباً',
        'محطة',
        'الملفات',
        'اليوم',
        'مَحَطَّةُ',
        'المَلَفَّاتِ',
        'أَدَاةٌ',
        'مَجَّانِيَّةٌ',
        '١٬٠٠٠',
        '٣٫١٤',
        '؟',
        '!',
        '.',
        '،',
        '؛',
        ' ',
        '\n',
        '\r\n',
        '2026',
      ],
      emoji: [
        '🚀',
        '👨‍👩‍👧‍👦',
        '👍🏽',
        '🇺🇸',
        '🇺',
        '🇸',
        '1️⃣',
        'e\u0301',
        '\u0301',
        'a\u0301.b\u0301',
        ' ',
        '\n',
        'Hi',
        '!',
      ],
      cjk: [
        '日本語',
        'の',
        'テスト',
        '中文',
        '分词',
        'カタカナ',
        'ひらがな',
        '。',
        '！',
        ' ',
        '\n',
      ],
      thai: ['ภาษาไทย', 'ทดสอบ', 'การนับคำ', '123', '.', ' ', '\n'],
      mixed: [
        'Hello',
        '\u201CHi\u201D',
        '\u2014',
        'don\u2019t',
        'foo-bar',
        'foo_bar',
        'https://a.b/c?x=1',
        'مرحباً',
        'مَحَطَّةُ',
        'Привет',
        '日本語',
        'ภาษาไทย',
        '👨‍👩‍👧‍👦',
        '🇺🇸',
        '3.14',
        '1,000',
        'Dr.',
        'ms.',
        "it's",
        'a:b',
        '12:30',
        'e\u0301',
        '\u0301',
        '؟',
        '...',
        ' ',
        '\t',
        '\r\n',
        '\n',
        '\u00a0',
        '\u202f',
      ],
    };

    const categories: Array<{ pool: readonly string[]; locale: string }> = [
      { pool: pools.enSmart, locale: 'en' },
      { pool: pools.ru, locale: 'ru' },
      { pool: pools.ar, locale: 'ar' },
      { pool: pools.emoji, locale: 'en' },
      { pool: pools.cjk, locale: 'ja' },
      { pool: pools.thai, locale: 'th' },
      { pool: pools.mixed, locale: 'en' },
    ];

    for (let i = 0; i < 5000; i += 1) {
      const { pool, locale } = categories[i % categories.length];
      const tokenCount = Math.floor(rand() * 24);
      let sample = '';
      for (let j = 0; j < tokenCount; j += 1) {
        sample += pool[Math.floor(rand() * pool.length)];
      }

      const actual = countTextStats(sample, locale);
      const expected = referenceCountTextStats(sample, locale);
      expect(
        actual,
        `case #${i} (${locale}): ${JSON.stringify(sample)}`,
      ).toEqual(expected);
    }
  });

  it('matches the reference across 5,000 multi-script stress strings (Hangul, Devanagari, Hebrew, Persian ZWNJ, Kana U+30FC, emoji, separators)', () => {
    const rand = createMulberry32(20261126);
    const separators = [
      '.',
      ':',
      '_',
      "'",
      '\u2019',
      '"',
      ',',
      '-',
      ' ',
      '\t',
      '\n',
      '\r\n',
      '\u200C',
      '\u200D',
      '\u2060',
      '\u00AD',
      '\u200B',
      '\u0301',
      '\u202F',
      '\uFEFF',
    ];
    const scriptPools: Array<{ tokens: readonly string[]; locale: string }> = [
      {
        locale: 'ko',
        tokens: [
          '갘',
          '한글',
          '파일',
          '스테이션',
          'ᆨ',
          'ᄀ',
          'ᅡ',
          'ー',
          '123',
          'a',
          ...separators,
        ],
      },
      {
        locale: 'hi',
        tokens: [
          'फ़ाइल',
          'स्टेशन',
          'निःशुल्क',
          'ब्राउज़र',
          'क्\u200Dष',
          '।',
          '१२३',
          'a',
          ...separators,
        ],
      },
      {
        locale: 'he',
        tokens: [
          'שָׁלוֹם',
          'עוֹלָם',
          'צה"ל',
          'א',
          'ב',
          '\u05B0',
          '\u05BC',
          '׳',
          '״',
          '123',
          'a',
          ...separators,
        ],
      },
      {
        locale: 'fa',
        tokens: [
          'می\u200Cروم',
          'خانه\u200Cها',
          'فایل\u200Cها',
          'پژوهش',
          '۰٫۵',
          '۱٬۰۰۰',
          'فہرستیں\u200Cدیکھیں',
          '،',
          '؛',
          '؟',
          ...separators,
        ],
      },
      {
        locale: 'ja',
        tokens: [
          'ファイル',
          'スーパー',
          'ー',
          'カタカナ',
          'ひらがな',
          '日本語',
          '갘',
          '。',
          '1',
          'a',
          ...separators,
        ],
      },
      {
        locale: 'en',
        tokens: [
          '👨‍👩‍👧‍👦',
          '👍🏽',
          '🇺🇸',
          '🇺',
          '🇸',
          '1️⃣',
          '🚀',
          '©\uFE0F',
          '갘',
          'ー',
          'שָׁלוֹם',
          'می\u200Cروم',
          'फ़ाइल',
          'a',
          '1',
          ...separators,
        ],
      },
    ];

    for (let i = 0; i < 5000; i += 1) {
      const { tokens, locale } = scriptPools[i % scriptPools.length];
      const tokenCount = 1 + Math.floor(rand() * 20);
      let sample = '';
      for (let j = 0; j < tokenCount; j += 1) {
        sample += tokens[Math.floor(rand() * tokens.length)];
      }

      const actual = countTextStats(sample, locale);
      const expected = referenceCountTextStats(sample, locale);
      expect(
        actual,
        `multi-script case #${i} (${locale}): ${JSON.stringify(sample)}`,
      ).toEqual(expected);
    }
  });
});
