---
title: Route Aliases
description: Canonical destinations for legacy Dailyscape tracker URLs.
---

Legacy bookmarks are redirected with HTTP 308 responses so the browser and search engines retain the canonical destination:

| Legacy route | Canonical route |
| --- | --- |
| `/rs3` | `/rs3/tasks` |
| `/osrs` | `/osrs/tasks` |
| `/rs3/dailies` | `/rs3/tasks` |
| `/rs3/farming` | `/rs3/timers` |
| `/osrs/dailies` | `/osrs/tasks` |

The redirect audit is part of `npm run verify:full`. Add an alias here and its matching Astro route together; do not add alternate tracker renderers.
