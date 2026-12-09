---
title: Content Model
description: Structure and expectations for tracker pages, sections, and static content definitions.
---

The content source of truth is `src/content/games/`.

## Page ids

Canonical page ids are dashed:

- `rs3-tasks`
- `rs3-gathering`
- `rs3-timers`
- `osrs-tasks`

Older aliases such as `rs3tasks` may be recognized in helper code, but new content should use dashed ids.

## Provenance and freshness

Every page and section carries a content version, verification date, and source URL list. Run `npm run audit:content-freshness` before release; it fails when metadata is missing or older than one year and reports activity rows without direct wiki URLs.

OSRS currently has curated daily, weekly, monthly, and recurring-run sections. These are intentionally marked as curated coverage rather than a claim of complete account-specific coverage.
