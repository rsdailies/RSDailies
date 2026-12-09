---
title: Dailyscape overhaul checklist
description: A 520-item engineering, content, UX, accessibility, data, and operations scope for the tracker overhaul.
---

# Dailyscape overhaul checklist

This is the working 522-item scope for the overhaul. A checked item is covered by the current repository implementation or verification gates; an unchecked item remains an explicit follow-up rather than an implicit deferred promise. Items 001–220 record the completed baseline overhaul. Items 221–522 expand the 1:1 control, visual, data, accessibility, and next-generation dashboard audit; they must be checked only when implementation and evidence exist.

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
- [x] 112 Keep notes informational and expose explicit labelled timer controls instead of hidden completion actions.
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
- [x] 213 Make row actions discoverable within the refreshed workspace visual language.
- [x] 214 Make table structure user-configurable.
- [x] 215 Keep RS3 and OSRS as first-class game surfaces.
- [x] 216 Add route planning across daily, weekly, and timer activities.
- [x] 217 Add an inventory/requirements checklist generated from selected tasks.
- [x] 218 Add a “next best route” view ordered by reset urgency.
- [x] 219 Add opt-in community content packs with provenance.
- [x] 220 Add a content diff view so stale game data is visible before release.

## 23. Control inventory and semantics

- [ ] 221 Inventory every interactive element on the landing route.
- [ ] 222 Inventory every interactive element on every RS3 route.
- [ ] 223 Inventory every interactive element on every OSRS route.
- [ ] 224 Inventory every interactive element in the shared navigation.
- [ ] 225 Inventory every interactive element in the profile surface.
- [ ] 226 Inventory every interactive element in the settings surface.
- [ ] 227 Inventory every interactive element in import and export.
- [ ] 228 Inventory every interactive element in community packs.
- [ ] 229 Inventory every interactive element in custom tasks.
- [ ] 230 Inventory every interactive element in dashboard widgets.
- [x] 231 Verify every button has an explicit type.
- [ ] 232 Verify every icon-only button has a visible tooltip.
- [ ] 233 Verify every icon-only button has an accessible name.
- [ ] 234 Verify every toggle exposes its current state.
- [ ] 235 Verify every menu trigger exposes expanded state.
- [ ] 236 Verify every menu has a labelled owner.
- [ ] 237 Verify every destructive action has an explicit confirmation.
- [ ] 238 Verify every dismiss action closes only its owning surface.
- [ ] 239 Verify every cancel action leaves state unchanged.
- [ ] 240 Verify every save action reports success or failure.
- [ ] 241 Verify every disabled control explains why it is disabled.
- [ ] 242 Verify every loading control prevents duplicate submission.
- [ ] 243 Verify every failed action leaves recoverable state.
- [ ] 244 Verify every action has a keyboard path.
- [ ] 245 Verify every action is represented in the control coverage report.

## 24. Row and task actions

- [ ] 246 Verify a task name link opens the correct wiki target.
- [ ] 247 Verify a missing wiki target renders as plain text.
- [ ] 248 Verify long task names do not cover row controls.
- [ ] 249 Verify long notes do not cover the completion control.
- [ ] 250 Verify pin toggling is idempotent.
- [ ] 251 Verify pin state is announced to assistive technology.
- [ ] 252 Verify unpinning removes the matching overview entry.
- [ ] 253 Verify hiding removes the row without deleting completion data.
- [ ] 254 Verify hidden rows can be restored individually.
- [ ] 255 Verify hidden rows can be restored in bulk.
- [ ] 256 Verify undo restores the exact prior pin state.
- [ ] 257 Verify undo expires predictably.
- [ ] 258 Verify completion toggling is independent from notes.
- [ ] 259 Verify completion toggling is independent from wiki navigation.
- [ ] 260 Verify completion state persists after navigation.
- [ ] 261 Verify completion state persists after reload.
- [ ] 262 Verify completion state is profile-scoped.
- [ ] 263 Verify row controls use the current live penguin name.
- [ ] 264 Verify row controls use the current live penguin note.
- [ ] 265 Verify custom-task delete removes only the selected task.
- [ ] 266 Verify custom-task delete removes associated timer state.
- [ ] 267 Verify custom-task delete removes associated pin state.
- [ ] 268 Verify custom-task delete removes associated hidden state.
- [ ] 269 Verify community task actions remain namespaced.
- [ ] 270 Verify row actions remain usable in forced-colors mode.

## 25. Timers, cooldowns, and reset behavior

- [ ] 271 Verify every explicit timer row has a start action.
- [ ] 272 Verify every running timer has a pause action.
- [ ] 273 Verify every paused timer has a resume action.
- [ ] 274 Verify every timer has a clear action when active.
- [ ] 275 Verify timer action labels include task context where needed.
- [ ] 276 Verify timer state survives a route change.
- [ ] 277 Verify timer state survives a reload.
- [ ] 278 Verify timer state remains profile-scoped.
- [ ] 279 Verify timer state is not changed by completion toggles.
- [ ] 280 Verify timer state is not changed by column changes.
- [ ] 281 Verify ready timers announce readiness.
- [ ] 282 Verify paused timers display the paused duration.
- [ ] 283 Verify timer duration uses the selected reset timezone.
- [ ] 284 Verify timer duration handles daylight-saving transitions.
- [ ] 285 Verify timer cleanup does not remove paused timers.
- [ ] 286 Verify cooldown cleanup does not remove active timers.
- [ ] 287 Verify timer rows render explicit single-cycle durations.
- [ ] 288 Verify timer rows render farming growth durations.
- [ ] 289 Verify speedy-growth settings alter only intended durations.
- [ ] 290 Verify section countdowns use the correct cadence.
- [ ] 291 Verify rolling timers do not use daily reset text.
- [ ] 292 Verify daily reset text uses UTC by default.
- [ ] 293 Verify local reset text uses the browser timezone.
- [ ] 294 Verify reset menus confirm bulk completion changes.
- [ ] 295 Verify reset menus never silently clear timer data.

## 26. Tables, rows, columns, and responsive geometry

- [ ] 296 Verify every table has a stable unique id.
- [ ] 297 Verify every table has matching colgroup and cell structure.
- [ ] 298 Verify hidden columns remove matching cells.
- [ ] 299 Verify hidden columns preserve row identity.
- [ ] 300 Verify visible-column toggles expose pressed state.
- [ ] 301 Verify column order changes persist per profile.
- [ ] 302 Verify column widths remain within safe bounds.
- [ ] 303 Verify column widths survive reload.
- [ ] 304 Verify drag reorder has a keyboard alternative.
- [ ] 305 Verify drag reorder has a visible drop target.
- [ ] 306 Verify drag reorder has an accessible name.
- [ ] 307 Verify the first column remains readable on narrow screens.
- [ ] 308 Verify the notes column wraps long words safely.
- [ ] 309 Verify the status column remains targetable on narrow screens.
- [ ] 310 Verify penguin column layouts use their own schema.
- [ ] 311 Verify timer-child rows align with their parent table.
- [ ] 312 Verify subgroup headers span the visible column count.
- [ ] 313 Verify collapsed sections hide their owned rows only.
- [ ] 314 Verify expanded sections restore their owned rows only.
- [ ] 315 Verify table presets normalize unsafe names.
- [ ] 316 Verify duplicate preset names have defined behavior.
- [ ] 317 Verify deleting a preset cannot delete a task.
- [ ] 318 Verify resetting columns does not reset completions.
- [ ] 319 Verify no table causes horizontal document overflow.
- [ ] 320 Verify no control becomes unreachable at 200% zoom.

## 27. Navigation and resource menus

- [ ] 321 Verify every primary navigation link resolves directly.
- [ ] 322 Verify every secondary navigation link resolves directly.
- [ ] 323 Verify active navigation state follows the canonical route.
- [ ] 324 Verify legacy aliases redirect to canonical routes.
- [ ] 325 Verify the mobile navigation opens from the menu button.
- [ ] 326 Verify the mobile navigation closes from the menu button.
- [ ] 327 Verify Escape closes the mobile navigation.
- [ ] 328 Verify Escape returns focus to the mobile navigation trigger.
- [ ] 329 Verify outside click closes the mobile navigation.
- [ ] 330 Verify outside click does not activate a link accidentally.
- [ ] 331 Verify More Resources opens on RS3.
- [ ] 332 Verify More Resources opens on OSRS.
- [ ] 333 Verify More Resources uses game-specific links.
- [ ] 334 Verify More Resources has a labelled menu.
- [ ] 335 Verify external resource links use safe target attributes.
- [ ] 336 Verify resource links are visibly distinguishable.
- [ ] 337 Verify resource menu closes after navigation.
- [ ] 338 Verify resource menu closes on Escape.
- [ ] 339 Verify profile menu closes after profile selection.
- [ ] 340 Verify settings menu closes without accidental navigation.
- [ ] 341 Verify import/export opens from the navigation.
- [ ] 342 Verify each navigation trigger exposes expanded state.
- [ ] 343 Verify each navigation trigger restores focus.
- [ ] 344 Verify navigation remains usable with a keyboard only.
- [ ] 345 Verify navigation remains usable in forced-colors mode.

## 28. Profiles, settings, import, and sync

- [ ] 346 Verify default profile always exists.
- [ ] 347 Verify profile names are normalized.
- [ ] 348 Verify profile names reject unsafe separators.
- [ ] 349 Verify profile names respect length limits.
- [ ] 350 Verify creating a profile switches to it.
- [ ] 351 Verify creating a profile preserves the previous profile.
- [ ] 352 Verify switching profiles reloads completions.
- [ ] 353 Verify switching profiles reloads hidden rows.
- [ ] 354 Verify switching profiles reloads pins.
- [ ] 355 Verify switching profiles reloads columns.
- [ ] 356 Verify switching profiles reloads settings.
- [ ] 357 Verify deleting a profile selects a safe fallback.
- [ ] 358 Verify deleting default is impossible.
- [ ] 359 Verify profile deletion clears all owned keys.
- [ ] 360 Verify import previews the target profile.
- [ ] 361 Verify import previews entry counts.
- [ ] 362 Verify import rejects malformed payloads.
- [ ] 363 Verify import rejects unscoped entries.
- [ ] 364 Verify import updates the visible profile label immediately.
- [ ] 365 Verify import updates tracker rows without manual reload.
- [ ] 366 Verify export includes the selected profile only.
- [ ] 367 Verify export warns about sensitive webhook settings.
- [ ] 368 Verify settings save reports success.
- [ ] 369 Verify settings failure reports a useful message.
- [ ] 370 Verify server sync remains opt-in and recoverable.

## 29. RS3, OSRS, Ironman, and content integrity

- [ ] 371 Verify RS3 task counts match the audited source.
- [ ] 372 Verify RS3 gathering counts match the audited source.
- [ ] 373 Verify RS3 timer counts match the audited source.
- [ ] 374 Verify OSRS task counts match the audited source.
- [ ] 375 Verify OSRS Ironman counts match the audited source.
- [ ] 376 Verify every visible activity has a source URL.
- [ ] 377 Verify every visible activity has a reset cadence.
- [ ] 378 Verify every visible activity has an account-state classification.
- [ ] 379 Verify requirement text is actionable for novices.
- [ ] 380 Verify unavailable activities explain why they are unavailable.
- [ ] 381 Verify OSRS monthly content is not silently omitted.
- [ ] 382 Verify OSRS timer content is not silently omitted.
- [ ] 383 Verify Ironman-only requirements remain optional where intended.
- [ ] 384 Verify RS3 removed activities do not return through stale data.
- [ ] 385 Verify changed cadences are reflected in the row text.
- [ ] 386 Verify Soul Reaper weekly cap semantics are explicit.
- [ ] 387 Verify recurring-run rows explain their repeat behavior.
- [ ] 388 Verify explicit timer rows expose their durations.
- [ ] 389 Verify rows with no reset do not invent a reset.
- [ ] 390 Verify source links open the correct game wiki.
- [ ] 391 Verify OSRS resource links never point to RS3 pages.
- [ ] 392 Verify RS3 resource links never point to OSRS pages.
- [ ] 393 Verify content-pack tasks cannot overwrite built-in ids.
- [ ] 394 Verify community-pack provenance is shown before install.
- [ ] 395 Verify content freshness failures block release claims.

## 30. Dashboard widgets and personal workspace

- [x] 396 Verify the default widget set is novice-safe.
- [x] 397 Verify widget labels have one source of truth.
- [x] 398 Verify widget descriptions explain the decision they support.
- [x] 399 Verify advanced widgets are clearly marked.
- [x] 400 Verify hidden widgets remain hidden after reload.
- [x] 401 Verify widget order persists per profile.
- [x] 402 Verify widget reset is reversible through a clear action.
- [x] 403 Verify widget reset does not alter tracker state.
- [x] 404 Verify widget layout does not overflow on mobile.
- [x] 405 Verify widget menu closes on Escape.
- [x] 406 Verify widget menu restores focus.
- [x] 407 Verify route queue explains why each item is next.
- [ ] 408 Verify route queue indicates completion state.
- [ ] 409 Verify route queue indicates pin state.
- [ ] 410 Verify route queue indicates reset urgency.
- [ ] 411 Verify route queue exposes duration where known.
- [ ] 412 Verify requirements list deduplicates item names.
- [ ] 413 Verify requirements list identifies source tasks.
- [ ] 414 Verify reset horizon distinguishes rolling timers.
- [ ] 415 Verify reset horizon distinguishes daily resets.
- [ ] 416 Verify reset horizon distinguishes weekly resets.
- [ ] 417 Verify reset horizon distinguishes monthly resets.
- [x] 418 Verify route graph explains dependency direction.
- [ ] 419 Verify route graph remains readable when empty.
- [ ] 420 Verify content-health widgets expose data freshness.

## 31. Charts, market intelligence, and next-generation data tools

- [x] 421 Define the dashboard query contract before adding charts.
- [x] 422 Define timestamp semantics for every time series.
- [x] 423 Display a source badge on every chart.
- [x] 424 Display freshness age on every chart.
- [x] 425 Display an unavailable state for missing data.
- [x] 426 Display a stale state for old data.
- [x] 427 Display an error state for failed data loads.
- [x] 428 Display a no-history state instead of a fake trend.
- [x] 429 Add accessible text for every sparkline.
- [ ] 430 Add keyboard-readable data tables for every graph.
- [ ] 431 Add unit labels to every axis.
- [ ] 432 Add timezone labels to every time axis.
- [x] 433 Add range controls with explicit selected state.
- [ ] 434 Add a reset-range action.
- [ ] 435 Add a data-export action where supported.
- [x] 436 Define OSRS price-feed adapter boundaries.
- [x] 437 Define RS3 price-feed adapter boundaries.
- [x] 438 Verify price-feed licensing and attribution.
- [ ] 439 Verify price-feed rate-limit behavior.
- [ ] 440 Verify price-feed cache behavior.
- [ ] 441 Verify price-feed failure recovery.
- [x] 442 Verify price-feed currency and unit formatting.
- [x] 443 Verify market graphs never imply financial certainty.
- [x] 444 Add flowchart semantics for task dependencies.
- [ ] 445 Validate chart performance on low-power devices.

## 32. Visual system and responsive polish

- [ ] 446 Score every canonical route at desktop width.
- [ ] 447 Score every canonical route at tablet width.
- [ ] 448 Score every canonical route at mobile width.
- [ ] 449 Score heading hierarchy on every route.
- [ ] 450 Score line length on every route.
- [ ] 451 Score text contrast on every route.
- [ ] 452 Score control grouping on every route.
- [ ] 453 Score spacing rhythm on every route.
- [ ] 454 Score row density on every route.
- [ ] 455 Score timer readability on every route.
- [ ] 456 Score header layout with long labels.
- [ ] 457 Score header layout with long countdowns.
- [ ] 458 Score header layout with all column controls.
- [ ] 459 Score header layout with hidden columns.
- [ ] 460 Score row layout with the longest task name.
- [ ] 461 Score row layout with the longest requirement.
- [ ] 462 Score row layout with the longest note.
- [ ] 463 Score row layout with both row actions visible.
- [ ] 464 Score dashboard layout with every advanced widget.
- [ ] 465 Score drawer layout with no widgets.
- [ ] 466 Score modal layout with validation errors.
- [ ] 467 Score menu layout near the viewport edge.
- [ ] 468 Score menu layout near the viewport bottom.
- [ ] 469 Score layout at 200% text size.
- [ ] 470 Score layout with reduced motion enabled.

## 33. Accessibility, performance, and security depth

- [ ] 471 Run axe checks on every canonical route.
- [ ] 472 Run axe checks on every open drawer.
- [ ] 473 Run axe checks on every open menu.
- [ ] 474 Run axe checks on every modal state.
- [ ] 475 Verify one logical heading order per page.
- [ ] 476 Verify all form fields have labels.
- [ ] 477 Verify all dialogs have titles.
- [ ] 478 Verify all live regions are concise.
- [ ] 479 Verify all status changes are announced once.
- [ ] 480 Verify focus never enters hidden content.
- [ ] 481 Verify focus returns to the invoking control.
- [ ] 482 Verify keyboard tab order follows visual order.
- [ ] 483 Verify Escape behavior is consistent across surfaces.
- [ ] 484 Verify pointer targets meet minimum size.
- [ ] 485 Verify long tasks remain under the budget.
- [ ] 486 Verify layout shift remains under the budget.
- [ ] 487 Verify route payload remains under the budget.
- [ ] 488 Verify charts do not block first interaction.
- [x] 489 Verify external links use safe rel attributes.
- [ ] 490 Verify imported content is schema validated.
- [ ] 491 Verify imported content is size limited.
- [ ] 492 Verify profile data never leaks across profiles.
- [ ] 493 Verify error reports redact identifiers.
- [ ] 494 Verify API writes are rate limited.
- [ ] 495 Verify production headers remain enforced.

## 34. Release, evidence, and long-term maintenance

- [ ] 496 Record the exact commit under verification.
- [ ] 497 Record the exact runtime under verification.
- [ ] 498 Record the exact dependency lock state.
- [ ] 499 Record the exact browser version under verification.
- [ ] 500 Record the exact canonical routes tested.
- [ ] 501 Record the exact control inventory count.
- [ ] 502 Record the exact unit-test count.
- [ ] 503 Record the exact browser-test count.
- [ ] 504 Record the exact accessibility result.
- [ ] 505 Record the exact content-audit result.
- [ ] 506 Record the exact build result.
- [ ] 507 Record the exact deployment id.
- [ ] 508 Record the exact live deployment URL.
- [ ] 509 Run live smoke checks after every release.
- [ ] 510 Run profile API health checks after every release.
- [ ] 511 Compare live screenshots against approved references.
- [ ] 512 Check browser console errors on live routes.
- [ ] 513 Check mobile overflow on live routes.
- [ ] 514 Check direct-load behavior on live routes.
- [ ] 515 Check legacy redirects on live routes.
- [ ] 516 Confirm rollback instructions remain executable.
- [ ] 517 Confirm stale-data monitoring remains active.
- [ ] 518 Confirm source links remain reachable.
- [ ] 519 Confirm deferred dashboard items remain visible in the roadmap.
- [ ] 520 Re-run the complete 522-item checklist before claiming completion.
- [x] 521 Add an evidence-backed anomaly review for clock shifts, content changes, and automatic catch-up resets.
- [x] 522 Add a profile- and game-scoped market watchlist with opt-in local threshold evaluation and explicit non-delivery copy.
