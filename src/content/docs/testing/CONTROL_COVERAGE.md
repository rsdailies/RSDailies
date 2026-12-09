---
title: Control coverage
description: Route, feature, and interaction coverage for the shared tracker surface.
---

# Control coverage

The tracker is intentionally built from shared controls, so coverage is tracked by both canonical route and control family. A control is not considered covered merely because it renders; its interaction path must have either a browser assertion or a focused unit test.

## Canonical route matrix

| Surface | Render audit | Browser coverage | Shared controls |
| --- | --- | --- | --- |
| `/rs3/tasks` | `audit:control-coverage` | route smoke, navigation, completion, hidden rows, reset menu, column menu, saved presets | resources, profiles, settings, import/export, table controls |
| `/rs3/gathering` | `audit:control-coverage` | route smoke, daily/weekly split, gathering completion, timer-backed row | same shared controls |
| `/rs3/timers` | `audit:control-coverage` | timer start, pause, resume, reset, row actions | same shared controls plus timer runtime |
| `/osrs/tasks` | `audit:control-coverage` | route smoke, OSRS content, resources menu, timer rows | same shared controls plus OSRS sections |
| `/osrs/ironman` | `audit:control-coverage` | route smoke, requirements, explicit 50/80/40-minute route durations | same shared controls plus optional route metadata |

## Control families

- Navigation: primary links, More Resources, game switch, mobile menu, Escape/focus return.
- Profiles: create, switch, delete, active-profile isolation, import/export boundaries.
- Settings: density, completed-task visibility, split-table preferences, reset timezone, notification preference.
- Tracker rows: completion, pin, hide, undo, wiki link, explicit timer start/pause/resume.
- Personal workspace: validated custom-task creation, cadence/timer fields, profile-local persistence, Overview pinning, hidden-task restoration, and deletion cleanup for completion, hidden, pin, timer, and cooldown state.
- Sections: collapse, reset confirmation, countdown, daily/weekly split, monthly view.
- Table controls: visibility, order, width, saved presets, reset-to-default.
- Command center: reset-aware queue, why-next explanations, pin-to-route transition, generated requirement checklist, activity pulse with explicit source/time labels, selectable activity analytics with no-history and table fallback states, reset horizon, route flow, content-integrity state, and reversible widget layout controls.
- Community content packs: JSON validation, provenance/license requirements, opt-in installation, namespaced task rows, and removal.
- Content: RS3 task/gathering/timer sections, OSRS daily/weekly/monthly-review/timer sections, source links, cadence metadata.

## Runtime inventory snapshot

The browser inventory records every visible interactive element after hydration and repeats the capture while shared surfaces are open. These counts are a desktop snapshot; the test is the authority because it re-derives the inventory from the rendered DOM on every run.

| Route | Total | Buttons | Links | Form controls | Disclosures |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` | 9 | 4 | 5 | 0 | 0 |
| `/rs3/tasks` | 166 | 91 | 66 | 6 | 3 |
| `/rs3/gathering` | 83 | 51 | 28 | 1 | 3 |
| `/rs3/timers` | 117 | 82 | 31 | 1 | 3 |
| `/osrs/tasks` | 123 | 84 | 35 | 1 | 3 |
| `/osrs/ironman` | 48 | 27 | 10 | 8 | 3 |

The inventory also opens and captures the shared resource menu, profile surface, settings surface, import/export dialogs, dashboard insights, widget controls, community extensions, custom-task editor, column visibility controls, and section task actions. Every captured control must have an accessible name; every captured link must have a non-empty target. The executable inventory is `tests/e2e/control-inventory.spec.js`.

The built-route audit catches missing server-rendered route markers. Playwright remains the authority for hydrated interaction behavior; unit tests cover state transitions and storage migrations. New controls must be added to this matrix and to the appropriate browser assertion before they are considered complete.

The rendered control audit in `tests/e2e/control-audit.spec.js` opens the advanced drawers and checks every visible button, link, input, textarea, select, and disclosure for a usable accessible name and a real link target. It also verifies the widget dialog, profile creation label and validation, explicit profile deletion confirmation, settings labels, reversible widget actions, modal focus containment/restoration, and 24px pointer targets on all five canonical routes.

`tests/e2e/accessibility.spec.js` additionally runs critical axe checks against both game dashboards after opening the dashboard and extensions drawers, widget dialog, custom-task modal, resource menu, profile/settings dialogs, column dialog, and task-actions dialog. Link-only resource surfaces retain `role="menu"`/`menuitem`; mixed-control popovers use labelled dialog semantics so axe does not report invalid menu children.

The source-level `audit:control-semantics` gate complements that browser matrix by rejecting native buttons without an explicit type, anchors without a usable href, unsafe target-blank links, and unlabeled native form controls before a build can pass.
