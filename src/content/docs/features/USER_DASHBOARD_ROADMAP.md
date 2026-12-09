---
title: User dashboard roadmap
description: The next-generation dashboard plan for Dailyscape.
---

# User dashboard roadmap

The command center is the foundation. The next phase turns Dailyscape into a personal operating dashboard for RuneScape routines while preserving the compact tables as the authoritative action surface.

## Product principles

1. A chart must answer a decision. Every visual gets a plain-language summary and a table or list alternative.
2. Do not manufacture history. Historical sparklines require an explicit local event log with retention controls; current state alone is not a trend.
3. Reset urgency is game-aware. Daily, weekly, monthly, and rolling timers are separate clocks and must never be blended into a misleading single number.
4. Widgets are profile-scoped, movable, hideable, resettable, and responsive. A layout change must not mutate task state.
5. External game data is provenance-first. Price, activity, and source timestamps remain visible beside any derived insight.

## Phase A: event and widget foundations

- [x] Add a privacy-safe local event ledger for completion, timer start/pause/resume/clear, pin, hide/restore, and reset events.
- [x] Define the dashboard widget definition and layout contracts in the domain layer.
- [x] Add a migration-safe dashboard layout store with a versioned per-profile layout.
- [x] Add a reset-horizon widget with separate rolling, daily, weekly, and monthly lanes.
- [x] Add a query layer that derives KPI values from events and current tracker state without coupling components to storage keys.
- [x] Add a time-source badge to every chart: live snapshot, local history, or external feed.

Current implementation: the command center exposes a `Customize` menu that hides, reorders, and resets its route, requirements, and content-integrity widgets. The dashboard query service now separates current-state KPIs from the local event ledger, and the sparkline, reset horizon, and route graph expose explicit source/time badges. Cross-profile acceptance coverage remains an active verification requirement.

Acceptance: a user can rearrange and hide widgets, reload, switch profiles, and recover the default layout without changing completion/timer data.

## Phase B: reset horizon and route graph

- [x] Add a horizontal reset horizon with rolling, daily, weekly, and monthly lanes and explicit countdowns.
- [x] Add a bounded route flowchart: start point -> activity cluster -> requirements.
- [x] Add dependency edges from requirements and account-state metadata, with an accessible ordered-list fallback.
- [x] Add “why this is next” explanations to route items: timer ready, reset window, pinned, recommended tier, or requirement satisfied.
- Add route duration estimates only when source data supports them; otherwise display “duration unknown”.

Acceptance: the route graph and its list fallback produce identical ordering and no task is hidden solely because a chart failed to render.

## Phase C: stock-like activity analytics

- Add completion-rate cards with selectable 7/30/90-day windows backed by the event ledger.
- [x] Add measured activity cards with selectable 7/30/90-day windows backed by local events; these report recorded completion share and do not claim a statistical completion rate.
- [x] Add a bounded completed-activity chart with an accessible daily data-table fallback.
- [x] Add a current reset-load breakdown by rolling, daily, weekly, monthly, and mixed cadence with an explicit live-snapshot source.
- Add row-level sparklines for completion latency, timer cycle regularity, and reset misses.
- Add a stacked reset-load chart showing open work by cadence and account-state availability.
- [x] Add an anomaly view for repeated catch-up resets, clock drift, and content freshness changes; each signal shows its evidence and severity.
- Add keyboard-focus data points and a visible data table for every interactive visualization.

The renderer should start with semantic HTML plus SVG for small, bounded datasets. Canvas is appropriate only for dense repeated microcharts after accessibility and performance gates exist. WCAG non-text contrast and SVG accessibility guidance remain release requirements:

- https://www.w3.org/TR/WCAG22/
- https://www.w3.org/TR/SVG-access/
- https://accessibility.mass.gov/training/data-vis/

## Phase D: market intelligence widgets

- [x] Add an explicit market-data adapter boundary for OSRS and RS3 feeds; never embed fetches in widgets.
- [x] Support price cards, change %, volume/availability, and compact sparkline history only when a timestamped feed is present.
- [x] Add source, quote time, currency/unit, and stale-data indicators to every market tile.
- [x] Add watchlists and threshold alerts as opt-in profile data; keep alert delivery separate from chart rendering.
- Add a comparison view for task requirements versus current market cost, with a “data unavailable” state.

Acceptance: market widgets remain useful and honest when the feed is unavailable, stale, rate-limited, or has different item identifiers between games.

Current implementation: the advanced Market intelligence widget is opt-in and loads a bounded Abyssal whip quote/history through the server-side `/api/market/:game/:itemId` adapter. The UI shows midpoint semantics, high/low, recorded volume, quote time, GP units, attribution, stale/error states, an SVG chart, and a table fallback. A profile- and game-scoped watchlist supports up to eight saved item IDs and local above/below thresholds; delivery and webhooks are intentionally separate. The provider is [GrandExchange.com](https://grandexchange.com/developers); its documented attribution, User-Agent, cache, and server-side CORS requirements are enforced at the proxy boundary. Widgets never call the provider directly.

## Phase E: adaptive workspace and presentation layer

- [x] Add widget placement presets: Command, Timer Loop, Ironman, Market, and Minimal.
- Add density-aware responsive layouts that preserve the current visual language and table readability.
- Add print/export views for route cards and requirement checklists.
- Add shareable, sanitized dashboard snapshots that exclude profile names, webhook values, and private task state unless explicitly selected.
- Add visual regression coverage for desktop, mobile, high-contrast, large-text, reduced-motion, and empty/error states.

## Explicit non-goals until the foundations exist

- No fake candlestick or trend charts derived from one current snapshot.
- No market price recommendations without a timestamped source and stale-state treatment.
- No community pack is allowed to overwrite curated content or silently alter a saved widget layout.
- No deployment or uptime claim is considered complete until a resolvable production URL and monitoring owner exist.

