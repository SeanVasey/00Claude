# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Security

- **Dependency audit fixes** — clears the CI `npm audit --audit-level=high`
  step, which had failed on `main` since before the December 2026 Next.js
  upgrades. `sharp` (dev, icon generator only) moves from `^0.34.5` to
  `^0.35.6`, the version Next.js 16.5 already uses, for the libvips,
  libheif and librsvg advisories. New `overrides` lift `js-yaml` to
  `^4.3.2` and `markdown-it` to `^14.3.3` inside `markdownlint-cli2`, which
  pins vulnerable exact versions; upgrading `markdownlint-cli2` itself
  would require Node 22, which CI does not run yet. In-range lockfile
  updates cover `cross-spawn`, `brace-expansion`, `browserslist`,
  `linkify-it`, `minimatch`, `semver`, `source-map-js`, `zod` and
  `typescript-eslint`. One low-severity KaTeX advisory remains via
  `markdownlint` (dev only, below the CI threshold; no fixed version in
  range). No application code changes.
- **Next.js 16.5.1 to 16.5.2** — bumped `next` and `eslint-config-next` to
  `^16.5.2`, the December 15, 2026 Next.js security release for the 16.5
  line (eight advisories, six high, two medium). No application code changes.
- **Next.js 16.2.9 to 16.5.1** — bumped `next` and `eslint-config-next` to
  `^16.5.1`. 16.2.9 falls inside the affected range of 25 advisories
  published for `next`, and the 16.2 line stopped receiving patches at
  16.2.12. 16.5 is the line that receives the security release scheduled
  for December 15, 2026. No application code changes.

### Changed

- **Refreshed iOS app icon** — regenerated the Apple-touch suite from the
  updated `00claude-icon-ios.svg` master, which now paints a full-bleed
  opaque orange border plate edge-to-edge (iOS applies its own squircle
  mask, so light/dark mode never shows through) and replaces the outer glow
  with an inner glow. The transparent `00claude-icon.svg` favicon / PWA /
  in-app logo variant is unchanged (mark only, transparent background), and
  `public/icons/00claude-icon-ios.svg` was re-synced to the new master.
- **New brand app icon** — adopted `00claude-icon-ios.svg` (the styled
  "secret agent" mark on a dark rounded-rect body) as the master icon and
  source of truth. Apple-touch icons are rasterized from it verbatim so the
  iOS Home Screen shows the designed app icon. A transparent-background
  derivative (`00claude-icon.svg`) now drives the browser favicon, the PWA
  `any` icons, and the in-app `BrandLogo`, and a full-bleed derivative
  (`00claude-icon-maskable.svg`) drives dedicated PWA `maskable` icons
  (`icon-192-maskable.png`, `icon-512-maskable.png`) so launcher masks always
  clip into opaque artwork. The whole favicon / PWA / Apple-touch suite plus a
  multi-size `favicon.ico` was regenerated from the master.

### Changed — tooling

- Replaced the PIL-based `scripts/generate-icons.py` with
  `scripts/generate-icons.mjs` (`npm run icons`), which derives the
  transparent and maskable variants from the master SVG and rasterizes the
  full suite with sharp — preserving alpha end-to-end (no solid-color
  compositing). The smoke check now verifies the icon suite is present.

### Fixed

- **Mobile safe-area regressions** — the unlayered `.pt-safe`/`.px-safe`
  helpers were overriding (not extending) Tailwind padding on the landing
  header, hero, and footer, collapsing those edges to the bare inset (0px
  on non-notched devices). Insets are now composed with the design padding
  via `calc()` (e.g. `pt-[calc(1.5rem+var(--safe-top))]`), and the helper
  docs in `globals.css` warn against same-side combinations.
- `theme-color` (viewport meta + `manifest.json`) corrected from the
  off-palette `#2A2A2F` to `#1d1a2f`, the top stop of the app-shell radial
  gradient, so the status-bar region matches the page background in
  installed-PWA mode and Safari tab tinting.

## [0.5.1] - 2026-06-11

### Added

- **iOS safe-area support** — `viewport-fit=cover` plus
  `env(safe-area-inset-*)` padding utilities (`.pt-safe`, `.pb-safe`,
  `.pl-safe`, `.pr-safe`, `.px-safe`) applied to the landing header/hero,
  app sidebar, header bar, toast stack, scroll content, and footer so the
  UI clears the notch/Dynamic Island and home indicator when installed as
  a PWA with the `black-translucent` status bar.
- API proxy hardening: per-IP best-effort rate limiting (10 req/min),
  8,000-character prompt cap, and a model allow-list so caller-supplied
  model IDs are never forwarded upstream unvalidated.

### Changed

- Default Claude model for the AI Forge proxy updated from the deprecated
  `claude-sonnet-4-20250514` (retires 2026-06-15) to `claude-opus-4-8`.
- Footer version string synced with `package.json` (was stale at v0.4.0).
- Dependencies refreshed in-range (Next.js 16.2.9, Tailwind CSS 4.3.0,
  eslint-config-next 16.2.9, type packages).

## [0.5.0] - 2026-05-24

### Added

- **`AGENTS.md`** — agent persona registry (lead-engineer, implementer,
  researcher, reviewer, security-specialist, ux-specialist,
  release-engineer) with model selection, scope, authority, and required
  skills per persona.
- **`SKILLS.md`** — skill registry that indexes every `.claude/skills/*/SKILL.md`
  and documents the add/remove/rename workflow.
- **`.claude/` scaffold**:
  - `settings.json` with safe-default permissions allow/deny lists and
    `NEXT_TELEMETRY_DISABLED=1`.
  - Seven subagent definitions under `.claude/agents/` matching the
    personas in `AGENTS.md`.
  - Three Anthropic-format skills under `.claude/skills/`:
    `verify`, `code-review`, `security-review` — each with valid
    frontmatter, an optimal use case, and an anti-pattern.
- `npm run typecheck` script (`tsc --noEmit`).
- CI steps for `typecheck` and `npm audit --audit-level=high`.
- Smoke-check coverage for `AGENTS.md`, `SKILLS.md`, `.claude/settings.json`,
  every subagent and skill file, and the GitHub Pages workflow. Smoke
  check now also fails if a directory under `.claude/skills/` is missing
  from the `SKILLS.md` registry.

### Changed

- **`CLAUDE.md`** rewritten against the latest canonical version: added
  Thinking & Planning Discipline, Model Selection, PWA & Icon Assets,
  Agent & Skills Platform Integration, Skill Authoring Standards, an
  expanded README spec, and a Pre-Commit Self-Check. Preserved the
  00CLAUDE project-context section at the top.
- Upgraded `next` and `eslint-config-next` from `16.1.6` to `^16.2.6`,
  clearing 3 high-severity advisories (the remaining 2 moderate
  advisories are transitive postcss issues inside Next.js with no
  forward-compatible patch).
- `README.md` — added a "What's New" section, grouped features by capability
  area, refreshed the architecture tree to include `.claude/`, updated
  framework version badges, and documented `typecheck` + `npm audit` in the
  Run Checks block.

## [0.4.0] - 2026-03-13

### Fixed

- Landing page header obscured by hero text — raised header z-index (z-30)
  above hero content (z-10) and removed negative margin overlap.
- "Docs" button had no click handler — now navigates to the library view.
- Application sluggishness caused by inline CSS injection via
  `dangerouslySetInnerHTML` on every render — extracted 160 lines to
  `app/globals.css`.
- Render-blocking Google Fonts loaded via CSS `@import` — moved to `<link>`
  tags with `display=swap` in `app/layout.tsx`.
- Canvas ambient animation running at uncapped 60fps with O(n^2) particle
  checks — throttled to 30fps, reduced particle count, avoided `Math.hypot`.

### Added

- Typewriter animation on hero heading — characters reveal sequentially with
  blinking cursor, subtitle and entry bar fade in after completion.
- GitHub Pages deployment workflow (`.github/workflows/pages.yml`) with
  conditional static export support in `next.config.ts`.
- `Permissions-Policy` security header in `vercel.json`.
- App-specific context section in `CLAUDE.md` (tech stack, scripts,
  architecture notes, performance guidelines).
- CSS utility classes: `.typing-cursor`, `.fade-in-up`, `.fade-in-up-delayed`.

### Changed

- `AmbientField` component now accepts `isActive` prop to pause animation
  when not visible, reducing background CPU usage.
- ESLint config updated to disable `no-page-custom-font` rule (Pages Router
  only, not applicable to App Router layouts).
- `next.config.ts` conditionally enables static export when `GITHUB_PAGES=true`.

## [0.3.0] - 2026-03-11

### Added

- `CLAUDE.md` with senior staff engineer operating instructions covering
  workflow orchestration, standards, verification protocol, and CI requirements.
- `tasks/` directory with `todo.md` (active task tracking) and `lessons.md`
  (accumulated correction patterns).
- ESLint and Next.js build steps in CI workflow.

### Changed

- Updated `README.md` to reflect Next.js app architecture, full tech stack
  table, development/build commands, and folder structure.
- Enhanced smoke-check script to verify `CLAUDE.md`, `tasks/todo.md`,
  `tasks/lessons.md`, and `package.json`.
- Updated `docs/MANIFEST.md` with application files, task tracking, and
  platform configuration entries.
- CI workflow now runs ESLint, smoke checks, and `next build` for full
  verification.

## [0.2.0] - 2026-03-05

### Added

- Next.js 15 scaffold with AgentVault frontend component.
- Anthropic API proxy route for Claude-based generation.
- TailwindCSS v4 styling with glass morphism design.

## [0.1.0] - 2026-03-05

### Added

- Established a professional repository baseline with governance,
  security, and contributor guidance documents.
- Added `LICENSE` file: Apache 2.0 license terms governing the project.
- Added CI automation to validate docs and baseline repository requirements.
- Added lightweight validation scripts and npm tooling for repeatable checks.
- Added initial docs manifest and Vercel-ready configuration.
