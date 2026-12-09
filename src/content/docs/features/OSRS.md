---
title: OSRS
description: Scope and current implementation status for the OSRS tracker shell.
---

OSRS is a curated, local-first tracker surface with daily, weekly, monthly-review, and rolling timer coverage populated from the Old School RuneScape Wiki. The data deliberately distinguishes fixed reset reminders from cooldown-backed farming and Hunter runs.

The separate [`/osrs/ironman` route](/osrs/ironman) contains optional Ironman workflows for bird houses, herb runs, giant seaweed, and rune-shop stock. These are route aids, not universal daily obligations; account unlocks and risk tolerance determine whether they belong in a player's routine.

## Current behavior

`/osrs/tasks` renders the canonical OSRS task route with:

- curated daily activities such as diary rewards, shop claims, alchemy allowances, and Miscellania maintenance
- a weekly Tears of Guthix entry with the seven-day eligibility caveat
- a monthly cadence-review row that avoids inventing a fixed OSRS monthly reward
- rolling timer rows for all ten current herb patches, four bird houses, and two giant-seaweed patches
- an optional Ironman route with inventory, unlock, and risk-context notes
- the shared tracker controls: completion, hiding, profiles, column visibility, countdowns, and import/export

OSRS reset semantics are not identical to RS3: daily rewards generally use the game's UTC reset, while Tears of Guthix is eligible seven days after the previous visit. The tracker records the latter as a weekly reminder and tells the user to confirm the exact eligibility date in the in-game quest journal.

## Add OSRS content later

Add or revise rows and timer plots in:

```text
src/content/games/osrs/sections/daily.json
src/content/games/osrs/sections/weekly.json
src/content/games/osrs/sections/monthly.json
src/content/games/osrs/sections/timers.json
```

Keep the route definition in:

```text
src/content/games/osrs/pages/tasks.json
```

After editing, run:

```bash
npm run verify:full
```
