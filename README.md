# File Station

Client-side file and developer utilities that run locally in the browser with no backend server and no file uploads.

Live site: [https://adel-dev-2001.github.io/file-station/](https://adel-dev-2001.github.io/file-station/)

[![React 19.3](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript 5.8](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6.4](https://img.shields.io/badge/Vite-6.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4.3](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)

## Screenshots

<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="docs/screenshots/home-en-light.jpg" alt="File Station home page in English light mode" width="400" /><br />
        <sub>English (Light)</sub>
      </td>
      <td align="center">
        <img src="docs/screenshots/home-en-dark.jpg" alt="File Station home page in English dark mode" width="400" /><br />
        <sub>English (Dark)</sub>
      </td>
    </tr>
    <tr>
      <td align="center">
        <img src="docs/screenshots/tools-qr-dark.png" alt="QR Code Generator in dark mode showing size 256 px" width="400" /><br />
        <sub>QR Code Generator (Dark)</sub>
      </td>
      <td align="center">
        <img src="docs/screenshots/tools-password-dark.png" alt="Strong Password Generator in dark mode with length 30" width="400" /><br />
        <sub>Password Generator (Dark)</sub>
      </td>
    </tr>
    <tr>
      <td align="center" colspan="2">
        <img src="docs/screenshots/tools-word-count-dark.png" alt="Word and Character Counter in dark mode counting 42 words and 217 characters" width="400" /><br />
        <sub>Word &amp; Character Counter (Dark)</sub>
      </td>
    </tr>
  </table>
</div>

## Tools

| Tool                       | Route              | Limits & Behavior                                                                                                                                                                                                                            |
| -------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PDF Merger                 | `/pdf-tools`       | 2–20 PDFs, 50 MB each, 100 MB combined; reorders files and rejects encrypted or corrupt PDFs with typed errors                                                                                                                               |
| Image Converter            | `/image-converter` | JPEG, PNG, WEBP, GIF, BMP up to 20 MB and 20 MP; exports PNG, JPG (white background fill for alpha), or WEBP (feature-detected); GIFs use the first frame                                                                                    |
| Extension Changer          | `/extension-tools` | Files up to 100 MB, 1–12 alphanumeric extension chars; strips trailing dots from base names and renames extension only without transcoding                                                                                                   |
| QR Code Generator          | `/qr-generator`    | Level H with mode-aware Version 40 limits (`3,057` numeric, `1,852` alphanumeric, `1,273` UTF-8 bytes), 128–512 px PNG export, contrast (< 3:1) and inverted-palette warnings                                                                |
| Base64 Encoder / Decoder   | `/base64-tool`     | UTF-8 (`TextEncoder`/`TextDecoder`, `fatal: true`), `base64url` & whitespace support; 5,242,880 char limit, warning > 1M, 100k preview cap + Download                                                                                        |
| URL Encoder / Decoder      | `/url-tool`        | `encodeURIComponent` / `decodeURIComponent` with `URIError` handling; 5,242,880 char limit, warning > 1M, 100k preview cap + Download                                                                                                        |
| JSON Formatter & Validator | `/json-tool`       | Lossless formatter/minifier (validates with `JSON.parse`, then re-emits in one pass) preserving big ints, `1.10`, `1e3`, `-0`, escapes, and duplicate keys; RFC 8259 errors with 1-based lines & Unicode code-point columns; 5,242,880 chars |
| Password Generator         | `/pass-gen`        | 6–64 chars via `crypto.getRandomValues` with rejection sampling and Fisher-Yates shuffle                                                                                                                                                     |
| Word & Character Counter   | `/word-count`      | 5,242,880 char limit (warning > 1M); verified-whitelist scanner + `Intl.Segmenter` delegation; original-grapheme `charsNoSpaces` ([details](docs/word-counter.md))                                                                           |

Additional pages: `/terms`, `/privacy`, `/support`, and `404`. Interface languages: English (`en`), Arabic (`ar`, RTL), and Russian (`ru`).

## Getting Started

Prerequisites: Node.js `>= 20.19` (`.nvmrc` pins `24`).

```bash
git clone https://github.com/Adel-dev-2001/file-station.git
cd file-station
npm ci
npm run dev
```

Optional environment variables (see [`.env.example`](./.env.example)):

- `VITE_SITE_URL`: Canonical base URL used for `<link rel="canonical">`, `sitemap.xml`, and `robots.txt` (defaults to `https://adel-dev-2001.github.io/file-station`).
- `VITE_BASE_PATH`: Public base path for Vite builds (defaults to `/file-station/` in production and `/` in development).

## Scripts

| Script                       | Command                                              | Purpose                                                                                                  |
| ---------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run dev`                | `vite`                                               | Start local development server                                                                           |
| `npm run build`              | `vite build && node scripts/prerender.mjs`           | Build production bundle and prerender per-route HTML, `404.html`, `sitemap.xml`, and `robots.txt`        |
| `npm run preview`            | `vite preview`                                       | Preview the built `dist/` output locally at `/file-station/`                                             |
| `npm run typecheck`          | `tsc --noEmit && tsc -p tsconfig.node.json --noEmit` | Strict TypeScript checks for app, config, and E2E files                                                  |
| `npm run lint`               | `eslint .`                                           | ESLint (`typescript-eslint`, `react-hooks`, `react-refresh`, `jsx-a11y`, `simple-import-sort`)           |
| `npm run format`             | `prettier --write .`                                 | Format repository files with Prettier and canonical Tailwind class sorting                               |
| `npm run format:check`       | `prettier --check .`                                 | Verify Prettier formatting                                                                               |
| `npm test`                   | `vitest run`                                         | Run **101 Vitest unit tests across 23 suites** (including ICU whitelist, CSP hash, i18n fallback, fonts) |
| `npm run verify:wordclasses` | `node scripts/verify-word-classes.mjs`               | Verify all 1,112,064 Unicode scalar values against `Intl.Segmenter` and `countTextStats`                 |
| `npm run bench`              | `node scripts/bench-text.mjs`                        | Benchmark Word Counter (16 script workloads) and 5 MB JSON formatting against real code                  |
| `npm run check:live`         | `node scripts/check-live.mjs [url]`                  | Post-deploy HTTP smoke check for sitemap routes, metadata, CSP hash, assets, icons, and 404 page         |
| `npm run e2e`                | `playwright test --project=chromium`                 | Run Chromium Playwright accessibility (`axe-core`), focus, clipping, workflow, and regression specs      |
| `npm run e2e:all`            | `playwright test`                                    | Run all **96 Playwright specs** (`32`/browser across Chromium, Firefox, WebKit)                          |
| `npm run e2e:install`        | `playwright install --with-deps chromium`            | Install Chromium binary and system dependencies for Playwright                                           |
| `npm run lighthouse`         | `lhci autorun` (mobile + desktop, `en`/`ar`/`ru`)    | Run Lighthouse CI mobile and desktop median assertions for `en`, `ar`, and `ru` against `vite preview`   |

## Project Layout

```text
.github/workflows/   # ci.yml (Node 20/22/24, Chromium E2E, LHCI, audit), e2e-cross-browser.yml (manual), deploy.yml
docs/                # screenshots/, testing.md, word-counter.md
e2e/                 # accessibility.spec.ts, regressions.spec.ts, workflows.spec.ts
public/              # _headers, icons, manifest, og-image.png
scripts/             # bench-text.mjs, check-live.mjs, generate-assets.mjs, measure-lang-timing.mjs, prerender.mjs, sync-csp-headers.mjs, verify-word-classes.mjs
src/                 # components/, hooks/, lib/, locales/ (en/ar/ru), pages/, services/, types/
```

## Testing & Verification

- **Unit tests**: `npm test` runs **101 tests across 23 suites** including a 20,000-case RFC 8259 JSON fuzz, two 5,000-string Word Counter differential suites, ICU whitelist re-verification, inline theme-init + locale-preload SHA-256 CSP verification, lazy locale failure/retry recovery, bootstrap fallback rendering, and woff2-only font subset checks. See [`docs/testing.md`](./docs/testing.md) for the per-file breakdown.
- **Word Counter verification & benchmarks**: `npm run verify:wordclasses` verifies all `1,112,064` Unicode scalar values (`0` mismatches) and `npm run bench` benchmarks 16 script workloads plus 5 MB JSON formatting. See [`docs/word-counter.md`](./docs/word-counter.md).
- **Cross-browser E2E & Lighthouse**: `npm run e2e:all` runs `96` Playwright specs (`32` Chromium, `32` Firefox, `32` WebKit); `npm run lighthouse` checks 3-run mobile and desktop medians for English (`/`), Arabic (`/?lng=ar`), and Russian (`/?lng=ru`) (non-blocking and CPU-dependent in CI). Lighthouse medians reported for earlier versions are English unless stated otherwise; see [`docs/testing.md`](./docs/testing.md) for `en`, `ar`, and `ru` tables.

## Deployment

- **GitHub Pages (default)**: Pushing to `main` triggers [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml), running `typecheck`, `lint`, `format:check`, `build`, and `test` before publishing `dist/`. Set **Settings -> Pages -> Source** to **GitHub Actions** and submit `https://adel-dev-2001.github.io/file-station/sitemap.xml` in Google Search Console (subpath sites are not covered by domain-root `robots.txt`).
- **Vercel / Netlify / Cloudflare Pages**: Set `VITE_BASE_PATH=/` and `VITE_SITE_URL=https://your-domain.example` (in the shell or `.env`), run `npm run build`, and publish `dist/`. Vite automatically rewrites `dist/_headers` with the built inline `theme-init` CSP hash for Netlify/Cloudflare Pages. Because Vercel reads [`vercel.json`](./vercel.json) before running the build and the committed `vercel.json` / [`public/_headers`](./public/_headers) target `/file-station/`, run `node scripts/sync-csp-headers.mjs` after building whenever `VITE_BASE_PATH` or `src/locales/{ar,ru}.json` changes so the updated `script-src` hash is committed before deploying to Vercel. `public/_headers` supplies HTTP security headers only (add a platform `_redirects` file for SPA fallback rewrites beyond prerendered routes); `vercel.json` supplies HTTP security headers, immutable `/assets/*` caching, and SPA rewrites.

## Security & Privacy

- All file and text processing runs locally in the browser with no backend server and no third-party font or script requests (`@fontsource/inter` and `@fontsource/cairo` are self-hosted).
- Only two `localStorage` keys are used: `file-station-theme` and `i18nextLng`.
- `index.html`, all prerendered pages, and `404.html` enforce `<meta http-equiv="Content-Security-Policy">` (`script-src 'self' 'sha256-...'` matching the inlined pre-paint theme-init script, with no `'unsafe-inline'` in `script-src`; `style-src` retains `'unsafe-inline'` for dynamic component styles). See [`SECURITY.md`](./SECURITY.md).

## Accessibility

Guarantees actively enforced by automated specs (`npm run e2e:all`), Lighthouse CI (`npm run lighthouse`), and ESLint (`npm run lint`):

- **0 `axe-core` WCAG 2.0/2.1 A & AA violations** across all 13 routes + `404` in English (light & dark), Arabic RTL (`?lng=ar`), and Russian Cyrillic (`?lng=ru`), plus interactive states including the locale-load fallback banner (`e2e/accessibility.spec.ts`).
- **Before/after computed-style focus indicators and card clipping guards**: keyboard `Tab` focus verification across all routes in light and dark modes (unique DOM-path keys, 150-stop cycle check, plus a negative `outline-none focus:ring-0` self-test), plus first/last interactive control and min/max slider clipping checks across all 9 tool cards in `en` and `ar`.
- **Skip-to-content link**, **route-change focus + `document.title` updates**, and **disclosure `Escape` focus return** verified across Chromium, Firefox, and WebKit (`e2e/workflows.spec.ts`).
- **Lighthouse Accessibility median score of `100`** (mobile & desktop across `en`, `ar`, and `ru`) and **`eslint-plugin-jsx-a11y`** at error level.

## Known Limitations

- **Client-side limits**: Enforced memory bounds are 20 PDFs / 50 MB each / 100 MB combined, 20 MB / 20 MP for images, 100 MB for extension renames, and 5,242,880 characters (5 × 1024²) for text tools (100,000-character preview cap with full Copy/Download).
- **Locale-chunk failure fallback**: Arabic (`ar`) and Russian (`ru`) translations load lazily (preloaded early via `<link rel="modulepreload">` when detected). If a locale chunk fails to download, `initI18n()` retries once after `300 ms` and then falls back to English without overwriting the stored `i18nextLng` preference, rendering an accessible `role="status"` English banner with **Retry** and **Dismiss** controls; failed language switches keep the active working language and show the same banner. If startup fails before React mounts, `src/main.tsx` renders a static reload-link fallback instead of a blank page.
- **Bundled font subsets**: Only `.woff2` subsets for `cairo-arabic` (400–800), `cairo-latin` (400–800), and `inter-cyrillic` (400–700) are shipped (`src/fonts.css`), and `:root[lang='ar']` / `:root[lang='ru']` scope their font stacks to the active script. **Latin Extended, Greek, and Vietnamese glyphs fall back to the system font.**
- **Large `<textarea>` layout pauses**: Text tools show a non-blocking warning above 1,000,000 characters, though native `<textarea>` layout for multi-MB single-line strings can still pause briefly (notably ~3.4 s in WebKit for 3 MB Base64 even though app-owned encoding completes in `< 100 ms`).
- **Format scope**: Image Converter flattens animated GIFs to the first frame, Extension Changer renames only the filename extension without transcoding, and encrypted PDFs cannot be merged.
- **QR capacity**: Fixed to level H single-segment mode (`3,057` numeric, `1,852` alphanumeric, or `1,273` UTF-8 bytes) without mixed-mode optimization.
- **Word Counter & browser ICU**: Fast-path counting runs on a verified 1,710-code-point whitelist and delegates all other scalar values to `Intl.Segmenter`, so counts for rare scripts may vary slightly by browser ICU; see [`docs/word-counter.md`](./docs/word-counter.md) for exact rules and benchmarks.
- **Static host headers & WebP**: GitHub Pages does not apply `public/_headers` or `vercel.json` (`frame-ancestors`/`X-Frame-Options`), and WebP export is disabled upfront where `canvas.toDataURL('image/webp')` is unsupported (such as Windows WebKit).
- **Lighthouse CPU dependence & locale scope**: All Lighthouse medians reported in this repo are **English (`/`) unless explicitly stated**. Simulated 4x mobile CPU throttling scales directly with host CPU speed (`environment.benchmarkIndex`). On `Intel(R) Core(TM) i5-6500 CPU @ 3.20GHz` (Windows x64), `v1.2.5` 5-run desktop medians reached `100` across all three languages (`en` LCP `215 ms` / `bmi 1722`, `ar` LCP `228 ms` / `bmi 1705`, `ru` LCP `224 ms` / `bmi 1720`), while 5-run mobile medians measured `en` `97–100` (LCP `769–777 ms`), `ar` `91–98` (LCP `776–783 ms`, CLS `0.012–0.0152`), and `ru` `87–98` (LCP `775–781 ms`, CLS `0.0055–0.0087`) depending on `benchmarkIndex` (`1695–1860.5`). The CI `lighthouse` job is non-blocking and CPU-dependent (see [`docs/testing.md`](./docs/testing.md)).

## Development Disclosure

File Station was designed, tested, and reviewed by Adel Mohamed, using AI coding assistants extensively for implementation, refactoring, tests, documentation, and drafting non-English interface translations (including Russian, which has not been reviewed by a native Russian speaker). Every release is verified through TypeScript strict checking, ESLint, Prettier, Vitest unit tests, Playwright end-to-end and axe-core accessibility tests, word-class verification, live smoke checks, GitHub Actions CI, and manual testing.

## Contributing & License

See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for setup and guidelines. Built by **Adel Mohamed** ([@Adel-dev-2001](https://github.com/Adel-dev-2001)) under the [MIT License](./LICENSE).
