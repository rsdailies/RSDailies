---
title: Command center
description: How Dailyscape turns tracker state into a reset-aware run plan.
---

# Command center

The command center is the advanced user-dashboard layer below the primary tracker sections. It appears on every RS3 and OSRS tracker route without interrupting the novice task-first workflow.

## What it does

- Builds one priority queue across the current game's daily, weekly, monthly, and rolling timer sections.
- Treats pinned tasks as an intentional route; when no tasks are pinned, it proposes the highest-urgency active items.
- Orders work by reset urgency, explicit timer readiness, recommended activity tier, and pin state.
- Explains why each route item is next, such as a ready timer, a pin, a recommended tier, or an unmet requirement.
- Generates a temporary loadout checklist from the selected route's typed requirements.
- Shows a compact activity pulse backed by a privacy-safe local history when events exist; otherwise it clearly labels the current snapshot.
- Provides optional Activity analytics with 7/30/90-day windows, recorded completion-share metrics, a completed-activity chart, an accessible daily table, and current reset-load bars.
- Its Signal review surfaces only evidence-backed clock shifts, audited content changes, and automatic catch-up resets; it does not infer missed work from an empty history.
- Its opt-in Market intelligence widget is a provider boundary, not a fake price panel: it shows a neutral unavailable state until a timestamped OSRS or RS3 feed is verified.
- Provides a profile-scoped `Customize` menu for hiding, reordering, and resetting dashboard widgets without changing tracker state.
- Maps rolling timers and daily, weekly, and monthly work on a reset horizon so unlike clocks remain visually separate.
- Maps the selected route into a bounded start → activity → requirement flow with an ordered-list fallback.
- Compares loaded content against `src/content/games/content-baseline.json` and surfaces baseline drift before release.

## Ownership

`src/features/tracker/services/route-planner.ts` is a pure domain service. It accepts tracker sections and profile state, so its ordering and requirement rules can be tested without a browser. `CommandCenter.svelte` is only the presentation and interaction layer.

Timer plots are normalized to the same task id format used by the timer table. This keeps pinning, completion, route ordering, and timer readiness consistent for entries such as OSRS bird houses, herbs, and giant seaweed.

## Accessibility and data honesty

The sparkline and activity chart have text alternatives and the queue remains fully usable through buttons and native checkboxes. Every chart identifies whether it uses local history or a live snapshot. The analytics widget intentionally shows a no-history state rather than drawing a trend from current state. The Signal review reports only clock, content, and automatic reset evidence. The local event ledger stores only bounded activity ids, event kinds, timestamps, and source classification; it never stores task text, profile names, or secrets.

## Verification

The route planner has focused unit tests in `tests/features/tracker/route-planner.test.js`, while `tests/features/dashboard-query.test.js` covers window filtering, recorded completion share, and cadence load. The browser suite verifies the visible queue, pin-to-route transition, loadout panel, content-integrity status, analytics range controls, no-history transition, data-table fallback, and widget layout persistence on `/osrs/tasks` and `/rs3/tasks`.

