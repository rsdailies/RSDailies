---
title: Release Checklist
description: Repeatable checks required before shipping a Dailyscape release.
---

## Before merging

- Confirm the intended change and its route/content scope in the pull request.
- Run `npm run lint` and `npm run verify:full` from a clean dependency install.
- Confirm the build output contains every canonical route and no generated local artifacts are staged.
- Review content freshness, direct source links, cadence labels, requirements, and timer durations for changed activities.
- Review keyboard, reduced-motion, high-contrast, large-text, and mobile behavior for changed controls.
- Confirm migrations are backward-compatible and that profile export/import still round-trips.

## Before deployment

- Run `npm run build` and `npm run test:e2e` against the exact commit to deploy.
- Run `DEPLOYMENT_URL=https://example.com npm run smoke:deployment` against the resolvable release origin.
- Verify environment variables and profile-sync configuration are intentional; do not deploy local fallback credentials.
- Run the live smoke checks when a deployment target exists: each canonical route, `/api/profile` disabled mode, and the `/api/penguins` error path.
- Record the commit, verification timestamp, build identifier, and known open follow-ups.

## After deployment

- Load every canonical route in a fresh browser session and confirm hydration, navigation, More Resources menus, timers, and custom-task controls.
- Confirm the profile endpoint, response status handling, and privacy-safe error behavior.
- Watch error, uptime, and content-freshness monitors for the initial release window.
- Keep the previous known-good deployment available until the release is accepted.
