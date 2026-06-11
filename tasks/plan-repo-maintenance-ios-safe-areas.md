# Plan: Repo maintenance + iOS safe areas

**Branch:** `claude/repo-maintenance-ios-safe-areas-vlym3x`
**Date:** 2026-06-11

## Goal

Bring the repo to best working order: verify CLAUDE.md is canonical, add iOS
safe-area support to the web app, harden the API proxy, sync version strings,
refresh dependencies in-range, and verify everything (lint, typecheck, md lint,
smoke, build — both Vercel and GitHub Pages paths).

## Findings (pre-edit audit)

1. **CLAUDE.md** — already matches the canonical version (rewritten in PR #16,
   commit 9a8dbe2). No changes required.
2. **iOS safe areas — missing entirely.** `viewport` lacks
   `viewportFit: "cover"` and no `env(safe-area-inset-*)` usage exists anywhere.
   The app declares `apple-mobile-web-app-status-bar-style: black-translucent`,
   which extends content under the notch/Dynamic Island and home indicator when
   installed as a PWA — safe-area padding is required.
3. **API proxy (`app/api/anthropic/message/route.ts`)**:
   - Fallback model `claude-sonnet-4-20250514` is deprecated (retires
     2026-06-15) — must be replaced with a current model ID.
   - Client-supplied `model` is forwarded unvalidated → cost-abuse vector.
   - No prompt length cap; no rate limiting (CLAUDE.md security standard
     requires rate limiting on every endpoint).
4. **Version drift** — footer hardcodes `v0.4.0`; package.json is `0.5.0`.
5. **Dependencies** — in-range patch updates available (next 16.2.9,
   eslint-config-next 16.2.9, tailwindcss 4.3.0, @tailwindcss/postcss 4.3.0,
   @types/react 19.2.17, @types/node 20.19.43). `npm audit`: 2 moderate
   (postcss bundled inside next — no high/critical; CI gate is high+).

## Changes

### 1. iOS safe areas

- `app/layout.tsx`: add `viewportFit: "cover"` to the `viewport` export.
- `app/globals.css`: define `--safe-*` custom properties from
  `env(safe-area-inset-*)`; add `.pt-safe` / `.pb-safe` / `.px-safe` utility
  classes; extend `.app-footer` bottom padding by the bottom inset.
- `components/AgentVault.tsx`:
  - Landing header → top + horizontal insets.
  - Landing hero main → horizontal insets.
  - App shell toasts (`fixed top-4 right-4`) → offset by top/right insets.
  - Sidebar (`fixed inset-y-0 left-0`) → top/bottom/left insets.
  - App header bar (`h-16`) → `min-h-16` + top inset; main column gets
    horizontal insets.
  - Scrollable content column → bottom inset.

### 2. API hardening

- Allow-list `model` (claude-opus-4-8, claude-sonnet-4-6, claude-haiku-4-5);
  default to `claude-opus-4-8`.
- Cap `prompt` length (8,000 chars → 400 on exceed).
- Add lightweight in-memory fixed-window rate limit per IP (best-effort on
  serverless; documented limitation).

### 3. Version sync + docs

- package.json → 0.5.1; footer string → v0.5.1; CHANGELOG entry for 0.5.1.

### 4. Dependencies

- `npm update` (in-range only — no major bumps). Re-run audit.

## What could break

- Safe-area padding on desktop → `env()` resolves to 0px outside iOS; no-op.
- `min-h-16` header → flexbox `items-center` keeps vertical centering.
- API allow-list → client never sends `model` today; no behavioral change for
  the shipped UI.
- Dependency updates → patch-level; verified by full suite + both build paths.

## Verification

`npm run lint` → `npm run typecheck` → `npm run lint:md` → `npm run test:smoke`
→ `npm run build` → `GITHUB_PAGES=true npm run build` → `npm audit`.
