# Security Policy

## Architecture & Threat Model

Tò He Studio is a **100% static client-side web application** (`output: "export"`). It contains:
- No backend database, server-side sessions, or user authentication.
- No server-side secrets or API keys bundled into client assets (enforced automatically on every build by `scripts/harden-out.mjs` and verified in CI).
- Strict input validation on all untrusted client inputs:
  - `localStorage` reads (`studioEconomy.ts`, `studioKeepsakes.ts`) are schema-validated, clamped, and fail safely when storage is unavailable or full.
  - Shareable 3D figurine URLs (`?keepsake=<token>`) enforce a strict 4 KiB token cap, strict base64url character set, whitelisted catalog enum IDs, bounded numeric ranges, and never execute or inject HTML/script content.

## Reporting a Vulnerability

If you discover a security issue in Tò He Studio, please open a private security advisory on GitHub (`Security -> Advisories -> Report a vulnerability`) or contact `@nguyenthanhthe` directly rather than posting exploit details in a public issue. We aim to acknowledge reports promptly and ship a verified fix directly to `main`.
