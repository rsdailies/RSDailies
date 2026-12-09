---
title: User experience audit
description: Route-by-route usability gate for the Dailyscape tracker surfaces.
---

# User experience audit

This is the release-gate scorecard for the five canonical tracker routes. Scores are checkpoint scores on a five-point scale, where 5 means the surface is clear, predictable, readable, keyboard-usable, and free of known overlap defects. A score is not a substitute for the route smoke tests; both the scorecard and automated checks must pass before a release is called complete.

## Current route checkpoint

| Route | Clarity | Readability | Controls | Responsive | Current focus |
| --- | ---: | ---: | ---: | ---: | --- |
| `/rs3/tasks` | 4 | 3 | 4 | 4 | Dense activity volume; route queue is now the default dashboard entry point. |
| `/rs3/gathering` | 4 | 3 | 4 | 4 | Daily/weekly grouping is understandable; optional live penguin controls remain isolated to their own rows. |
| `/rs3/timers` | 4 | 4 | 5 | 4 | Timers use explicit Start, Pause/Resume, and Clear actions. |
| `/osrs/tasks` | 4 | 3 | 4 | 4 | OSRS reset notes and requirements are visible; long task notes still need continued content editing. |
| `/osrs/ironman` | 4 | 4 | 4 | 4 | Small route-specific surface; shared dashboard remains intentionally consistent. |

## Release gate

- Every canonical route renders at desktop and 640px mobile widths.
- The document must not overflow horizontally, contain duplicate IDs, or expose zero-sized visible controls.
- Completion is owned by the status control; descriptive notes, warnings, and links do not toggle tasks.
- Timer state is controlled by explicit labelled actions and survives pause/resume without losing progress.
- Dashboard widgets that explain internal diagnostics are opt-in; the route queue and requirements are the novice default.
- Menus and controls must have accessible names, restore focus after dismissal, and remain usable without hover.
- Content audits must pass for identifiers, direct Wiki sources, reset/timer semantics, and cross-game isolation.

## Evidence

The browser gate is maintained in `tests/e2e/app-smoke.spec.js`. It covers all five canonical routes, desktop/mobile geometry, dashboard persistence, explicit timer actions, informational task notes, penguin informational cells, menus, column controls, reset behavior, and navigation. The full local gate is `npm run verify:full`; the deployment gate is `npm run smoke:deployment` followed by `npm run monitor:profile-api`.
