---
title: Verification
description: The canonical local verification workflow for linting, checks, audits, builds, and E2E tests.
---

## Daily local gate

Run this after normal code/content changes:

```bash
npm run verify:full
```

This runs:

1. `npm run lint`
2. `npm run check:runtime`
3. `npm run check`
4. `npm test`
5. `npm run audit:content`
6. `npm run audit:content-ids`
7. `npm run audit:content-freshness`
8. `npm run audit:content-diff`
9. `npm run audit:rs3-content`
10. `npm run audit:domain-invariants`
11. `npm run audit:no-bootstrap`
12. `npm run audit:no-bootstrap-vocabulary`
13. `npm run audit:no-legacy-surface`
14. `npm run audit:no-hash-links`
15. `npm run audit:no-mojibake`
16. `npm run audit:line-endings`
17. `npm run audit:dependencies`
18. `npm run audit:hygiene`
19. `npm run audit:routes`
20. `npm run audit:legacy-redirects`
21. `npm run audit:timers`
22. `npm run build`
23. `npm run audit:control-coverage`
24. `npm run audit:control-semantics`
25. `npm run audit:headings`
26. `npm run audit:asset-budget`
26. `npm run test:e2e`

Notes:

- `npm run lint` uses the repo-managed Biome dependency from `devDependencies`; no global install is required after `npm install`.

## Supported browser baseline

The maintained browser verification baseline is the current Chromium channel on desktop and mobile-sized viewports. The app targets modern evergreen browsers with JavaScript enabled; Internet Explorer is not supported. Any new browser-specific behavior must be covered by the Chromium smoke suite before release.

## Browser smoke gate

Playwright browser binaries are intentionally not bundled in the source zip. Install them on your machine when you want browser checks:

```bash
npx playwright install
npm run test:e2e
```

Use browser smoke tests after changing:

- navbar behavior
- section collapse/reset behavior
- row click behavior
- timers/farming rendering
- global CSS/layout
- routes

## Manual visual route checklist

Open these routes locally:

```text
/rs3/tasks
/rs3/gathering
/rs3/timers
/osrs/tasks
/osrs/ironman
```

Check that:

- there is only one dashboard renderer
- farming/timer locations render as rows
- tree/specialty timers do not become empty subgroup headers
- OSRS daily, weekly, monthly, and recurring-run sections render their current curated content
- navbar links point to the canonical routes
