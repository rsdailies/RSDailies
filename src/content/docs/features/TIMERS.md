---
title: Timers
description: Timer-group rendering rules, farming behavior, and cooldown handling notes.
---

The timers page is loaded from the Astro content collections in `src/pages/[game]/[page].astro`, grouped by `src/features/tracker/services/section-groups.ts` and `src/features/timers/services/timer-group-resolution.ts`, and finally displayed by `src/features/tracker/components/section/SectionBody.svelte`.

## Data shape

Timer section data lives in:

```text
src/content/games/rs3/sections/timers.json
```

Supported hierarchy:

```text
Timer section
|-- group: Herbs / Trees / Specialty
|   |-- timer: Herb Run / Regular Trees / Crystal Tree
|   |   `-- plots: Falador / Catherby / etc.
`-- group-level plots can be shared by a single timer
```

## Rendering rules

- Group labels render as subgroup headers.
- Timer names render as parent headers only when needed, especially for multi-timer groups like Trees and Specialty.
- Plot/location rows render as real task rows, not fake subheaders.
- Row state is stored under the `timers` section key.
- Storage ids use `timers::<timerId>::<plotId>` so locations do not collide across timer parents.
- Active timers update from the shared clock and expose pause/resume controls without clearing elapsed progress.
- Paused timers persist their remaining duration and are excluded from ready-timer cleanup until resumed.

## Common failure to avoid

Do not let Astro schema strip nested `timer.plots` or plot timing metadata such as `cycleMinutes`, `stages`, or `timerCategory`. If either is missing from the content schema, timers can render as rows but cannot calculate or start correctly.
