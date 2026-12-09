---
title: Last Verified
description: Snapshot of the most recent successful verification run and its results.
---

Date: 2026-12-09

Release commit: `1161579` (`Audit icon-only control tooltips`); the preceding release commit `64364c5` passed GitHub Verify run `48313740658`.

## Passed

```text
npm run lint
npm run check:runtime
npm run check
npm test
npm run audit:content
npm run audit:content-ids
npm run audit:content-freshness
npm run audit:content-diff
npm run audit:rs3-content
npm run audit:domain-invariants
npm run audit:no-bootstrap
npm run audit:no-bootstrap-vocabulary
npm run audit:no-legacy-surface
npm run audit:no-hash-links
npm run audit:control-semantics
npm run audit:no-mojibake
npm run audit:line-endings
npm run audit:dependencies
npm run audit:hygiene
npm run audit:routes
npm run audit:timers
npm run build
npm run audit:control-coverage
npm run audit:headings
npm run audit:asset-budget
npm run test:e2e
```

Summary:

```text
lint: repo-managed Biome expected via devDependencies
check: 0 errors, 0 warnings, 0 hints
unit tests: 101 pass, 0 fail
content audit: pass for 5 pages and 10 sections
content id audit: pass with globally unique task ids across games and sections
content freshness audit: pass for 5 pages, 10 sections, and 97/97 activities with direct wiki sources (OSRS 17/17; RS3 80/80)
content diff audit: pass for 10 sections with no drift from the audited baseline
RS3 content regression audit: pass; 80/80 RS3 activities explicitly classified with account-state metadata, removed/cadence-changed activities absent, Soul Reaper represented by weekly cap, overhaul source present
domain invariant audit: pass; page, section, task, timer-group, timer-plot, and page-reference contracts enforced
bootstrap JS audit: pass
bootstrap vocabulary audit: pass
legacy shipped-surface audit: pass
hash action-link audit: pass
control semantics audit: pass for 48 buttons, 9 anchors (4 external/targeted), and 26 labelled form controls
mojibake audit: pass for 291 text files
line-ending audit: pass for 291 LF-only text files
dependency audit: pass
repository hygiene audit: pass for 312 tracked files
route audit: pass for 5 canonical routes
timer audit: pass for 40 timer entries across 2 timer sections
build: pass, canonical routes built and server output generated
heading audit: pass for 5 canonical routes
asset budget audit: pass, largest CSS bundle 59.8 KB raw and /rs3/tasks route CSS 97.7 KB raw
runtime: Node.js 24.21.0 satisfies the Node.js 22.12.0 minimum
control coverage audit: pass for 6 built routes and 50 route markers, including shared navigation controls, rendered-control naming, command center, reversible widget layout, community-pack installation, custom-task controls, expanded OSRS content, profile/settings controls, and Ironman route coverage
e2e: 62 pass, 0 fail, including visual snapshots, critical axe accessibility smoke coverage for canonical routes and open shared surfaces, rendered-control audits across five canonical routes, visible icon-only tooltip coverage, profile API health, current-page-scoped command-center route planning and why-next explanations, contextual route and timer action labels, live-snapshot data-source labels, selectable analytics windows, no-history-to-local-history chart transitions, accessible analytics table fallback, evidence-backed anomaly review, server-side market adapter price-card/chart/table rendering, CSV export downloads for reset horizon/run flow/market data, profile/game-scoped market watchlist item addition and local threshold evaluation, reset-horizon and route-flow widgets, profile-scoped dashboard widget hide/reorder/reset persistence, five novice-selectable workspace preset arrangements with persistence and mobile geometry checks, persisted loadout checks, five-route mobile overflow and duplicate-id geometry checks, readable non-clipped mobile task notes, 24px pointer-target coverage, provenance-gated community-pack installation, OSRS requirement/timer content, Ironman route requirements and durations, reset-timezone persistence and boundary previews, custom-task creation/deletion, live announcements, reset confirmation, timer pause/resume/clear, completion toggles and bulk resets that preserve active timer state and keep completed active-timer rows reachable, timer metadata/speedy-growth behavior, keyboard navigation for resource menus, mobile screenshots and column strategy including hidden-column table integrity, profile-scoped column layout controls, game-specific More Resources links with safe external targets and close/focus behavior, profile-name validation and explicit profile deletion confirmation, profile-selection focus restoration across tracker rerenders, immediate import/export profile restoration, performance budgets, forced-colors/large-text modes, legacy redirects, and all five canonical routes
checklist scope: 522 numbered audit items recorded; 287 are evidenced as complete and 235 remain explicitly open for future implementation or verification
live deployment smoke: six-route smoke passed at https://rsdailies.vercel.app; current production verification also passed the OSRS/RS3 market endpoints (HTTP 200, GrandExchange.com provider, timestamped history), a 390px hydrated OSRS watchlist add with no console errors or horizontal overflow, and the mobile navigation drawer's game-specific More Resources menu with 9 menu items and ArrowDown focus movement
```

## Browser smoke tests

`npm run test:e2e` passed in the local environment during this verification run. To rerun browser checks on another machine:

```bash
npx playwright install
npm run test:e2e
```
