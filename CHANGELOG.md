# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.7] - 2026-12-20

### Added

- Added `scripts/sync-csp-headers.mjs` to synchronize the built inline `theme-init` CSP `sha256` hash into `public/_headers` and `vercel.json`.
- Added `<meta name="referrer" content="strict-origin-when-cross-origin" />` to `index.html`, `referrerPolicy="no-referrer"` on the external GitHub Issues link in `Support.tsx`, and `<meta name="twitter:image:alt">` across `index.html` and all prerendered pages.
- Added `normalizePathname()` in `src/routes.ts` so trailing-slash routes keep accurate `aria-current="page"` and active navigation styles.

### Changed

- Pinned all GitHub Actions in `.github/workflows/ci.yml`, `deploy.yml`, and `e2e-cross-browser.yml` to immutable commit SHAs, updated single-runtime workflow jobs and `.nvmrc` to Node `24`, moved `npm run build` ahead of `npm test` in CI/deploy, scoped `deploy.yml` `pages: write` / `id-token: write` permissions strictly to the `deploy` job with `timeout-minutes`, and made `npm audit --audit-level=high` blocking in CI.
- Loaded `VITE_BASE_PATH` via Vite `loadEnv()` in `vite.config.ts` and updated `src/themeInitCsp.test.ts`, `src/fonts.test.ts`, and `src/i18n.test.ts` to fail explicitly in CI if `dist/` is missing (using `ctx.skip()` locally).
- Updated `public/site.webmanifest` `background_color` and `theme_color` to `#0B0C0E` to match HTML dark `theme-color`.
- Refined `README.md` (including AI-assisted non-English/Russian translation note in `Development Disclosure`, centered HTML screenshot table with 5 fresh screenshots), `SECURITY.md`, `CONTRIBUTING.md`, `docs/testing.md`, and `docs/word-counter.md` (including `script-src` vs `style-src 'unsafe-inline'` clarity, `Parse + 1 pass`, `cyrillic-ext`, and exact `5,242,880` character limit).
- Updated `en`, `ar`, and `ru` locale copy: replaced Arabic `تشفير` with `ترميز` for Base64/URL encoding, added animated-GIF first-frame caveats to `ar`/`ru`, clarified standard Base64 encoding in `ru`, noted Latin/ASCII restriction (`a-z`, `0-9`) on extension validation, aligned `"all tools"` wording, added missing privacy/QR contrast phrases, and replaced `"без загрузки файлов"` with `"без отправки на сервер"`.
- Removed the redundant `<hr>` divider in `ImageConverter.tsx` and unused exports (`CardFooter`, `QR_CAPACITY_BYTES`, `THEME_INIT_SCRIPT`, `THEME_INIT_CSP_HASH`, and unreachable `.catch()` in `useDocumentLanguage.ts`).

### Fixed

- Fixed the double-`?lng=` query bug in `e2e/accessibility.spec.ts` card-clipping tests and asserted `html[lang]` and `html[dir]` so the Arabic RTL guard truly runs in Arabic.
- Fixed RTL `.` prefix order in `ExtensionTools.tsx`, wrapped `ErrorBoundary.tsx` fallback in `<main role="alert">`, included filenames in PDF reorder button `aria-label`s, restored focus to the language menu trigger after selection, unified menu dismissal/Escape handling in `useMenus.ts` and `App.tsx`, respected `prefers-reduced-motion` on `#faq` jumps with `tabIndex={-1}`, improved skip-link focus ring, fixed `dir="auto"` in `TextConverterTool.tsx`, and fixed nested live regions + `role="group"` in `JsonTool.tsx`.
- Aligned unmatched `404` `og:url`/`twitter:url` in `usePageMeta.ts` to the site root, rejected partially padded Base64 strings in `src/lib/base64.ts`, wrapped `copyPages()` and `save()` in `try/catch` in `src/services/pdfService.ts`, escaped `<` as `\u003c` in `scripts/prerender.mjs` JSON-LD, tested `c+U+2060` individually in `scripts/verify-word-classes.mjs`, and expanded `scripts/check-live.mjs` (HTTP CSP headers, single inline script, icon links, `robots.txt` sitemap URL match, and `404` canonical/CSP checks).

## [1.2.6] - 2026-12-16

### Added

- `Development Disclosure` section in `README.md` matching the repository's verification checks.
- Dedicated manual cross-browser Playwright workflow (`.github/workflows/e2e-cross-browser.yml`, `workflow_dispatch`), keeping the default `.github/workflows/ci.yml` free of skipped jobs.
- Optional `# VITE_BASE_PATH` entry documented in `.env.example`.
- Localized `common.units.{px,kb,mb}` labels across `en`, `ar`, and `ru` for consistent, spaced unit display in `QrGenerator`, `PdfTools`, `ImageConverter`, and `ExtensionTools`.

### Changed

- Shortened the home page browser tab title (`index.html`, `src/locales/{en,ar,ru}.json`) to `File Station | Private File Tools` (with matching Arabic and Russian titles) and updated `src/routes.test.ts` to match single-line `<meta>` tags.
- Updated `SECURITY.md` dependency audit status header to `v1.2.6` (`2026-12-16`).
- Aligned documented text-tool maximum length with the `5,242,880` (`5 × 1024²`) character limit in `README.md`, `docs/testing.md`, and `docs/word-counter.md`, updated the workflow tree in `README.md`, and standardized unit spacing in `README.md`, `scripts/measure-lang-timing.mjs`, and `scripts/verify-word-classes.mjs`.
- Replaced company/team-style wording (`we`/`our`/`us`) with single-maintainer phrasing across `en`, `ar`, and `ru` locales (keeping `terms.intro` within `70–160` characters without changing `LEGAL_LAST_UPDATED`).
- Refined mobile wrapping, truncation, and keyboard focus rings (`min-w-0`, `shrink-0`, `whitespace-nowrap`, `flex-wrap`, `focus-visible:ring-2`) across header, navigation, footer, `LocaleLoadBanner`, `ErrorBoundary`, and tool pages.
- Removed the unused `public/**/*.js` override block from `eslint.config.js`.

### Fixed

- Added Linux and macOS metric-compatible fallback fonts (`Liberation Sans`, `Helvetica Neue`, `Helvetica`, `Nimbus Sans`, `Roboto`, `Noto Sans`, `Ubuntu`, `DejaVu Sans`, `Noto Sans Arabic`) in `src/index.css` to keep Lighthouse CLS within budget (`<= 0.1`) on headless Linux runners.
- Fixed nested parentheses in Russian `localeError.message`, corrected Arabic `"نسخ الحافظة"` to `"نسخ إلى الحافظة"`, replaced `"Upload Files"` with `"Select Files"`, and removed `"instantly without waiting"` from copy.
- Set `dir={password ? 'ltr' : 'auto'}` in `src/pages/PassGen.tsx` so non-password RTL/LTR text follows the active reading direction.
- Synchronized the pre-paint `theme-init` inline script CSP `'sha256-...'` hash in `public/_headers` and `vercel.json` after locale chunk updates.

### Security

- Patched the critical `cross-spawn` dev-dependency advisory via `npm audit fix` (`package-lock.json`).

## [1.2.5] - 2026-11-28

### Added

- Accessible non-blocking locale-load fallback banner (`src/components/LocaleLoadBanner.tsx`, `role="status"`, `aria-live="polite"`, Retry and Dismiss buttons) with synchronized `localeError.*` strings across `en`, `ar`, and `ru` rendered via `t(key, { lng: bannerLng })` (using the currently loaded locale on failed switches, or English when no active bundle is loaded).
- Static CSP-safe bootstrap fallback (`src/lib/bootstrapFallback.ts`, `src/lib/bootstrapFallback.test.ts`) invoked from `src/main.tsx` so startup failures render a recovery message and reload link instead of an empty `#root`.
- Reproducible CDP language first-render timing benchmark (`scripts/measure-lang-timing.mjs`) running 7 interleaved trials per language (`en`, `ar`, `ru`) under `150 ms` RTT, `1.6 Mbps` download, and `4x` CPU throttling.
- Expanded unit and cross-browser E2E coverage (`101` Vitest tests across `23` suites; `32` Playwright specs per browser, `96` total across Chromium, Firefox, and WebKit): mocked failing dynamic locale import retry/fallback/preference-preservation tests (`src/i18n.test.ts`), blocked `ar`/`ru` chunk initial-load and language-switch recovery specs (`e2e/regressions.spec.ts`), locale-failure banner `axe-core` checks in light and dark modes (`e2e/accessibility.spec.ts`), and card focus-ring/slider clipping guards across all 9 tool pages in `en` and `ar` (`e2e/accessibility.spec.ts`).

### Changed

- Extended the build-time Vite `theme-init` plugin (`vite.theme-init.ts`, `src/themeInitCsp.test.ts`) to embed the hashed `ar-*.js` / `ru-*.js` chunk URLs, append `<link rel="modulepreload" crossorigin>` for the detected initial language (matching `detectInitialLanguage` priority), recompute the inline script `'sha256-...'` CSP hash, and rewrite `dist/_headers` automatically (`public/_headers` and `vercel.json` are synced separately rather than rewritten automatically on arbitrary `VITE_BASE_PATH` builds; no `'unsafe-inline'` in `script-src`, while `style-src` retains `'unsafe-inline'` for dynamic component styles).
- Added Arabic (`/?lng=ar`) and Russian (`/?lng=ru`) URLs to `lighthouserc.json`, added script-scoped metric fallback fonts (`Cairo Fallback`, `Cairo Arabic Fallback`, `Inter Fallback`) and language-scoped `:root[lang='ar']` / `:root[lang='ru']` font stacks (`src/fonts.css`, `src/index.css`), deferred off-screen home sections via `content-visibility: auto`, and removed forced synchronous `getBoundingClientRect()` reflows on mount in `src/hooks/useInViewReveal.ts`.
- Documented English-default Lighthouse conventions, `en`/`ar`/`ru` 5-run mobile & desktop Lighthouse medians with `benchmarkIndex`, locale-failure fallback behavior, and bundled font subset limits (Latin Extended, Greek, and Vietnamese glyphs fall back to the system font) in `README.md` and `docs/testing.md`.

### Fixed

- Fixed blank `#root` and uncaught `"Failed to fetch dynamically imported module"` errors when an Arabic or Russian locale chunk fails to load on startup or during language switching (`src/i18n.ts`, `src/hooks/useDocumentLanguage.ts`, `src/main.tsx`): `initI18n()` now retries once after `300 ms`, falls back to English without overwriting `localStorage.i18nextLng`, sets `html` `lang`/`dir` to the actually rendered language, and `changeAppLanguage()` preserves the active working language while surfacing the retryable banner.
- Fixed Arabic (`0.17–0.24` -> `0.012–0.015`) and Russian (`0.15` -> `0.0055–0.0087`) mobile Lighthouse web-font layout shifts by matching script-scoped fallback font `size-adjust` and ascent/descent overrides to `cairo-arabic` and `inter-cyrillic`.
- Expanded card header/footer clearance (`px-6 py-4` / `p-6`) and added explicit offset `focus-visible:ring-2` styles across `Button`, `JsonTool`, `WordCount`, `TextConverterTool`, and `PdfTools` so keyboard focus rings and min/max range slider thumbs are never clipped by `Card`'s `overflow-hidden` or `rounded-3xl` corners while keeping the JSON footer-bar corner clipping fix intact.

## [1.2.4] - 2026-11-27

### Added

- Lightweight visible-by-default `useInViewReveal` IntersectionObserver hook (`src/hooks/useInViewReveal.ts`, `src/hooks/useInViewReveal.test.ts`) that only adds a CSS motion-enhancement class (honoring `prefers-reduced-motion` and `@media print`) without ever hiding content at `opacity: 0`.
- Build-time Vite `transformIndexHtml` plugin (`vite.theme-init.ts`) that inlines the pre-paint theme initializer and injects its computed `'sha256-...'` digest into the CSP `script-src` directive across `index.html`, all 13 prerendered routes, and `404.html` in dev and build, verified by `src/themeInitCsp.test.ts`.
- Unit test coverage for lazy i18n initialization/switching (`src/i18n.test.ts`) and woff2-only font subset bundling (`src/fonts.test.ts`), expanding Vitest coverage to `97` tests across `22` suites.
- Cross-browser Playwright regression checks (`e2e/regressions.spec.ts`) verifying all home page sections and headings remain at computed `opacity: 1` without scrolling or `IntersectionObserver` under both `prefers-reduced-motion: no-preference` and `reduce` (`84` specs across Chromium, Firefox, and WebKit).

### Changed

- Removed the `motion` runtime dependency and `vendor-motion` manual chunk (`-40.6 kB` gzip) after migrating `HomePage` reveal animations to CSS transitions and removing `<MotionConfig>`.
- Split non-default i18n locales (`ar.json`, `ru.json`) into dynamic-import chunks awaited before initial render and on language switch (`src/i18n.ts`, `src/main.tsx`), removing `i18next-browser-languagedetector` and keeping only English in the initial landing bundle.
- Replaced full `@fontsource/cairo` and `@fontsource/inter` CSS imports with `src/fonts.css` declaring only `.woff2` files for the `14` rendered subsets/weights (`cairo-arabic` `400–800`, `cairo-latin` `400–800`, `inter-cyrillic` `400–700`), dropping `43` legacy `.woff` files and `29` unused `.woff2` subsets (`dist/` reduced from `2,799.2 kB` to `1,587.4 kB`, landing CSS from `77.7 kB` to `65.7 kB` raw, landing JS from `172.2 kB` to `128.7 kB` gzip).
- Updated `scripts/check-live.mjs` to verify the inlined `theme-init` script and its matching `'sha256-...'` CSP hash instead of external `/theme-init.js`, and synced `public/_headers` and `vercel.json` with the same hash.
- Updated dependencies within existing semver ranges via `npm update` (`react`/`react-dom` `19.2.6 -> 19.3.1`, `tailwindcss`/`@tailwindcss/vite` `4.3.0 -> 4.3.5`, `react-i18next` `17.0.8 -> 17.1.13`, `react-router-dom` `7.18.5 -> 7.18.7`, `tailwind-merge` `3.6.0 -> 3.7.1`, `typescript-eslint` `8.73.0 -> 8.74.0`, and `@types/*`; `0` vulnerabilities).
- Regenerated `docs/screenshots/*.png` from the final UI so README home screenshots show all sections, and documented measured `benchmarkIndex` vs Lighthouse Performance medians (`v1.2.3` mobile median `89` / TBT `313 ms` / LCP `2,781 ms` vs `v1.2.4` mobile median `97` / TBT `198 ms` / LCP `782 ms`; desktop `100` / LCP `219 ms`) in `README.md` and `docs/testing.md`.

### Fixed

- Fixed blank below-the-fold home page sections in full-page screenshots, print, and Save as PDF caused by `whileInView` starting sections at `opacity: 0`.
- Eliminated the render-blocking external `/theme-init.js` network request (`~312–351 ms` on throttled mobile) without weakening `script-src` CSP (`script-src 'self' 'sha256-...'`, no `'unsafe-inline'` in `script-src`; `style-src` retains `'unsafe-inline'` for dynamic component styles).
- Fixed square footer bar corners sticking out past the rounded `Card` corners on the JSON tool by adding `overflow-hidden` to `Card` (`src/components/ui/Card.tsx`), verified across all 9 tool pages in light/dark and EN/AR.

## [1.2.3] - 2026-11-26

### Added

- Exhaustive Unicode word-class differential harness (`scripts/verify-word-classes.mjs`, `npm run verify:wordclasses`) testing all 1,112,064 Unicode scalar values (BMP and astral, excluding surrogates) across 22 required word probes plus 14,641 4-token FSM class combinations against `Intl.Segmenter` and `countTextStats`, generating the committed 1,710-code-point whitelist (`src/lib/wordClassWhitelist.ts`).
- Vitest ICU whitelist re-verification suite (`src/lib/wordClassWhitelist.test.ts`) re-verifying all 1,710 whitelisted code points against the running ICU on every test run (verified across Node 20.20.2, 22.23.5, and 24.18.0) and asserting delegation for Hangul, Katakana `U+30FC`, ZWJ, NNBSP, Devanagari, CJK, Thai, emoji, and astral scalar values.
- Expanded `scripts/bench-text.mjs` to 16 Word Counter script rows with Node/ICU/Unicode/CPU reporting and optional `BENCH_BUDGET_SCALE` (default `1`), plus a second 5,000-string multi-script stress generator in `src/lib/wordCount.test.ts`.
- Arabic RTL (`?lng=ar`) and Russian Cyrillic (`?lng=ru`) route `axe-core` WCAG 2A/2AA sweeps across all 13 routes + `404` in `e2e/accessibility.spec.ts`, bringing `npm run e2e:all` to `26` tests per browser (`78` total across Chromium, Firefox, and WebKit).
- Dedicated documentation pages (`docs/word-counter.md` including Design decisions and machine-dependent benchmark notes, and `docs/testing.md` with the per-file test catalog) while streamlining `README.md` under 200 lines.
- Post-deploy HTTP smoke check (`scripts/check-live.mjs`, `npm run check:live`) using Node built-ins only, plus a non-blocking `smoke` job in `.github/workflows/deploy.yml` and GitHub Pages-compatible 404 preview middleware in `vite.config.ts`.

### Changed

- Replaced the blacklist-based Word Counter fast path with a whitelist-only scanner (`src/lib/wordCount.ts`) verified across Latin, Greek, Cyrillic, Hebrew (with niqqud points and quotes), Arabic/Persian/Urdu (with tashkeel and ZWNJ), and verified punctuation, delegating every non-whitelisted scalar value to `Intl.Segmenter`.
- Defined word counting on text with leading/trailing whitespace and `U+FEFF`/`U+200B`/`U+2060` removed (`trimWordEdges`), and defined `charsNoSpaces` explicitly as the count of grapheme clusters of the original text that are not entirely whitespace (without re-segmenting after deleting whitespace).
- Updated `e2e/accessibility.spec.ts` Tab-traversal loop to identify elements by unique DOM path (`TAG#id[index]`), stop only when focus cycles back to the first element or leaves the document, raise the cap to `150` stops, and fail if the cap is reached without completing a cycle.
- Documented local mobile Lighthouse host-CPU noise (verified via an alternating 5-run `v1.2.1` vs `v1.2.2` A/B test: median `90` vs `91`, `+1` delta at `benchmarkIndex` `1638.5` / `1548`) and browser ICU engine differences in `README.md` and `docs/testing.md`.

### Fixed

- Fixed word-count mismatches against `Intl.Segmenter` on Hangul syllables/jamo with separators (`.`, `:`, `_`, `'`, `’`, format controls), Katakana prolonged sound mark (`U+30FC`), `Hebrew_Letter + Single_Quote + Extend` sequences (`ל'\u00AD`), whitespace-only inputs (`"\u202F\u202F"`, `"\u00A0"`, `"\u3000"` = `0` words), and edge BOM/ZWSP/WJ suppression (`"갘갘\uFEFF"`, `"x_\uFEFF"`, `"\uFEFFhello"` = `1` word).
- Fixed JSON error column reporting in `src/lib/jsonError.ts` to count columns in Unicode code points rather than UTF-16 code units so astral characters (such as emoji in `["😀",]`) report the reader-visible column (`6`, not `7`), with regression tests for emoji, astral keys, CRLF, tabs, and unpaired surrogates (`src/lib/jsonError.test.ts`).

## [1.2.2] - 2026-11-25

### Added

- Reproducible text and JSON benchmark script (`scripts/bench-text.mjs`, `npm run bench`) measuring real `src/lib/wordCount.ts` and `src/lib/jsonFormat.ts` performance on ASCII and non-ASCII text in Node (`43.7 ms` English ASCII 1M, `42.0 ms` English smart quotes/em dashes 1M, `41.7 ms` Russian 1M, `29.2 ms` Arabic 1M, `185.4 ms` Arabic with tashkeel 1M, `141.6 ms` Arabic 5M, `771.2 ms` Arabic with tashkeel 5M, `164.2 ms` JSON 5 MB format).
- Strict iterative RFC 8259 JSON validator in `src/lib/jsonError.ts` reporting deterministic 1-based line, column, and localized reason codes (`en`, `ar`, `ru`) for all 11 syntax error categories in every browser, verified by a 20,000-case differential fuzz against `JSON.parse` (`src/lib/jsonError.test.ts`).
- Comprehensive Playwright workflow suite (`e2e/workflows.spec.ts`) covering skip-link focus and jump to `<main>`, route-change focus and `document.title`, `Escape` focus return on desktop/language/mobile menus, theme persistence with `.dark` at `DOMContentLoaded`, language persistence and `?lng=`, zero console errors and zero `securitypolicyviolation` events across all routes + `404`, real 2-PDF merge page count, transparent PNG -> JPG white corner pixel, WebP `RIFF....WEBP` magic bytes (or unsupported disabled fallback), and Password Generator options/copy.
- Non-blocking localized warning (`common.largeInputWarning` in `en`, `ar`, `ru`) when text-tool inputs exceed `1,000,000` characters while keeping the `5,000,000`-character limit.
- `npm run e2e:all` script (Chromium, Firefox, WebKit) and a manual non-blocking `workflow_dispatch` `e2e-cross-browser` job in `.github/workflows/ci.yml`.

### Changed

- Replaced ASCII-only Word Counter fast paths with a compact `297`-line single-pass scanner and BMP lookup table (`src/lib/wordCount.ts`) that skips grapheme `Intl.Segmenter` when no cluster joiners exist and delegates word `Intl.Segmenter` only for non-spaced scripts (`Han`, `Hiragana`, `Katakana`, `Thai`, `Lao`, `Khmer`, `Myanmar`) plus documented ICU edge cases (`Hebrew`, `U+202F`, `__`), validated against the v1.2.1 reference across 5,000 randomized multilingual strings (`src/lib/wordCount.test.ts`).
- Rewrote `e2e/accessibility.spec.ts` focus traversal to diff computed styles BEFORE and AFTER focus (ignoring static card shadows) in both light and dark modes, with a negative `page.setContent` fixture (`outline-none focus:ring-0` inside a shadowed card) proving the detector flags missing focus styles.
- Replaced CSS class-based selectors in `e2e/regressions.spec.ts` with roles, labels, and minimal `data-testid` attributes (`json-output`, `word-count-*`, `generated-password`).
- Separated native `<textarea>` value assignment from app-owned processing (`< 1,000 ms` asserted) in the 3 MB Base64 regression spec.
- Updated `lighthouserc.json` to collect `numberOfRuns: 3` with `median` aggregation for both mobile and desktop audits.
- Aligned `README.md` Accessibility, Testing, Benchmarks, and Known Limitations sections strictly with what automated specs, benchmarks, and lint rules verify.

### Fixed

- Added explicit `tabIndex={0}` and hash-target `.focus({ preventScroll: true })` to the skip-to-content link flow in `src/App.tsx` so WebKit/Safari focuses the skip link on the first `Tab` press and moves focus to `<main>` on activation.
- Removed `opacity-80` from the `HomePage` card `"Start Using"` label (`src/pages/HomePage.tsx`) to eliminate a WCAG AA dark-mode contrast violation (`4.23:1` -> `6.47:1`) caught by WebKit `axe-core`.

## [1.2.1] - 2026-11-24

### Added

- Reproducible Playwright + `@axe-core/playwright` E2E suite (`e2e/accessibility.spec.ts`, `e2e/regressions.spec.ts`, `npm run e2e`, `npm run e2e:install`) verifying 0 WCAG 2.0/2.1 Level A & AA violations across all 13 routes, `404`, and 6 interactive states in light and dark modes, full keyboard `Tab` focus traversal, QR capacity boundaries, lossless JSON formatting, 3 MB Base64 main-thread budget, sentence counting, and denied-clipboard handling.
- Chromium `e2e` job (uploading the Playwright HTML report on failure) and non-blocking `lighthouse` job in `.github/workflows/ci.yml`.
- Lighthouse CI configuration (`lighthouserc.json`, `@lhci/cli`, `npm run lighthouse`) asserting mobile and desktop `performance >= 0.9`, `accessibility = 1`, `best-practices = 1`, `seo = 1`, and `CLS < 0.1` against `vite preview`.
- Localized JSON error position helper (`src/lib/jsonError.ts`, `src/lib/jsonError.test.ts`) and Open Graph locale helper (`getOgLocale` in `src/hooks/usePageMeta.ts`, `src/hooks/usePageMeta.test.ts`), expanding Vitest unit tests from 67 to 78 across 17 suites.

### Changed

- Memoized `useWordCount` with `useDeferredValue(text)` and rewrote `countTextStats` as a single-pass scanner with ASCII fast paths and cached `Intl.Segmenter` instances, verified against the v1.2.0 reference implementation across 2,000 randomized multilingual strings (meeting `< 25 ms` for 100k chars and `< 250 ms` for 1M chars in Node).
- Rewrote `src/lib/jsonFormat.ts` as a single-pass lossless formatter and minifier without intermediate token objects (bringing 5 MB JSON formatting under `500 ms` in Node and retaining the 5,000,000-character limit).
- Updated QR capacity validation (`src/lib/qr.ts`), live counters, and localized messages (`en`, `ar`, `ru`) to be mode-aware for Version 40 level H (`3,057` numeric chars, `1,852` alphanumeric chars, `1,273` UTF-8 bytes), empirically verified against `qrcode.react` via `react-dom/server` `renderToString` at capacity and capacity+1 (`src/lib/qr.test.ts`).
- Hardened `.github/workflows/ci.yml` with `permissions: contents: read`, PR `concurrency` cancellation, and explicit `timeout-minutes` on every job.
- Replaced `new Date().getFullYear()` in `Footer` with a fixed `COPYRIGHT_YEAR` (`2026`) constant alongside `LEGAL_LAST_UPDATED` in `src/lib/legalMeta.ts`.
- Consolidated large-input textarea `wrap="off"` and `overflow-x-auto whitespace-pre` handling into `<TextArea disableWrapOnLargeInput />` across `TextConverterTool`, `JsonTool`, and `WordCount`.
- Rewrote `README.md` Testing, Accessibility, and Known Limitations sections so every claim maps directly to reproducible scripts in the repository.

### Fixed

- Enforced `TEXT_TOOL_LIMITS.maxInputChars` (5,000,000 characters) on the Word Counter using the localized `common.inputTooLarge` alert.
- Reset stale JSON `isValid` and output state immediately on input edits and replaced raw JS engine syntax messages with localized error messages (with line and column when reported by the engine).
- Aligned the Word Counter regex sentence fallback with `Intl.Segmenter` for the tested lowercase-continuation cases (`"Wait... what? Really!"`, `"The U.S. economy grew. Wow."`, `"3.14 is pi. ok"`), documenting remaining differences under Known Limitations.
- Removed the obsolete `<meta name="title">` tag from `index.html`, `scripts/prerender.mjs`, and `usePageMeta`, and synced `meta[property="og:locale"]` (`en_US`, `ar_AR`, `ru_RU`) with the active UI language.
- Assigned `role="group"` (keeping `role="alert"` on errors) to the `aria-labelledby` output container in `TextConverterTool`.

### Security

- Updated `i18next` to `26.3.4` within semver so both `npm audit` and `npm audit --omit=dev` remain at 0 vulnerabilities with exact-pinned Playwright, axe-core, and Lighthouse CI devDependencies.

## [1.2.0] - 2026-11-23

### Added

- Shared accessible UI primitives: `<TextArea>` (visible borders and focus-visible rings), cross-browser/RTL `<RangeSlider>`, `<TextConverterTool>`, `<LegalPage>`, and `<QrCanvasErrorBoundary>`.
- Modular layout components under `src/components/layout/` (`Header`, `DesktopNav`, `MobileNav`, `LanguageMenu`, `Footer`).
- Pure, unit-tested helpers: `src/lib/qr.ts` (UTF-8 byte capacity checks for level H), `src/lib/textLimits.ts` (5M-char limit and 100k-char preview truncation), `src/lib/jsonFormat.ts` (lossless tokenizer-based JSON formatter/minifier), `src/lib/clipboard.ts`, and `src/lib/id.ts` (non-secure context UUID fallback), expanding tests from 32 to 67 across 15 suites.
- Download button on Base64, URL, and JSON tool outputs for exporting full results when the on-screen preview is truncated.
- Plain JSON route manifest (`src/routes.meta.json`) shared by `src/routes.ts` and `scripts/prerender.mjs`, plus `<noscript>` fallback blocks outside `#root`.
- Opaque full-bleed `public/maskable-512.png` with safe-zone padding and updated `public/site.webmanifest` (`id`, `scope`, separated `any` / `maskable` icon purposes).
- Repository hygiene files: `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/` (bug and feature templates), `.github/PULL_REQUEST_TEMPLATE.md`, `CONTRIBUTING.md`, and compressed light/dark/RTL screenshots under `docs/screenshots/`.
- Automated locale tests enforcing zero unused keys and 70–160 character route meta descriptions across `en`, `ar`, and `ru`.

### Changed

- Enforced canonical Tailwind CSS class ordering in `.prettierrc` (`tailwindStylesheet`, `tailwindFunctions`) and import sorting via `eslint-plugin-simple-import-sort`.
- Expanded CI matrix to Node 20, 22, and 24 and added pre-build `typecheck`, `lint`, `format:check`, and `test` gates to `.github/workflows/deploy.yml`.
- Updated `vite.config.ts` `manualChunks` to match exact package directories (`/node_modules/<pkg>/`) and referenced `theme-init.js` via root path to eliminate Vite build warnings.
- Eagerly loaded `HomePage`, added `scrollbar-gutter: stable` and font metric fallbacks (`size-adjust`), and aligned `PageFallback` skeleton height, cutting Desktop Lighthouse CLS from `0.966` to `0.0001` (Desktop Performance `75` -> `100`, Mobile `94` -> `96`).
- Replaced `role="menu"`/`menuitem` with disclosure menus (`aria-expanded`/`aria-controls` with `Escape` focus return), replaced custom image format buttons with native `<fieldset>`/`<input type="radio">`, removed keystroke-driven `aria-live` regions, fixed `FileDropzone` invalid `<label>` nesting and drag ownership, and adopted semantic `@theme` surface/page tokens and React 19 `ref` props.
- Standardized internal `useTranslation()` usage across tool hooks, derived `HomePage` tool cards from `APP_ROUTES`, structured Privacy/Terms locale keys (`s1`–`s3`), added `common.settings`, aligned Russian brand naming (`Файловая станция`), and replaced the footer copyright wording with an MIT license notice.
- Rewrote all 13 route meta descriptions in `en`, `ar`, and `ru` to stay within 70–160 characters (with a dedicated `meta.home.description` key for `/`).
- Rendered `public/og-image.png` and PNG icons deterministically with Chromium and bundled `@fontsource/inter`, making `apple-touch-icon.png` and `maskable-512.png` opaque full-bleed.

### Fixed

- QR generator crash into global `ErrorBoundary` on inputs exceeding level H capacity (`1,273` UTF-8 bytes); now validates before rendering, shows live byte count and inline alert, and isolates canvas errors.
- Multi-second main-thread freeze on 3 MB Base64/text inputs (reduced from `52.6 s` to `555 ms` in Chromium by capping rendered previews and disabling textarea soft-wrap on oversized unbroken strings).
- All 8 WCAG AA color-contrast violations reported by `axe-core` (0 violations across all 13 routes and 6 interactive states in light and dark modes) and missing focus indicators on tool textareas (0 missing across 181 controls).
- PassGen checkbox accent color (`accent-primary-600`), dark `color-scheme`, dual `theme-color` meta tags, `dir="auto"` on multilingual text fields, and ExtensionTools input attributes (`maxLength`, `autoComplete`, `spellCheck`, `autoCapitalize`).
- Lossy JSON formatting (`12345678901234567890`, `1.10`, `1e3`, `-0`, and duplicate keys are now preserved losslessly).
- Word counter false sentence merging on lowercase units (`"The delay is 20 ms. Next."` now counts 2 sentences), `Intl.Segmenter` vs regex fallback parity on quotes/ellipses/`?!`, grapheme-aware emoji counts, and CJK word segmentation.
- Trailing-dot extension renaming (`"file."` + `txt` -> `"file.txt"`) and dotfile base-name fallback in `useImageConverter`.
- Clipboard fallback verification (`document.execCommand('copy')` boolean check, no false `"Copied!"` feedback, localized copy failure alert, timeout cleanup on unmount).
- Image Converter WebP feature detection and silent MIME fallback rejection (`UnsupportedOutputFormatError`), plus deferred anchor removal and URL revocation in `downloadBlob`.
- Removed remaining `console.error` calls outside `ErrorBoundary`, replaced `crypto.randomUUID` with a non-secure context fallback, wrapped `pdfBytes` in a fresh `Uint8Array` for TS >= 5.9 `BlobPart` compatibility, hardened `scripts/prerender.mjs` against `$` replacement tokens, and omitted `<link rel="canonical">` on `404.html`.

### Security

- Upgraded `vitest` to `^4.1.12` to resolve dev-only advisories in `tinypool` and `@vitest/mocker`, bringing both `npm audit` and `npm audit --omit=dev` to 0 vulnerabilities.
- Updated `SECURITY.md` with supported versions (`1.2.x`) and verified audit results.

## [1.1.0] - 2026-11-22

### Added

- ESLint flat config (`typescript-eslint`, `react-hooks`, `react-refresh`, `jsx-a11y` at error level), Prettier with Tailwind plugin, `.editorconfig`, `.nvmrc`, and `tsconfig.node.json`.
- Pure logic modules (`src/lib/base64.ts`, `src/lib/color.ts`, `src/lib/extension.ts`, `src/lib/fileLimits.ts`, `src/lib/legalMeta.ts`, `src/lib/wordCount.ts`) and 32 real Vitest unit tests covering code, PDF merging, password rejection sampling, routes, and locale parity.
- Typed `i18next` resources stored in `src/locales/{en,ar,ru}.json` with `?lng=` query string detection.
- Shared `FileDropzone` and `ToolHeader` components, `NotFound` page with `noindex`, and pre-paint external `public/theme-init.js`.
- Centralized route manifest (`src/routes.ts`), build-time prerender script (`scripts/prerender.mjs`) generating per-route HTML, `404.html`, `sitemap.xml`, and `robots.txt`, and PNG asset generation script (`scripts/generate-assets.mjs`).
- GitHub Actions Pages deployment workflow (`.github/workflows/deploy.yml`), CI matrix workflow with non-blocking audit job, `<meta http-equiv="Content-Security-Policy">`, self-hosted `@fontsource/cairo` and `@fontsource/inter` fonts, and `SECURITY.md`.

### Changed

- Replaced singleton service classes with plain exported functions and centralized file size/dimension limits.
- Fixed JPEG export transparency (fills white background), QR defaults (black on white with empty initial value and low-contrast/inversion warning), PDF reordering (`moveFile` with `ArrowUp`/`ArrowDown` and typed error messages), password generator layout and clipboard reuse, `ExtensionTools` direct `Blob` wrapping, and `ErrorBoundary` localization and `BASE_URL` reset.
- Replaced physical spacing/alignment classes with logical RTL-safe Tailwind utilities, updated `ThemeProvider` to default to `system` with `matchMedia` listeners, and wrapped the app in `<MotionConfig reducedMotion="user">`.
- Updated `Privacy` and `Terms` pages to document `localStorage` keys, remove third-party font wording, and derive the last-updated date from a single constant.

### Removed

- Committed `dist/` build artifacts, root `404.html`/`.nojekyll`, `gh-pages-loader.js` hack, legacy `test/*.test.mjs` re-implementations, `autoprefixer`, Google Fonts CDN links, and unused imports/variables.

## [1.0.0] - 2026-11-10

### Added

- Initial release with nine client-side utilities (PDF Merger, Image Converter, Extension Changer, QR Code Generator, Base64 Tool, URL Tool, JSON Formatter, Password Generator, Word Counter) in English, Arabic, and Russian.

[Unreleased]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.7...HEAD
[1.2.7]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.6...v1.2.7
[1.2.6]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.5...v1.2.6
[1.2.5]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.4...v1.2.5
[1.2.4]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.3...v1.2.4
[1.2.3]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/Adel-dev-2001/file-station/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/Adel-dev-2001/file-station/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/Adel-dev-2001/file-station/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Adel-dev-2001/file-station/releases/tag/v1.0.0
