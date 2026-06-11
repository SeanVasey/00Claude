# Task Plan

## Current Session — 2026-06-11: Repo Maintenance + iOS Safe Areas (v0.5.1)

### Completed

- [x] Audit `CLAUDE.md` against the canonical version — already in sync (PR #16); no changes needed
- [x] Add iOS safe-area support: `viewport-fit=cover` + `env(safe-area-inset-*)` utilities applied across landing page and app shell
- [x] Harden `/api/anthropic/message`: model allow-list, 8K prompt cap, per-IP rate limiting
- [x] Replace deprecated default model `claude-sonnet-4-20250514` (retires 2026-06-15) with `claude-opus-4-8`
- [x] Sync footer version string with `package.json` (0.4.0 → 0.5.1)
- [x] Refresh dependencies in-range (Next.js 16.2.9, Tailwind CSS 4.3.0)
- [x] Verify: lint, typecheck, lint:md, smoke, build (Vercel + GitHub Pages export), `npm audit --audit-level=high`

### Deferred

- [ ] `npm audit` reports 2 moderate advisories from `postcss` bundled inside `next` (GHSA-qx2v-qp2m-jg93). No fix within the Next 16.x line yet; CI gates on high/critical so builds stay green. Re-check on the next Next.js release.
- [ ] In-memory rate limiting is per-serverless-instance (best-effort). Consider Vercel WAF rules or a shared store (e.g. Upstash) if the AI Forge endpoint sees real traffic.

## Previous Session — 2026-05-24: Canonical CLAUDE.md + Agent/Skills Platform

### Completed

- [x] Rewrite `CLAUDE.md` against the canonical version, preserving the 00CLAUDE project-context section
- [x] Create `AGENTS.md` persona registry (7 personas: lead-engineer, implementer, researcher, reviewer, security-specialist, ux-specialist, release-engineer)
- [x] Create `SKILLS.md` registry indexing all `.claude/skills/*/SKILL.md` entries
- [x] Scaffold `.claude/` with `settings.json`, 7 subagent definitions, and 3 Anthropic-format skills (`verify`, `code-review`, `security-review`)
- [x] Upgrade `next` and `eslint-config-next` to `^16.2.6` to clear 3 high-severity advisories
- [x] Add `npm run typecheck` script and wire into CI
- [x] Add `npm audit --audit-level=high` step to CI
- [x] Update `scripts/smoke-check.sh` to verify new required files and detect skill-registry drift
- [x] Refresh `README.md` with What's New section, grouped features, and updated architecture tree
- [x] Refresh `CHANGELOG.md` and `docs/MANIFEST.md`
- [x] Append lessons learned to `tasks/lessons.md`
- [x] Verify lint, lint:md, typecheck, smoke, build, and `npm audit --audit-level=high` all pass

## Previous Session — 2026-03-23: Update Documentation Standards

### Completed

- [x] Overhaul `CLAUDE.md` with expanded security, CI/CD, project structure, and workflow sections
- [x] Upgrade `README.md` with logo, shields.io badges, contributing section, and license/security links
- [x] Update `CHANGELOG.md` with unreleased entries
- [x] Verify all repo files in good order
- [x] Run lint and build checks

---

## Previous Session — 2026-03-13: Fix Landing Page Performance & UI

### Completed

- [x] Update `CLAUDE.md` with app-specific project context
- [x] Extract 160 lines of inline CSS to `app/globals.css`
- [x] Move Google Fonts from CSS `@import` to `<link>` tags in `layout.tsx`
- [x] Fix header z-index (z-30) above hero content (z-10)
- [x] Remove `mt-[-5vh]` negative margin causing header overlap
- [x] Add `pointer-events-none` to hero heading for click-through
- [x] Fix non-functional "Docs" button — add `onClick` handler
- [x] Add typewriter animation to hero heading with blinking cursor
- [x] Optimize `AmbientField`: throttle to 30fps, reduce particles, add `isActive` prop
- [x] Create GitHub Pages deploy workflow (`.github/workflows/pages.yml`)
- [x] Update `next.config.ts` with conditional static export support
- [x] Add `Permissions-Policy` header to `vercel.json`
- [x] Fix ESLint errors (setState-in-effect, no-page-custom-font)
- [x] Run and pass: `npm run lint`, `npm run lint:md`, `npm run test:smoke`, `npm run build`
- [x] Update `CHANGELOG.md` with v0.4.0 entries
- [x] Update `tasks/lessons.md` with new patterns

### Review

All checks pass. Build compiles successfully. Landing page header is now above
hero text with proper z-index layering. Typing animation reveals heading
character-by-character. Canvas animation throttled to 30fps. CSS extracted from
inline injection to proper stylesheet.

---

## Previous Session — 2026-03-11: Repository Standards Compliance

### Completed

- [x] Create `CLAUDE.md` with senior staff engineer operating instructions
- [x] Create `tasks/` directory with `todo.md` and `lessons.md`
- [x] Update smoke-check script to include `CLAUDE.md` and `tasks/` files
- [x] Update `docs/MANIFEST.md` with new file entries
- [x] Update `README.md` to reflect Next.js app architecture and CLAUDE.md
- [x] Enhance CI workflow with ESLint, TypeScript check, and Next.js build
- [x] Update `CHANGELOG.md` with v0.3.0 entries
- [x] Verify Vercel and GitHub Pages deployment readiness
- [x] Run all tests and validate CI pipeline locally
