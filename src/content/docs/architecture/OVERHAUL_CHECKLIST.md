---
title: Dailyscape overhaul checklist
description: A 220-item engineering, content, UX, and operations scope for the tracker overhaul.
---

# Dailyscape overhaul checklist

This is the working 220-item scope for the overhaul. A checked item is covered by the current repository implementation or verification gates; an unchecked item remains an explicit follow-up rather than an implicit deferred promise.

## 1. Baseline and ownership

- [x] 001 Record the current stack and runtime requirements.
- [x] 002 Record canonical routes and route aliases.
- [x] 003 Record local-first persistence as the default.
- [x] 004 Record server sync as opt-in.
- [x] 005 Record the no-legacy-shipped-surface policy.
- [x] 006 Record the visual-frontend preservation constraint.
- [x] 007 Define source ownership for app, feature, entity, shared, and content layers.
- [x] 008 Define a repeatable verification command.
- [x] 009 Capture the current generated/runtime directories.
- [x] 010 Remove generated directories from tracked source if repository history confirms they are disposable.

## 2. Repository hygiene

- [x] 011 Classify every root file as source, configuration, generated output, fixture, or disposable runtime data.
- [x] 012 Remove obsolete debug logs after confirming no active diagnostic workflow depends on them.
- [x] 013 Remove stale preview artifacts from the shipped tree.
- [x] 014 Remove stale test-result output from the shipped tree.
- [x] 015 Remove empty directories created by retired features.
- [x] 016 Normalize line endings for source and content files.
- [x] 017 Enforce a clean ignore policy for build output.
- [x] 018 Enforce a clean ignore policy for local profile backups.
- [x] 019 Enforce a clean ignore policy for browser binaries.
- [x] 020 Add a repository hygiene audit to CI.

## 3. Framework and build

- [x] 021 Verify Astro 6 compatibility.
- [x] 022 Verify Svelte 5 runes syntax.
- [x] 023 Verify the Astro/Svelte integration.
- [x] 024 Verify Vercel adapter configuration.
- [x] 025 Add a supported-browser policy.
- [x] 026 Add a Node version check with an actionable failure message.
- [x] 027 Pin the package manager and lockfile policy.
- [x] 028 Run Astro diagnostics in the verification gate.
- [x] 029 Run a production build in the verification gate.
- [x] 030 Add bundle-size regression thresholds per route.

## 4. Routing and navigation

- [x] 031 Verify every canonical game route.
- [x] 032 Normalize legacy page aliases.
- [x] 033 Verify route links use real paths instead of hash actions.
- [x] 034 Verify game switching preserves a valid destination.
- [x] 035 Verify mobile navigation open/close behavior.
- [x] 036 Verify Escape closes open navigation menus.
- [x] 037 Add a route-level 404 experience with recovery links.
- [x] 038 Add canonical redirects for every legacy route.
- [x] 039 Add route metadata tests for title and description.
- [x] 040 Add a navigation state diagram to the architecture docs.

## 5. Content contracts

- [x] 041 Validate page content with Astro schemas.
- [x] 042 Validate section content with Astro schemas.
- [x] 043 Validate timer content with Astro schemas.
- [x] 044 Validate task reset frequencies.
- [x] 045 Validate timer durations and cycles.
- [x] 046 Keep game identity on every page and section.
- [x] 047 Keep stable task ids for persisted state.
- [x] 048 Add explicit content version fields.
- [x] 049 Add direct source URLs to every activity and enforce section verification-date inheritance in the freshness audit.
- [x] 050 Add a content linter for duplicate ids across games.

## 6. RuneScape 3 content

- [x] 051 Cover daily activities.
- [x] 052 Cover weekly activities.
- [x] 053 Cover monthly activities.
- [x] 054 Cover gathering activities.
- [x] 055 Cover farming timers.
- [x] 056 Cover RS3 penguin placeholders and live resolver wiring.
- [x] 057 Audit every RS3 activity against the current RuneScape Wiki.
- [x] 058 Add requirements, unlocks, and account-state metadata to RS3 activities.
- [x] 059 Add optional versus recommended activity classification.
- [x] 060 Add RS3 change-log monitoring for stale activities.

## 7. Old School RuneScape content

- [x] 061 Cover core OSRS daily shop and diary activities.
- [x] 062 Cover Tears of Guthix and Miscellania weeklies.
- [x] 063 Cover OSRS bird-house timers.
- [x] 064 Cover OSRS herb-run timers.
- [x] 065 Audit OSRS task cadence against the current OSRS Wiki.
- [x] 066 Add OSRS farming patch routes beyond the starter set.
- [x] 067 Add OSRS bird-house seed and inventory notes.
- [x] 068 Add OSRS diary/quest requirement metadata.
- [x] 069 Add OSRS ironman-specific optional routes.
- [x] 070 Add an OSRS content freshness report.

## 8. Shared domain model

- [x] 071 Define shared task and section types.
- [x] 072 Define timer and timer-plot types.
- [x] 073 Define page and view types.
- [x] 074 Define pinned-task shape.
- [x] 075 Split content DTOs from UI view models.
- [x] 076 Add discriminated unions for standard, grouped, and timer sections.
- [x] 077 Add typed column ids to content schemas.
- [x] 078 Add typed task requirement metadata.
- [x] 079 Add typed account-profile preferences.
- [x] 080 Add domain invariants with executable assertions.

## 9. Shared component library

- [x] 081 Centralize buttons, links, panels, menus, rows, and table shells.
- [x] 082 Centralize section and subsection headers.
- [x] 083 Centralize modal framing and mounting.
- [x] 084 Centralize status chips.
- [x] 085 Centralize table-column definitions.
- [x] 086 Add reusable column visibility menu.
- [x] 087 Add a reusable disclosure component.
- [x] 088 Add a reusable empty-state component for all feature modules.
- [x] 089 Add a reusable confirmation dialog.
- [x] 090 Add component-level visual snapshots.

## 10. Tracker state

- [x] 091 Centralize completion state.
- [x] 092 Centralize hidden-row state.
- [x] 093 Centralize pinned state.
- [x] 094 Centralize collapsed-block state.
- [x] 095 Centralize column visibility state.
- [x] 096 Reload state after profile changes.
- [x] 097 Persist state by active profile.
- [x] 098 Add explicit state hydration status.
- [x] 099 Add cross-tab synchronization through storage events.
- [x] 100 Add state conflict resolution for server sync.

## 11. Rows and columns

- [x] 101 Render rows from the same visible-column list as the colgroup.
- [x] 102 Persist per-section column visibility.
- [x] 103 Prevent hiding the last visible column.
- [x] 104 Allow resetting column visibility.
- [x] 105 Keep standard rows and penguin rows column-safe.
- [x] 106 Preserve row actions while columns change.
- [x] 107 Support drag-to-reorder columns.
- [x] 108 Support per-profile column widths.
- [x] 109 Support saved table presets.
- [x] 110 Add a compact mobile column strategy.

## 12. Completion and hiding behavior

- [x] 111 Toggle completion from the status control.
- [x] 112 Toggle completion from notes/timer cells.
- [x] 113 Restore hidden rows individually.
- [x] 114 Restore all hidden rows in a section.
- [x] 115 Clear completions by section.
- [x] 116 Clear grouped completions.
- [x] 117 Keep hidden and pinned state consistent.
- [x] 118 Add an undo affordance for hide/remove.
- [x] 119 Add a visible hidden-row count to every section header.
- [x] 120 Add a user preference for hide-on-complete (persisted inverse of Show completed tasks).

## 13. Timers and time math

- [x] 121 Centralize the application ticker.
- [x] 122 Normalize timer duration sources.
- [x] 123 Support cycle-times-multiplied-by-stages.
- [x] 124 Support RS3 herb growth settings.
- [x] 125 Persist timer runtime entries.
- [x] 126 Clear ready timers during the boundary monitor.
- [x] 127 Clear child progress when a parent timer resets.
- [x] 128 Add timer pause/resume.
- [x] 129 Add timer notification permission flow.
- [x] 130 Add timer drift and clock-change diagnostics.

## 14. Reset boundaries

- [x] 131 Calculate daily boundaries.
- [x] 132 Calculate weekly boundaries.
- [x] 133 Calculate monthly boundaries.
- [x] 134 Run automatic reset checks.
- [x] 135 Avoid duplicate reset work after a missed boundary.
- [x] 136 Expose the reset timezone in profile settings.
- [x] 137 Add DST transition tests.
- [x] 138 Add boundary previews to settings.
- [x] 139 Add reset history for debugging.
- [x] 140 Add a safe manual reset confirmation.

## 15. Persistence and migrations

- [x] 141 Namespace storage by profile.
- [x] 142 Keep a schema version.
- [x] 143 Migrate legacy timer page values.
- [x] 144 Migrate legacy pin prefixes.
- [x] 145 Migrate legacy collapsed blocks.
- [x] 146 Migrate legacy section values.
- [x] 147 Export profile data.
- [x] 148 Import profile data.
- [x] 149 Add migration telemetry without collecting task data.
- [x] 150 Add a migration rollback safety check.

## 16. Profiles and sync

- [x] 151 Create profiles.
- [x] 152 Switch profiles.
- [x] 153 Delete non-default profiles.
- [x] 154 Keep server sync disabled by default.
- [x] 155 Support the local filesystem adapter for development.
- [x] 156 Debounce server profile writes.
- [x] 157 Add sync status timestamps.
- [x] 158 Add conflict-safe merge semantics.
- [x] 159 Add an account export warning for sensitive webhook data.
- [x] 160 Add server adapter contract tests for non-filesystem drivers.

## 17. Accessibility

- [x] 161 Use semantic nav, main, footer, table, and button elements.
- [x] 162 Provide button labels for icon-only controls.
- [x] 163 Provide keyboard interaction for note cells.
- [x] 164 Preserve visible focus styles.
- [x] 165 Keep headings and document titles audited.
- [x] 166 Keep dialogs labelled.
- [x] 167 Add automated axe checks to the default gate.
- [x] 168 Add a reduced-motion behavior audit.
- [x] 169 Add screen-reader announcements for completion changes.
- [x] 170 Add focus-return behavior for every modal and menu.

## 18. Responsive and visual stability

- [x] 171 Preserve the existing visual token system.
- [x] 172 Preserve compact and comfortable density.
- [x] 173 Preserve responsive navigation.
- [x] 174 Keep table overflow controlled on small screens.
- [x] 175 Add mobile screenshots for every canonical route.
- [x] 176 Add a layout-shift budget to CI.
- [x] 177 Add a long-task budget to CI.
- [x] 178 Add high-contrast review coverage.
- [x] 179 Add large-text zoom coverage.
- [x] 180 Add print/export styling for task routes.

## 19. Security and privacy

- [x] 181 Use noopener on external wiki links.
- [x] 182 Validate imported profile payloads before use.
- [x] 183 Keep server sync opt-in.
- [x] 184 Keep webhook URL and user id profile-scoped.
- [x] 185 Add CSP headers for production.
- [x] 186 Add import size limits.
- [x] 187 Add import schema validation errors users can understand.
- [x] 188 Add rate limits to profile API writes.
- [x] 189 Add security headers to deployment config.
- [x] 190 Add a dependency vulnerability report to CI.

## 20. Testing and verification

- [x] 191 Run unit tests for timer math.
- [x] 192 Run unit tests for storage migrations.
- [x] 193 Run unit tests for settings normalization.
- [x] 194 Run content validation.
- [x] 195 Run route validation.
- [x] 196 Run timer validation.
- [x] 197 Run no-mojibake validation.
- [x] 198 Run browser smoke tests when Playwright is available.
- [x] 199 Add column visibility browser tests.
- [x] 200 Add profile-switch browser tests.

## 21. Operations and deployment

- [x] 201 Document local development.
- [x] 202 Document production build and preview.
- [x] 203 Document optional filesystem sync.
- [x] 204 Document Vercel deployment configuration.
- [x] 205 Add deployment smoke checks against the live URL.
- [x] 206 Add error reporting with privacy-safe payloads.
- [x] 207 Add content freshness monitoring.
- [x] 208 Add uptime monitoring for the profile API.
- [x] 209 Add a release checklist.
- [x] 210 Add a rollback checklist.

## 22. Product direction and uniqueness

- [x] 211 Preserve the compact RuneScape routine-tracker identity.
- [x] 212 Make the tracker local-first and profile-aware.
- [x] 213 Make row actions discoverable without changing the visual language.
- [x] 214 Make table structure user-configurable.
- [x] 215 Keep RS3 and OSRS as first-class game surfaces.
- [x] 216 Add route planning across daily, weekly, and timer activities.
- [x] 217 Add an inventory/requirements checklist generated from selected tasks.
- [x] 218 Add a “next best route” view ordered by reset urgency.
- [x] 219 Add opt-in community content packs with provenance.
- [x] 220 Add a content diff view so stale game data is visible before release.
