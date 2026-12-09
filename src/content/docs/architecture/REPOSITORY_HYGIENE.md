---
title: Repository Hygiene
description: Classification and retention policy for Dailyscape files and folders.
---

# Repository hygiene

Tracked files are limited to application source, configuration, documentation, tests, tooling, public assets, and the npm lockfile. Build output, generated Astro metadata, browser artifacts, local profile backups, and temporary runtime files are disposable and ignored.

The hygiene audit runs in the full verification gate. It checks that generated/runtime directories remain ignored, that no files from those directories are tracked, and that the repository keeps its pinned npm/package-lock and Node version policy.

| Category | Examples | Retention |
| --- | --- | --- |
| Source | `src/`, `public/`, `tools/`, `tests/` | Track and review |
| Configuration | `package.json`, `package-lock.json`, `astro.config.mjs`, `vercel.json`, `.nvmrc` | Track |
| Documentation | `README.md`, `src/content/docs/` | Track |
| Generated output | `dist/`, `.astro/`, `.vercel` | Never track |
| Browser/runtime data | `.playwright-mcp/`, `test-results/`, `user_data/` | Local only; never track |
