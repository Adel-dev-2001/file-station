# Word Counter Internals

This document details how [`src/lib/wordCount.ts`](../src/lib/wordCount.ts) and [`src/lib/wordClassWhitelist.ts`](../src/lib/wordClassWhitelist.ts) compute word, character, non-space character, sentence, and paragraph statistics.

## Counting Definitions

- **Words**: Leading and trailing whitespace (`\s`, including `U+00A0`, `U+202F`, `U+3000`) plus `U+FEFF` (BOM), `U+200B` (ZWSP), and `U+2060` (Word Joiner) are stripped via `trimWordEdges()` before word counting. Whitespace-only or edge-ignorable-only input always counts `0` words (including `"\u202F\u202F"`, `"\u00A0"`, and `"\u3000"`). Trimming edge `U+FEFF`/`U+200B`/`U+2060` also prevents ICU from folding a trailing `U+FEFF` into a Hangul or `_`-terminated segment and dropping `isWordLike` (so `"갘갘\uFEFF"` and `"x_\uFEFF"` count `1`). All remaining text matches `Intl.Segmenter(locale, { granularity: 'word' })` (`isWordLike` segment count).
- **Characters (`chars`)**: UAX #29 extended grapheme cluster count of the original text.
- **Characters without spaces (`charsNoSpaces`)**: Number of grapheme clusters of the **original** text that are not entirely whitespace (`/^\s+$/`). Whitespace is never deleted before re-segmenting, so `"a \u0301b"` counts `3` non-whitespace clusters (`["a", " \u0301", "b"]`) and `"🇺 🇸"` counts `2` (`["🇺", "🇸"]`) rather than merging across deleted spaces.
- **Paragraphs**: Non-empty lines separated by line breaks (`\n+`).
- **Sentences**: `Intl.Segmenter(locale, { granularity: 'sentence' })` with case-sensitive title abbreviation merging (`Mr.`, `Mrs.`, `Ms.`, `Dr.`, `Prof.`, `Sr.`, `Jr.`, `St.`), case-insensitive Latin abbreviations (`vs.`, `e.g.`, `i.e.`), and lowercase-continued `etc.`, plus a regex fallback aligned on tested cases when `Intl.Segmenter` is unavailable.

## Verified Whitelist & Delegation Scope

The single-pass scanner in `src/lib/wordCount.ts` uses a committed, regenerable whitelist (`src/lib/wordClassWhitelist.ts`) of **1,710 scalar values** packed into `123` inclusive `[start, end, flags]` ranges covering blocks stable since Unicode 14.0 or earlier:

- **Verified fast path (words + graphemes)**:
  - Basic Latin (`U+0009..U+000D`, `U+0020..U+007E`)
  - Latin-1 Supplement, Latin Extended-A/B, and Latin Extended Additional (`U+00A0..U+024F`, `U+1E00..U+1EFF`, excluding `Extended_Pictographic` `©`, `®`)
  - Combining Diacritical Marks (`U+0300..U+036F`)
  - Greek & Coptic (`U+0370..U+03FF`) and Cyrillic (`U+0400..U+04FF`)
  - Hebrew including niqqud points, geresh, gershayim, and quotes (`U+0590..U+05FF`, with explicit UAX #29 `HL × Double_Quote × HL` handling)
  - Arabic, Persian, and Urdu including tashkeel diacritics and ZWNJ `U+200C` (`U+0606..U+06FF`, excluding `U+061C` and `U+06DD`)
  - Verified General Punctuation (`U+2000..U+2060` minus `ZWJ`, bidi controls, line/paragraph separators, `NNBSP`, `‼`, `⁉`) and `€` (`U+20AC`)
- **Delegated to `Intl.Segmenter`**:
  - Every scalar value outside the whitelist (`1,110,354` scalar values), including Hangul syllables and jamo, Katakana prolonged sound mark (`U+30FC`), Devanagari/Hindi, Han/Chinese, Hiragana/Katakana, Thai, Lao, Khmer, Myanmar, emoji/`Extended_Pictographic`, `ZWJ` (`U+200D`), `NNBSP` (`U+202F`), `BOM` (`U+FEFF`, when internal), and all astral planes.
  - Known ICU rule-status corner transitions (`ExtendNumLet + Extend` and `MidLetter/MidNumLet + Extend`, such as `"a_\u0301"` and `"ל'\u00AD"`).
  - For Chinese (`U+4E00..U+9FFF`), Hiragana (`U+3041..U+3096`), Katakana (`U+30A1..U+30FA`, `U+30FC`), CJK punctuation (`U+3000..U+3002`), and Fullwidth ASCII (`U+FF01..U+FF5E`), word counting still delegates to `Intl.Segmenter` while verified standalone `G_BASE` code points avoid a second full grapheme pass unless a combining or non-base character appears.

## Verification Harness & ICU Engine Notes

- **`npm run verify:wordclasses`** ([`scripts/verify-word-classes.mjs`](../scripts/verify-word-classes.mjs)): Tests **every Unicode scalar value** (`1,112,064` total: BMP and astral, excluding surrogates `U+D800..U+DFFF`) across 22 required word probes (`c`, `c+c`, `c+" "+c`, `c+"."+c`, `c+"'"+c`, `c+"’"+c`, `c+":"+c`, `c+"_"+c`, `c+"-"+c`, `"1"+c`, `c+"1"`, `"1."+c`, `c+".1"`, `c+U+200C`, `c+U+200D`, `c+U+2060`, `c+U+00AD`, `c+U+0301`, `c+"ー"`, `"ー"+c`, `"a"+c`, `c+"a"`) plus `14,641` (`11^4`) 4-token FSM combinations against `Intl.Segmenter` and `countTextStats`, requiring `0` mismatches. Regenerate the table with `node scripts/verify-word-classes.mjs --write`.
- **Unit re-verification (`npm test`)**: [`src/lib/wordClassWhitelist.test.ts`](../src/lib/wordClassWhitelist.test.ts) re-verifies all `1,710` whitelisted code points (`words`, `chars`, `charsNoSpaces`) against the running Node ICU on every test run (Node 20, 22, and 24 in CI).
- **Browser ICU differences**: Browsers ship their own ICU builds (Chromium/V8, Firefox/SpiderMonkey, Safari/WebKit), so `Intl.Segmenter` counts for rare scripts or recently assigned Unicode code points may differ slightly across engines.

## Per-Script Benchmarks (`npm run bench`)

[`scripts/bench-text.mjs`](../scripts/bench-text.mjs) prints the active Node, ICU, Unicode, and CPU model and measures real `src/lib/wordCount.ts` and `src/lib/jsonFormat.ts` timings (median of 3 runs). The numbers below were measured on the author's development machine (**`Intel(R) Core(TM) i5-6500 CPU @ 3.20GHz`**, 4 logical cores, Windows x64, Node `v24.18.0`, ICU `78.3`, Unicode `17.0`). Timings are machine-dependent and **`npm run bench` is not a CI gate**; set `BENCH_BUDGET_SCALE=<factor>` (default `1`) if running on slower hardware without weakening the default budgets:

| Workload                                                          | Path           | Median Time | Default Budget |
| ----------------------------------------------------------------- | -------------- | ----------- | -------------- |
| Word Counter — English ASCII (1,000,000 chars)                    | Fast path      | `81.0 ms`   | `< 250 ms`     |
| Word Counter — English smart quotes & em dashes (1,000,000 chars) | Fast path      | `78.3 ms`   | `< 250 ms`     |
| Word Counter — Russian (1,000,000 chars)                          | Fast path      | `74.5 ms`   | `< 250 ms`     |
| Word Counter — Arabic (1,000,000 chars)                           | Fast path      | `67.8 ms`   | `< 250 ms`     |
| Word Counter — Arabic with tashkeel (1,000,000 chars)             | Fast path      | `77.9 ms`   | `< 250 ms`     |
| Word Counter — Persian with ZWNJ (1,000,000 chars)                | Fast path      | `66.8 ms`   | `< 250 ms`     |
| Word Counter — Urdu with ZWNJ (1,000,000 chars)                   | Fast path      | `65.4 ms`   | `< 250 ms`     |
| Word Counter — Hebrew with points (1,000,000 chars)               | Fast path      | `79.6 ms`   | `< 250 ms`     |
| Word Counter — Hindi / Devanagari (1,000,000 chars)               | Delegated      | `222.7 ms`  | `< 600 ms`     |
| Word Counter — Korean Hangul + separators (1,000,000 chars)       | Delegated      | `321.9 ms`  | `< 600 ms`     |
| Word Counter — Japanese Kana + `U+30FC` (1,000,000 chars)         | Delegated\*    | `334.8 ms`  | `< 600 ms`     |
| Word Counter — Chinese (1,000,000 chars)                          | Delegated\*    | `346.5 ms`  | `< 600 ms`     |
| Word Counter — Thai (1,000,000 chars)                             | Delegated      | `266.6 ms`  | `< 600 ms`     |
| Word Counter — Emoji-heavy (1,000,000 chars)                      | Delegated      | `208.5 ms`  | `< 600 ms`     |
| Word Counter — Arabic (5,000,000 chars)                           | Fast path      | `304.5 ms`  | `< 1,500 ms`   |
| Word Counter — Arabic with tashkeel (5,000,000 chars)             | Fast path      | `384.3 ms`  | `< 1,500 ms`   |
| JSON Formatter — Lossless format (5,242,875 bytes)                | Parse + 1 pass | `207.6 ms`  | `< 500 ms`     |
| JSON Formatter — Minify (5,242,875 bytes)                         | Parse + 1 pass | `67.6 ms`   | —              |

\*Japanese Kana and Chinese words always delegate to `Intl.Segmenter`; verified standalone `G_BASE` code points skip the redundant grapheme pass unless a combining or non-base character appears.

## Design Decisions

### Why a verified whitelist + `Intl.Segmenter` delegation instead of plain `Intl.Segmenter`

Plain `Intl.Segmenter` (word + grapheme + sentence passes) is accurate, but iterating over 1,000,000–5,000,000 characters in V8/ICU takes ~700–900 ms for 1M characters of non-ASCII text (smart-punctuation English, Russian, Arabic) and ~3,375 ms for 5M characters of Arabic. Because the Word Counter supports up to 5,242,880 characters (`5 × 1024²`) and runs on the main thread with `useDeferredValue`, calling plain `Intl.Segmenter` for every keystroke on large documents creates noticeable UI stalls.

An earlier blacklist approach (delegating only Han, Hiragana, Katakana, Thai, Lao, Khmer, Myanmar, and Hebrew) proved brittle under independent fuzzing: unlisted code points such as Hangul syllables with separators (`"갘.갘"`) and the Katakana prolonged sound mark (`"ー"`, `U+30FC`, `Script=Common`) entered the fast-path FSM and disagreed with `Intl.Segmenter`.

Switching to an **opt-in verified whitelist** (`src/lib/wordClassWhitelist.ts`) paired with automatic delegation solves both problems:

- **Latency**: Latin, Cyrillic, Greek, Arabic, Persian/Urdu (with ZWNJ), and Hebrew (with niqqud points and quotes) run in one byte-table pass without allocating segment objects (~65–85 ms per 1M chars, ~305–385 ms per 5M chars on the author's machine), avoiding the complexity of a Web Worker or third-party tokenizer dependencies while keeping the lazy `WordCount` chunk at ~3.85 kB gzipped.
- **Safety by default**: Any script or code point outside the 1,710 verified scalar values immediately delegates to `Intl.Segmenter` instead of guessing its UAX #29 class.

### What this approach costs

- **Code and table maintenance**: Keeping `src/lib/wordCount.ts` (~377 lines) and `src/lib/wordClassWhitelist.ts` (123 merged ranges) instead of a ~40-line wrapper around `Intl.Segmenter`.
- **Verification machinery**: Maintaining the exhaustive 1,112,064-scalar-value harness (`scripts/verify-word-classes.mjs`), two 5,000-string differential fuzzers, and the Vitest ICU re-verification test (`src/lib/wordClassWhitelist.test.ts`), which adds ~3–5 seconds to `npm test`.
- **ICU version coupling**: Because the whitelist encodes ICU's `isWordLike` behavior (including edge rules like delegating `ExtendNumLet + Extend` and `MidLetter/MidNumLet + Extend`), it must stay restricted to Unicode blocks stable across Node 20, 22, and 24 (and browsers). If a future ICU release changes a whitelisted code point's word-break property, `wordClassWhitelist.test.ts` fails loudly so the table can be regenerated or narrowed.
