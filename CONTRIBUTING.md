# Contributing to File Station

Thank you for your interest in contributing. File Station is a client-side web application; all tools must run locally in the browser without uploading user files or loading third-party assets at runtime.

## Local Setup

Prerequisites: Node.js `>= 20.19` (`.nvmrc` pins `24`).

```bash
git clone https://github.com/Adel-dev-2001/file-station.git
cd file-station
npm ci
npm run dev
```

## Verification Scripts

Run all checks before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

To auto-format files with Prettier:

```bash
npm run format
```

## Commit Style

Use [Conventional Commits](https://www.conventionalcommits.org/) with imperative subjects and clear scopes, for example:

- `fix(qr): handle over-capacity input without crashing`
- `feat(a11y): add shared TextArea with visible focus rings`
- `refactor(layout): split App Layout into modular components`
- `docs(readme): document GitHub Pages sitemap setup`

Keep commits focused (one logical change per commit).

## Code Conventions

- TypeScript strict mode (`no any`, no `@ts-ignore`/`@ts-expect-error`, no `eslint-disable`).
- No `console.*` calls in production code paths (only `ErrorBoundary` logs uncaught errors).
- Use logical CSS utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) so Arabic RTL layouts work without overrides.
- Every bug fix or new pure utility module needs colocated Vitest tests (`src/**/*.test.ts`).

## Adding a New Tool

1. Put pure logic in `src/lib/` with a colocated `.test.ts` file, and React state/handlers in `src/hooks/`.
2. Create the lazy-loaded page component in `src/pages/`.
3. Register the route metadata (`path`, `titleKey`, `descKey`, `navNameKey`, `category`) in `src/routes.meta.json`. The build script (`scripts/prerender.mjs`), sitemap, navigation menus, and home page all read from this manifest.
4. Bind the lazy page component, icon, and home card styles in `ROUTE_BINDINGS` inside `src/routes.ts`.
5. Add all user-visible strings to `src/locales/en.json`, `src/locales/ar.json`, and `src/locales/ru.json`. Keep route meta descriptions between 70 and 160 characters in all three locales. `src/locales/locales.test.ts` enforces key parity, unused-key detection, and description length bounds.
