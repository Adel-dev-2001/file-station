# Testing & Verification

This document lists the automated unit, end-to-end, accessibility, benchmark, and audit checks maintained in File Station.

## Unit Tests (`npm test`)

Vitest runs **101 tests across 23 suites** colocated with source files (`src/**/*.test.ts`):

- `src/fonts.test.ts` (2): Verifies `src/fonts.css` and built `dist/assets/` ship only `.woff2` font files (zero legacy `.woff`) for the 14 used subsets/weights (`cairo-arabic` 400–800, `cairo-latin` 400–800, `inter-cyrillic` 400–700). Note that Latin Extended, Cyrillic Extended (`cyrillic-ext`), Greek, and Vietnamese glyphs are intentionally omitted from the bundled subsets and fall back to the system font.
- `src/hooks/useInViewReveal.test.ts` (4): Verifies `prefers-reduced-motion` bypass, initial `IntersectionObserver` disconnect without forced `getBoundingClientRect()` reflow for above-the-fold sections, and one-shot reveal class enhancement without hiding content.
- `src/hooks/usePageMeta.test.ts` (2): Open Graph `og:locale` mapping for `en`, `ar`, `ru`, regional variants, and `en_US` fallback.
- `src/i18n.test.ts` (7): Verifies regional tag normalization, language detection priority (`?lng=` > `localStorage` > `navigator` > `htmlTag` > `en`), lazy loading of `ar`/`ru` bundles, one retry after failure (retry succeeds; retry fails and falls back to English without overwriting stored `i18nextLng`, setting `html` `lang`/`dir` to the rendered language and surfacing the banner error state), safe `changeAppLanguage` failure handling keeping the active language, and exclusion of non-default locales from the initial landing JS chunk.
- `src/lib/base64.test.ts` (5): UTF-8 round-trips (English, Arabic, Russian, emoji), `base64url` and whitespace handling, malformed Base64, and invalid UTF-8 rejection.
- `src/lib/bootstrapFallback.test.ts` (1): Verifies `renderBootstrapFallback` renders a CSP-safe static recovery message and reload link if app bootstrap throws before React mounts.
- `src/lib/clipboard.test.ts` (6): `navigator.clipboard.writeText` success/rejection, `document.execCommand('copy')` boolean verification, and fallback failure handling.
- `src/lib/color.test.ts` (3): Relative luminance, contrast ratio, and QR inverted/low-contrast detection.
- `src/lib/extension.test.ts` (5): Extension normalization, 1 to 12 character validation, trailing-dot base names (`file.` -> `file.txt`), dotfiles, and multi-dot filenames.
- `src/lib/fileLimits.test.ts` (2): Byte limits and 20-megapixel image bounds.
- `src/lib/id.test.ts` (3): `crypto.randomUUID`, `crypto.getRandomValues` v4 UUID fallback for non-secure contexts, and counter fallback.
- `src/lib/jsonError.test.ts` (5): Strict iterative RFC 8259 validator covering all 11 error reasons (missing value, trailing comma, unexpected token, mismatched/missing bracket, unterminated string, invalid escape, control character, invalid number, trailing characters, unexpected end), 1-based LF/CRLF lines and Unicode code-point columns (emoji, astral keys, tabs, unpaired surrogates), and a **20,000-case differential fuzz** matching `JSON.parse` accept/reject 100% and reporting a 1-based line, column, and reason for 100% of rejected inputs.
- `src/lib/jsonFormat.test.ts` (6): Single-pass lossless formatting and minifying for big integers, trailing zeros (`1.10`), scientific notation (`1e3`), `-0`, duplicate keys, escapes, empty containers, invalid JSON, and large-input speed.
- `src/lib/qr.test.ts` (5): UTF-8 byte counting, mode detection (numeric, alphanumeric, byte), and empirical `react-dom/server` `QRCodeSVG` rendering/throwing verification at exact level H capacity and capacity+1 (`3,057`, `1,852`, `1,273`), plus `1,300` uppercase/lowercase, `3,000` digits, emoji, and Arabic cases.
- `src/lib/textLimits.test.ts` (4): 5,242,880-character (`5 × 1024²`) input limit, 1,000,000-character non-blocking warning threshold, and 100,000-character display preview truncation.
- `src/lib/wordClassWhitelist.test.ts` (2): Re-verifies every one of the **1,710 committed whitelist code points** (`src/lib/wordClassWhitelist.ts`) against the running Node ICU across all 22 required word probes plus Hebrew/quote/separator probes (`words`, `chars`, `charsNoSpaces`), and confirms Hangul (`갘`, `ᆨ`), Katakana `ー` (`U+30FC`), ZWJ, NNBSP, Devanagari, CJK, Thai, emoji, and astral scalar values delegate to `Intl.Segmenter` with `0` mismatches.
- `src/lib/wordCount.test.ts` (12): Empty input, case-sensitive title abbreviations (`20 ms. Next.` = 2 sentences), `Intl.Segmenter` and regex fallback alignment for tested cases, grapheme-based emoji counting, original-grapheme `charsNoSpaces` without re-segmenting, leading/trailing whitespace and `U+FEFF`/`U+200B`/`U+2060` word edge regressions (`"\u202F\u202F"` = 0, `"갘갘\uFEFF"` = 1, `"x_\uFEFF"` = 1, `"\uFEFFhello"` = 1), `maxInputChars` rejection, and **two 5,000-string randomized differential suites** (`10,000` strings total) reporting `0` mismatches against the `Intl.Segmenter` reference.
- `src/services/imageService.test.ts` (3): Output MIME validation, silent PNG fallback rejection with `UnsupportedOutputFormatError`, and `null`-blob rejection from failed canvas encoding.
- `src/services/passwordService.test.ts` (5): Length bounds, required groups, allowed character sets, and rejection sampling with mocked `crypto.getRandomValues`.
- `src/services/pdfService.test.ts` (4): Real PDF creation and merging via `pdf-lib`, page counts, and typed errors for too few files, corrupt bytes, and encrypted PDFs.
- `src/locales/locales.test.ts` (5): Key parity across `en`/`ar`/`ru`, non-empty values, resolved static keys, zero unused keys, and 70-to-160-character meta description enforcement for all 13 routes in all 3 locales.
- `src/routes.test.ts` (6): Unique paths, sync with `routes.meta.json`, trailing-slash matching, category completeness, literal `$` replacement safety, no `<meta name="title">`, omitted canonical on `404.html`, and prerender/sitemap route count parity.
- `src/themeInitCsp.test.ts` (4): Verifies the Vite `transformIndexHtml` plugin inlines `theme-init` with locale-chunk `<link rel="modulepreload">` injection matching `detectInitialLanguage` priority (`?lng=` > `localStorage` > `navigator.languages` > `navigator.language` > `htmlTag`), recomputes a matching `'sha256-...'` digest (no `'unsafe-inline'` in `script-src`; `style-src` retains `'unsafe-inline'` for dynamic component styles) across `index.html`, all 13 prerendered routes, `404.html`, and built `dist/_headers`, asserts committed `public/_headers` and `vercel.json` match on default `/file-station/` builds, and confirms no external `theme-init.js` remains. The `dist/` checks in `themeInitCsp.test.ts`, `fonts.test.ts`, and `i18n.test.ts` fail explicitly in CI when `dist/` is absent and call `ctx.skip()` locally.

## End-to-End & Accessibility Tests (`npm run e2e` / `npm run e2e:all`)

Playwright (`e2e/`) runs **32 tests per browser** (`96` total across Chromium, Firefox, and WebKit) against the built `dist/` bundle served via `vite preview`:

```bash
npm run build
npm run e2e:install   # first run only (Chromium)
npm run e2e           # Chromium (runs on every CI push / PR)
npm run e2e:all       # Chromium + Firefox + WebKit (also available via manual CI workflow_dispatch)
```

- `e2e/accessibility.spec.ts` (13): `axe-core` WCAG 2.0/2.1 A & AA checks across all 13 routes + `404` in English (light & dark), Arabic RTL (`?lng=ar`, light), and Russian Cyrillic (`?lng=ru`, light), plus 7 interactive states (desktop nav, language menu, mobile menu, image loaded, extension file loaded, QR over-capacity alert, and locale-load failure banner) in light and dark modes; a negative self-test proving the focus detector flags `<textarea class="outline-none focus:ring-0">` inside a shadowed card; before/after computed-style keyboard `Tab` focus verification using unique DOM-path element keys with a 150-stop cap across all 13 routes + `404` in light and dark modes; and card focus-ring/slider clipping guards (`en` and `ar`) checking the first and last interactive control of every tool card (all 9 tools) plus QR, Password, and Image sliders at min/max against straight edges and rounded corner arcs while preserving the JSON card footer-bar clipping fix.
- `e2e/regressions.spec.ts` (9): QR capacity (`500`, `1300` upper/lower, `2000`, `3000`, `3000` digits) without reaching `ErrorBoundary`; lossless JSON formatting, input-edit reset, and localized line/column/reason errors (`Line 1, column 6: Missing value.`); 3 MB Base64 separated native textarea assignment vs app-owned processing (`< 1,000 ms` asserted; non-blocking warning above `1,000,000` chars); `"The delay is 20 ms. Next."` sentence count (`2`); denied-clipboard failure handling; home-page visibility checks verifying every section and heading stays at computed `opacity: 1` without scrolling or `IntersectionObserver` with `prefers-reduced-motion` both off and on; blocked `ar`/`ru` chunk initial-load English fallback (zero uncaught page errors, accessible `role="status"` banner, and working Retry after unblocking; stored-language preservation is verified in `src/i18n.test.ts`); and failing chunk on language-menu switch keeping the active UI usable with a retryable/dismissible banner.
- `e2e/workflows.spec.ts` (10): Skip link first-Tab focus and jump to `<main>`; route-change focus to `<main>` and `document.title` update; `Escape` focus return on desktop nav, language, and mobile disclosure menus; theme persistence with `.dark` present at `DOMContentLoaded`; language persistence and `?lng=` override; zero console errors, page errors, and `securitypolicyviolation` events across all routes + `404`; PDF merge of two generated PDFs verifying a 3-page output; transparent-corner PNG -> JPG white corner pixel check; WebP `RIFF....WEBP` magic-byte check (or disabled fallback where unsupported); and Password Generator option/length/empty-group/copy verification.

Browser-specific notes for `npm run e2e:all`:

- **Firefox**: WebP `RIFF....WEBP` is verified directly from the app's `image/webp` `Blob` because Playwright's Firefox driver does not emit `download` events for `image/webp` blob anchors.
- **WebKit**: The WebP radio is disabled on Windows WebKit where `canvas.toDataURL('image/webp')` is unsupported.

## Language First-Render Timing (`scripts/measure-lang-timing.mjs`)

[`scripts/measure-lang-timing.mjs`](../scripts/measure-lang-timing.mjs) uses Playwright + CDP (`150 ms` RTT, `1.6 Mbps` down, `4x` CPU slowdown, 7 interleaved runs per language) to measure `h1`-visible time and FCP for `en`, `ar`, and `ru`. Measured on `Intel(R) Core(TM) i5-6500 CPU @ 3.20GHz` (Windows x64, Node `v24.18.0`):

- **`v1.2.4` baseline** (lazy `ar`/`ru`, no preload): `en` h1 `1,542 ms` / FCP `1,568 ms`, `ar` h1 `2,009 ms` (`+467 ms`) / FCP `2,032 ms` (`+464 ms`), `ru` h1 `2,089 ms` (`+547 ms`) / FCP `2,116 ms` (`+548 ms`).
- **`v1.2.5`** (inline `<link rel="modulepreload">` for matching locale chunk, script-scoped font stacks & fallback metrics, off-screen layout deferral): `en` h1 `1,760 ms` / FCP `1,808 ms`, `ar` h1 `1,906 ms` (`+146 ms`) / FCP `1,980 ms` (`+172 ms`), `ru` h1 `1,950 ms` (`+190 ms`) / FCP `2,048 ms` (`+240 ms`).

## Lighthouse Audits (`npm run lighthouse`)

**All Lighthouse medians in this repository are English (`/`) unless explicitly stated.** Starting in `v1.2.5`, Lighthouse CI ([`lighthouserc.json`](../lighthouserc.json)) runs **3 mobile runs and 3 desktop runs** across all three interface languages (`/`, `/?lng=ar`, `/?lng=ru`) against `vite preview` and asserts median `performance >= 0.9`, `accessibility = 1`, `best-practices = 1`, `seo = 1`, and `CLS <= 0.1`:

```bash
npm run build
npm run lighthouse
```

Mobile Lighthouse uses simulated 4x CPU throttling, so Performance scores depend strongly on the host machine's `environment.benchmarkIndex`. All measurements below were collected on **`Intel(R) Core(TM) i5-6500 CPU @ 3.20GHz`** (4 logical cores, 16 GB RAM, Windows x64, Node `v24.18.0`):

| Version & Run Set                                     | Locale | Preset  | Runs | Median `benchmarkIndex`    | Perf Median (Runs)                | Median TBT | Median LCP | Median CLS | LHCI Assert    |
| ----------------------------------------------------- | ------ | ------- | ---- | -------------------------- | --------------------------------- | ---------- | ---------- | ---------- | -------------- |
| `v1.2.3` (evidence bundle)                            | `en`   | Mobile  | 3    | `~1430`                    | `73` (`73, 83, 72`)               | `1,058 ms` | —          | `<= 0.1`   | Fail           |
| `v1.2.3` (standalone baseline)                        | `en`   | Mobile  | 5    | `1726.5` (`1317–1756`)     | `91` (`93, 83, 89, 91, 94`)       | `253 ms`   | `2,796 ms` | `0.0001`   | Pass           |
| `v1.2.3` (alternating A/B, side A)                    | `en`   | Mobile  | 5    | `1582.5` (`1514.5–1701.5`) | `89` (`89, 93, 84, 90, 89`)       | `313 ms`   | `2,781 ms` | `0.0001`   | Fail           |
| `v1.2.4` (alternating A/B, side B, post-`npm update`) | `en`   | Mobile  | 5    | `1662.5` (`1560.5–1710`)   | `97` (`100, 96, 99, 97, 96`)      | `198 ms`   | `782 ms`   | `0.0042`   | Pass           |
| `v1.2.5` (5-run check, idle host)                     | `en`   | Mobile  | 5    | `1856` (`1822–1870.5`)     | `99` (`99, 99, 100, 98, 98`)      | `118 ms`   | `769 ms`   | `0.0036`   | Pass           |
| `v1.2.5` (5-run check, idle host)                     | `ar`   | Mobile  | 5    | `1860.5` (`1848.5–1910.5`) | `98` (`96, 98, 99, 99, 96`)       | `175 ms`   | `783 ms`   | `0.0152`   | Pass           |
| `v1.2.5` (5-run check, idle host)                     | `ru`   | Mobile  | 5    | `1860` (`1769.5–1868.5`)   | `98` (`99, 96, 90, 98, 99`)       | `155 ms`   | `781 ms`   | `0.0087`   | Pass           |
| `v1.2.5` (5-run check, scoped fonts)                  | `en`   | Mobile  | 5    | `1695` (`1653.5–1769`)     | `97` (`99, 99, 97, 97, 97`)       | `182 ms`   | `776 ms`   | `0.0041`   | Pass           |
| `v1.2.5` (5-run check, scoped fonts)                  | `ar`   | Mobile  | 5    | `1744.5` (`1663–1765`)     | `91` (`87, 91, 93, 84, 94`)       | `386 ms`   | `776 ms`   | `0.012`    | Pass           |
| `v1.2.5` (5-run check, scoped fonts)                  | `ru`   | Mobile  | 5    | `1745.5` (`1557.5–1775`)   | `87` (`83, 84, 96, 95, 87`)       | `517 ms`   | `775 ms`   | `0.0055`   | Fail (CPU dip) |
| `v1.2.3` (alternating A/B, side A)                    | `en`   | Desktop | 3    | `1691` (`1653–1695.5`)     | `100` (`100, 100, 100`)           | `0 ms`     | `602 ms`   | `0.0001`   | Pass           |
| `v1.2.4` (alternating A/B, side B, post-`npm update`) | `en`   | Desktop | 3    | `1722` (`1649–1725`)       | `100` (`100, 100, 100`)           | `0 ms`     | `219 ms`   | `0.0032`   | Pass           |
| `v1.2.5` (5-run check)                                | `en`   | Desktop | 5    | `1722` (`1635.5–1746`)     | `100` (`100, 100, 100, 100, 100`) | `0 ms`     | `215 ms`   | `0.0036`   | Pass           |
| `v1.2.5` (5-run check)                                | `ar`   | Desktop | 5    | `1705` (`1674.5–1771.5`)   | `100` (`100, 100, 100, 100, 100`) | `7 ms`     | `228 ms`   | `0.0119`   | Pass           |
| `v1.2.5` (5-run check)                                | `ru`   | Desktop | 5    | `1720` (`1698–1780.5`)     | `100` (`100, 100, 100, 100, 95`)  | `15 ms`    | `224 ms`   | `0.0169`   | Pass           |

Accessibility, Best Practices, and SEO medians were `100` on every mobile and desktop set across `en`, `ar`, and `ru`. Because shared CI runners vary in CPU speed and `benchmarkIndex`, the CI `lighthouse` job is **non-blocking and CPU-dependent**, and mobile Performance scores should always be read alongside `environment.benchmarkIndex`.

## Post-Deploy Smoke Check (`npm run check:live`)

[`scripts/check-live.mjs`](../scripts/check-live.mjs) uses Node built-ins only to verify a live or locally previewed deployment:

```bash
npm run check:live                                        # defaults to https://adel-dev-2001.github.io/file-station/
npm run check:live -- http://127.0.0.1:4173/file-station/ # verify local `vite preview`
```

It verifies `robots.txt` (`200`), `sitemap.xml` (`200`), prints home response headers (`cache-control`, `content-type`), and for every sitemap route checks HTTP `200`, non-empty `<title>`, `<link rel="canonical">` matching the sitemap URL, no `noindex`, non-empty `<noscript>`, `og:image`/`twitter:image` (`200` + `image/*`), referenced JS/CSS (`200` + MIME types), the inlined `theme-init` script matching its `'sha256-...'` digest in CSP `script-src` (with no external `/theme-init.js` and no `'unsafe-inline'` in `script-src`), web app manifest and all listed icons (`200`), and HTTP `404` + `noindex` on an unknown path. The `.github/workflows/deploy.yml` `smoke` job runs it after GitHub Pages deployment with `continue-on-error: true`.

For Word Counter verification (`npm run verify:wordclasses`) and benchmarks (`npm run bench`), see [`docs/word-counter.md`](./word-counter.md).
