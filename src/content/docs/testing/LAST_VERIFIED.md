---
title: Last Verified
description: Snapshot of the most recent successful verification run and its results.
---

Date: 2026-12-09

Release commit: `842e047` (`Harden modal and custom task interactions`); GitHub Verify run `48324339232` completed successfully.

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
mojibake audit: pass for 292 text files
line-ending audit: pass for 292 LF-only text files
dependency audit: pass
repository hygiene audit: pass for 313 tracked files
route audit: pass for 5 canonical routes
timer audit: pass for 40 timer entries across 2 timer sections
build: pass, canonical routes built and server output generated
heading audit: pass for 5 canonical routes
asset budget audit: pass, largest CSS bundle 59.8 KB raw and /rs3/tasks route CSS 98.4 KB raw
runtime: Node.js 24.21.0 satisfies the Node.js 22.12.0 minimum
control coverage audit: pass for 6 built routes and 50 route markers, including shared navigation controls, rendered-control naming, command center, reversible widget layout, community-pack installation, custom-task controls, expanded OSRS content, profile/settings controls, and Ironman route coverage
e2e: 69 pass, 0 fail, including visual snapshots, critical axe accessibility smoke coverage for canonical routes and open shared surfaces, rendered-control audits across five canonical routes, runtime interactive-surface inventory, semantic toggle state coverage, visible icon-only tooltip coverage, disabled preset guidance, modal focus containment/restoration, profile and community-pack destructive-action confirmation, settings duplicate-submit protection and save feedback, profile API health, current-page-scoped command-center route planning, market and analytics widgets, timer pause/resume/clear, completion and bulk-reset isolation, keyboard navigation for resource menus, column-layout integrity, OSRS/RS3 content coverage, custom-task Overview pinning and timer/pin/hidden-state cleanup, hidden custom-task restoration, row pin/undo invariants, import/export restoration, performance budgets, forced-colors/large-text modes, legacy redirects, and all five canonical routes
checklist scope: 522 numbered audit items recorded; 314 are evidenced as complete and 208 remain explicitly open for future implementation or verification
live deployment smoke: six-route smoke passed at https://rsdailies.vercel.app after release `842e047`; the production route returned 200 responses for all canonical and health paths, and the live 390px DOM smoke found the game-specific More Resources surface, 9 resource menu items, no console errors, and no horizontal overflow
```

## Browser smoke tests

`npm run test:e2e` passed in the local environment during this verification run. To rerun browser checks on another machine:

```bash
npx playwright install
npm run test:e2e
```
