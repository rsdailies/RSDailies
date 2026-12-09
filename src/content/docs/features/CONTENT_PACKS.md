---
title: Community content packs
description: Opt-in, provenance-first extensions for game activity lists.
---

# Community content packs

Community packs let a player add extra activities without modifying or replacing the curated RS3 and OSRS content shipped by Dailyscape.

## Safety contract

Every pack must declare a schema version, game, stable id, author, version, source URL, license, and a human-readable provenance statement. Only `http` and `https` sources are accepted. Task ids are automatically namespaced to the pack id, so a pack cannot collide with built-in completion, hidden, pin, or timer state.

Packs are stored in the active profile's local storage. Installing is an explicit action; disabling or removing a pack is reversible for the pack data itself and never deletes built-in content.

## UI

The Community Content Packs panel is rendered below the tracker sections. It validates pasted JSON before installation, filters packs to the active game, shows provenance and license links, and renders enabled pack tasks with the same shared row controls as built-in tasks.

## Implementation

- Validation and storage: `src/features/content-packs/content-packs.ts`
- UI: `src/features/content-packs/components/CommunityPacksPanel.svelte`
- Namespaced section keys: `community:<pack-id>:<section-id>`
- Focused validation tests: `tests/features/content-packs/content-packs.test.js`
- Browser install coverage: `tests/e2e/app-smoke.spec.js`

