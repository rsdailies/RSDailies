# Dailyscape

![Dailyscape logo](public/img/dailyscapebig.png)

A lightweight RuneScape routine tracker for dailies, weeklies, monthlies, gathering activities, farming patches, and timed tasks.

Dailyscape keeps recurring RuneScape activities organized with a compact tracker UI, profile-scoped local storage, pinned priorities, and dedicated RS3 and OSRS routes.

[Live Site](https://dailyscape.app) |
[Features](#features) |
[Local Development](#local-development) |
[Verification](#verification) |
[Documentation](#documentation)

---

## Features

- RS3 tracker pages for tasks, gathering, and timers
- OSRS tracker shell with stable routing
- Overview pinning across tracker sections
- Profile-scoped local storage
- Import/export token flow for backups and device transfer
- Optional local-only filesystem server backup
- Tracker resets, cooldown cleanup, and timer cleanup
- Reset-aware command center with route prioritization and generated loadout requirements
- Content-integrity baseline and pre-release diff audit
- Opt-in, provenance-first community content packs with namespaced local state
- Astro + Svelte architecture with shared UI primitives

## Pages

- `/` - landing page
- `/rs3/tasks` - primary RS3 checklist
- `/rs3/gathering` - gathering-focused tracker
- `/rs3/timers` - farming and timer workflows
- `/osrs/tasks` - OSRS tracker shell
- `/osrs/ironman` - optional Ironman bird-house, herb, seaweed, and rune-stock routes

## Local Development

### Requirements

- Node.js 22.12.0 or newer
- npm

### Install

```bash
npm install
```

### Start the dev server

```bash
npm run dev
```

### Build the production output

```bash
npm run build
```

### Preview the production output

```bash
npm run preview
```

## Verification

### Full verification gate

```bash
npm run verify:full
```

This runs:

1. `npm run lint`
2. `npm run check:runtime`
3. `npm run check`
4. `npm test`
5. `npm run audit:content`
6. `npm run audit:content-ids`
7. `npm run audit:content-freshness`
8. `npm run audit:content-diff`
9. `npm run audit:rs3-content`
10. `npm run audit:domain-invariants`
11. `npm run audit:no-bootstrap`
12. `npm run audit:no-bootstrap-vocabulary`
13. `npm run audit:no-legacy-surface`
14. `npm run audit:no-hash-links`
15. `npm run audit:no-mojibake`
16. `npm run audit:line-endings`
17. `npm run audit:dependencies`
18. `npm run audit:hygiene`
19. `npm run audit:routes`
20. `npm run audit:legacy-redirects`
21. `npm run audit:timers`
22. `npm run build`
23. `npm run audit:control-coverage`
24. `npm run audit:headings`
25. `npm run audit:asset-budget`
26. `npm run test:e2e`

The network-backed RS3 source monitor is intentionally separate from the deterministic gate:

```bash
npm run monitor:rs3-content
```

The profile API health monitor is also target-driven and intentionally skips without a deployed URL:

```bash
PROFILE_API_HEALTH_URL=https://example.com/api/health npm run monitor:profile-api
```

### Browser prerequisites

Playwright browser binaries are not bundled in the repository. Install them locally before browser checks:

```bash
npx playwright install
```

## Server Sync

Dailyscape is local-first by default. Server profile backup is disabled unless explicitly configured for local development or preview.

To enable the local filesystem backup adapter:

```bash
set SERVER_SYNC_DRIVER=filesystem
set PUBLIC_SERVER_SYNC_DRIVER=filesystem
set PUBLIC_ENABLE_SERVER_SYNC=true
```

This writes profile snapshots under `user_data/`. Do not rely on this mode for serverless deployments.

## Project Structure

- `public/` - static images and public assets
- `src/pages/` - Astro routes
- `src/app/` - shell layout, app state, and global style layers
- `src/features/` - tracker, timers, navigation, settings, and modal workflows
- `src/entities/` - domain types plus static content adapters
- `src/shared/` - storage, time, API helpers, shared UI, and utilities
- `src/content/` - tracker page and section data
- `src/content/docs/` - internal documentation
- `tests/` - automated tests
- `tools/` - audits, verification helpers, and local preview tooling

## Documentation

Detailed technical notes live in `src/content/docs/`, especially:

- `architecture/`
- `features/`
- `framework/`
- `guides/`
- `testing/`
- `deployment/`

The next-generation dashboard plan is documented in `src/content/docs/features/USER_DASHBOARD_ROADMAP.md`.

## Disclaimer

Dailyscape is an unofficial fan-made RuneScape tracker inspired by the earlier RSDailies project. It is not affiliated with, endorsed by, sponsored by, or approved by Jagex.
