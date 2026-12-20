# Security Policy

## Supported Versions

Security updates are applied to the latest release on the `main` branch.

| Version | Supported |
| ------- | --------- |
| 1.2.x   | Yes       |
| < 1.2.0 | No        |

## Reporting a Vulnerability

If you discover a security vulnerability in File Station, please report it responsibly rather than opening a public issue:

1. Use [GitHub Security Advisories](https://github.com/Adel-dev-2001/file-station/security/advisories/new) to submit a private report.
2. Include steps to reproduce, the affected route or file, and the potential impact.
3. If private reporting is unavailable, open an issue on [GitHub Issues](https://github.com/Adel-dev-2001/file-station/issues) without including exploit payloads and ask for a private channel.

Reports are reviewed on a best-effort basis by the maintainer.

## Dependency Audit Status

Verified on v1.2.7 (`2026-12-20`):

- `npm audit --omit=dev` (production dependencies): `found 0 vulnerabilities`.
- `npm audit --audit-level=high` (all dependencies): `0` high or critical vulnerabilities (`4` moderate dev-only advisories remain in `glob <= 14.0.5` under `@lhci/cli`).
- `eslint` remains on `9.x` (`devDependency` only) until `eslint-plugin-jsx-a11y` supports `eslint@10`.
- CI runs `npm audit --audit-level=high` on every pull request and push to `main`, and Dependabot checks npm and GitHub Actions dependencies weekly.

## Security Model Notes

- File Station runs entirely in the browser and does not send user files to an application backend.
- All fonts (`@fontsource/inter`, `@fontsource/cairo`) and scripts are self-hosted; no third-party network requests are made at runtime.
- GitHub Pages does not apply custom HTTP response headers from `public/_headers` or `vercel.json`. A `<meta http-equiv="Content-Security-Policy">` tag (`script-src 'self' 'sha256-...'` matching the inlined pre-paint theme-init script, with no `'unsafe-inline'` in `script-src`; `style-src` retains `'unsafe-inline'` for dynamic component styles) enforces CSP on static hosts, while `public/_headers` and `vercel.json` provide full HTTP security headers (including `frame-ancestors 'none'` and `X-Frame-Options: DENY`) on hosts that support them.
