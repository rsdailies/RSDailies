<script lang="ts">
import type { ContentDiffEntry } from '@entities/content/content-diff';
import type { TrackerSection } from '@entities/task/types';
import ActivityAnalytics from '@features/dashboard/components/ActivityAnalytics.svelte';
import DashboardLayoutMenu from '@features/dashboard/components/DashboardLayoutMenu.svelte';
import MarketIntelligence from '@features/dashboard/components/MarketIntelligence.svelte';
import ResetHorizon from '@features/dashboard/components/ResetHorizon.svelte';
import RouteGraph from '@features/dashboard/components/RouteGraph.svelte';
import {
	DEFAULT_DASHBOARD_LAYOUT,
	type DashboardLayout,
	type DashboardPresetId,
	type DashboardWidgetId,
	applyDashboardPreset,
	moveDashboardWidget,
	normalizeDashboardLayout,
	resetDashboardLayout,
	toggleDashboardWidget,
} from '@features/dashboard/dashboard-layout';
import {
	DASHBOARD_HISTORY_WINDOWS,
	type DashboardQueryMap,
	queryDashboard,
} from '@features/dashboard/services/dashboard-query';
import { settingsStore } from '@features/settings';
import { getTimers } from '@features/timers/services/timer-runtime';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { listActivityEvents } from '@shared/observability/activity-events';
import { StorageKeyBuilder } from '@shared/storage/keys-builder';
import { load, save } from '@shared/storage/storage-service';
import { clockDiagnosticsStore } from '@shared/time/clock-diagnostics-store';
import { formatDurationMs } from '@shared/time/formatters';
import { timeStore } from '@shared/time/time-store';
import AppSparkline from '@shared/ui/AppSparkline.svelte';
import { type RoutePlanItem, buildRoutePlan, getPlanRequirements } from '../services/route-planner';

type SectionEntry = { data: TrackerSection };

let {
	sections = [] as SectionEntry[],
	allSections = [] as SectionEntry[],
	contentDiff = [] as ContentDiffEntry[],
	game = 'rs3',
} = $props<{
	sections?: SectionEntry[];
	allSections?: SectionEntry[];
	contentDiff?: ContentDiffEntry[];
	game?: string;
}>();

let requirementChecks = $state<Record<string, boolean>>(
	load<Record<string, boolean>>(StorageKeyBuilder.dashboardRequirements(), {}),
);
let widgetLayout = $state<DashboardLayout>(
	normalizeDashboardLayout(load(StorageKeyBuilder.dashboardLayout(), DEFAULT_DASHBOARD_LAYOUT)),
);
const now = $derived($timeStore);
const clockSignal = $derived($clockDiagnosticsStore);
// Keep actionable dashboard data scoped to the page currently open. The full
// section set remains available to the content-health widget below, but it
// must not leak actions from other pages into this route queue.
const sectionModels = $derived(sections.map((entry) => entry.data));
const snapshot = $derived.by(() =>
	buildRoutePlan(
		sectionModels,
		{
			completed: tracker.completed,
			pins: tracker.overviewPins,
			timers: getTimers({ load }),
		},
		{ now: new Date(now), timezone: settingsStore.value.resetTimezone },
	),
);
const dashboardQueries = $derived.by(() => {
	const activityEvents = listActivityEvents();
	const querySnapshot = {
		totalCount: snapshot.totalCount,
		activeCount: snapshot.activeItems.length,
		readyCount: snapshot.readyCount,
		completedCount: snapshot.completedCount,
		items: snapshot.items.map((item) => ({ resetFrequency: item.resetFrequency, completed: item.completed })),
	};
	return Object.fromEntries(
		DASHBOARD_HISTORY_WINDOWS.map((days) => [
			days,
			queryDashboard(querySnapshot, activityEvents, {
				now: new Date(now),
				days,
				clock: clockSignal,
				contentChangeCount: contentDiff.length,
			}),
		]),
	) as DashboardQueryMap;
});
const dashboardQuery = $derived(dashboardQueries[30]);
const requirements = $derived(getPlanRequirements(snapshot));
const contentStatus = $derived(contentDiff.length === 0 ? 'Verified' : `${contentDiff.length} changed`);
const planItems = $derived(
	snapshot.selectedItems.length > 0 ? snapshot.selectedItems.slice(0, 6) : snapshot.activeItems.slice(0, 6),
);

function requirementKey(kind: string, label: string) {
	return `${kind}:${label}`;
}

function toggleRequirement(key: string) {
	requirementChecks[key] = !requirementChecks[key];
	save(StorageKeyBuilder.dashboardRequirements(), requirementChecks);
}

function persistLayout(next: DashboardLayout) {
	widgetLayout = next;
	save(StorageKeyBuilder.dashboardLayout(), next);
}

function toggleWidget(id: DashboardWidgetId) {
	persistLayout(toggleDashboardWidget(widgetLayout, id));
}

function moveWidget(id: DashboardWidgetId, direction: -1 | 1) {
	persistLayout(moveDashboardWidget(widgetLayout, id, direction));
}

function resetLayout() {
	persistLayout(resetDashboardLayout());
}

function applyPreset(id: DashboardPresetId) {
	persistLayout(applyDashboardPreset(id));
}

function urgencyLabel(item: RoutePlanItem) {
	if (item.timerState === 'ready') return 'Ready now';
	if (item.timerState === 'paused') return 'Paused';
	if (item.minutesUntilReset <= 0) return 'Due now';
	return formatDurationMs(item.minutesUntilReset * 60 * 1000);
}

function whyNext(item: RoutePlanItem) {
	if (item.timerState === 'ready') return 'Timer ready';
	if (item.pinned) return 'Pinned by you';
	if (item.activityTier === 'recommended') return 'Recommended';
	if (item.timerState === 'paused') return 'Paused timer';
	if (item.requirements.length > 0)
		return `${item.requirements.length} requirement${item.requirements.length === 1 ? '' : 's'}`;
	return `${item.resetFrequency} reset`;
}

function stateLabel(item: RoutePlanItem) {
	if (item.completed) return 'Complete';
	if (item.timerState === 'ready') return 'Ready now';
	if (item.timerState === 'paused') return 'Paused timer';
	if (item.timerState === 'running') return 'Timer running';
	return 'Open';
}

function durationLabel(item: RoutePlanItem) {
	return item.durationMinutes > 0 ? `${item.durationMinutes} min loop` : '';
}
</script>

<section
	class="ds-command-center"
	aria-labelledby="command-center-heading"
	data-game={game}
>
	<div class="ds-command-center-header">
		<div>
			<p class="ds-command-eyebrow">Live profile command center</p>
			<h2 id="command-center-heading">Next best run</h2>
			<p class="ds-command-subtitle">A reset-aware route across your current tasks and explicit timers.</p>
		</div>
		<div class="ds-command-header-tools">
			<DashboardLayoutMenu
				layout={widgetLayout}
				onToggle={toggleWidget}
				onMove={moveWidget}
				onReset={resetLayout}
				onPreset={applyPreset}
			/>
			<div class="ds-command-signal" aria-label={`${dashboardQuery.completionRate}% of tracked activities complete`}>
				<AppSparkline
					values={dashboardQuery.sparklineValues}
					label={dashboardQuery.hasHistory ? '30-day completion history' : 'Current activity snapshot'}
					source={dashboardQuery.historySource}
				/>
				<span><strong>{dashboardQuery.completionRate}%</strong><small>{dashboardQuery.hasHistory ? '30d complete' : 'snapshot'}</small></span>
			</div>
		</div>
		<details class="ds-command-guide">
			<summary>How to use this page</summary>
			<ul>
				<li>Use the checkbox at the far right to mark a task complete.</li>
				<li>Use Pin to keep an important task in your Overview.</li>
				<li>Timed rows have an explicit Start timer button; Pause and Clear appear after starting.</li>
				<li>Use Customize only when you want extra charts or dashboard widgets.</li>
			</ul>
		</details>
	</div>

	<div class="ds-command-kpis" aria-label="Run summary">
		<div class="ds-command-kpi"><span>Open queue</span><strong>{snapshot.activeItems.length}</strong><small>activities</small></div>
		<div class="ds-command-kpi ds-command-kpi-ready"><span>Ready now</span><strong>{snapshot.readyCount}</strong><small>timers</small></div>
		<div class="ds-command-kpi"><span>Requirements</span><strong>{snapshot.requirementCount}</strong><small>to stage</small></div>
		<div class="ds-command-kpi"><span>Reset window</span><strong>{planItems[0] ? urgencyLabel(planItems[0]) : 'Clear'}</strong><small>next priority</small></div>
	</div>

	<div class="ds-command-grid">
		{#each widgetLayout.order as widgetId (widgetId)}
		{#if widgetId === 'route' && widgetLayout.visible.route}
		<section class="ds-command-card ds-route-card" aria-labelledby="route-queue-heading">
			<div class="ds-card-heading">
				<div><p class="ds-command-eyebrow">Priority queue</p><h3 id="route-queue-heading">{snapshot.selectedItems.length > 0 ? 'Pinned route' : 'Recommended route'}</h3></div>
				<span class="ds-card-meta">{planItems.length} stops</span>
			</div>
			{#if planItems.length > 0}
				<ol class="ds-route-list">
					{#each planItems as item, index (item.key)}
						<li class="ds-route-item" data-section-id={item.sectionId} data-route-task-id={item.taskId} data-task-state={stateLabel(item)}>
							<span class="ds-route-rank" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
							<div class="ds-route-copy">
								<strong>{item.name}</strong>
								<span>{item.sectionLabel} · {stateLabel(item)} · {urgencyLabel(item)}</span>
								<small>Why next: {whyNext(item)}{durationLabel(item) ? ` · ${durationLabel(item)}` : ''}</small>
							</div>
							<div class="ds-route-actions">
								<button type="button" class="ds-route-action" aria-label={`${item.completed ? 'Mark incomplete' : 'Mark complete'}: ${item.name}`} title={`${item.completed ? 'Mark incomplete' : 'Mark complete'}: ${item.name}`} onclick={() => tracker.toggleComplete(item.sectionId, item.taskId, item.name)}>{item.completed ? 'Undo' : 'Done'}</button>
								<button type="button" class="ds-route-action ds-route-action-muted" aria-label={`${item.pinned ? 'Unpin from overview' : 'Pin to overview'}: ${item.name}`} title={`${item.pinned ? 'Unpin from overview' : 'Pin to overview'}: ${item.name}`} onclick={() => tracker.togglePin(item.sectionId, item.taskId, item.name)}>{item.pinned ? 'Pinned' : 'Pin'}</button>
							</div>
						</li>
					{/each}
				</ol>
			{:else}
				<p class="ds-command-empty">Your active queue is clear. New reset windows will appear here automatically.</p>
			{/if}
		</section>
		{/if}

		{#if widgetId === 'requirements' && widgetLayout.visible.requirements}
		<section class="ds-command-card ds-requirements-card" aria-labelledby="requirements-heading">
			<div class="ds-card-heading">
				<div><p class="ds-command-eyebrow">Loadout</p><h3 id="requirements-heading">Stage requirements</h3></div>
				<span class="ds-card-meta">{requirements.length} items</span>
			</div>
			{#if requirements.length > 0}
				<ul class="ds-requirement-list">
					{#each requirements as requirement (requirement.kind + ':' + requirement.label)}
						{@const key = requirementKey(requirement.kind, requirement.label)}
						<li class:ds-requirement-done={requirementChecks[key]}>
							<label>
							<input
								type="checkbox"
								aria-label={`Stage requirement: ${requirement.label}`}
								checked={Boolean(requirementChecks[key])}
								onchange={() => toggleRequirement(key)}
							/>
								<span><strong>{requirement.label}</strong><small>{requirement.note || requirement.kind}</small></span>
							</label>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="ds-command-empty">Pin a route or use the recommended queue to generate a loadout checklist.</p>
			{/if}
		</section>
		{/if}

		{#if widgetId === 'reset-horizon' && widgetLayout.visible['reset-horizon']}
			<ResetHorizon
				snapshot={snapshot}
				now={new Date(now)}
				timezone={settingsStore.value.resetTimezone}
				source={dashboardQuery.snapshotSource}
			/>
		{/if}

		{#if widgetId === 'route-graph' && widgetLayout.visible['route-graph']}
			<RouteGraph snapshot={snapshot} source={dashboardQuery.snapshotSource} />
		{/if}

		{#if widgetId === 'activity-analytics' && widgetLayout.visible['activity-analytics']}
			<ActivityAnalytics queries={dashboardQueries} />
		{/if}

		{#if widgetId === 'market-intelligence' && widgetLayout.visible['market-intelligence']}
			<MarketIntelligence game={game === 'osrs' ? 'osrs' : 'rs3'} />
		{/if}

		{#if widgetId === 'content-health' && widgetLayout.visible['content-health']}
		<div class:ds-content-warning={contentDiff.length > 0} class="ds-content-health" role="status">
			<span class="ds-content-health-dot" aria-hidden="true"></span>
			<div><strong>Content integrity: {contentStatus}</strong><span>{contentDiff.length === 0 ? 'All loaded sections match the last audited activity baseline.' : 'Review the changed sections before publishing a content update.'}</span></div>
			{#if contentDiff.length > 0}
				<ul aria-label="Changed content sections">
					{#each contentDiff.slice(0, 4) as entry (entry.id)}<li>{entry.label} · {entry.status}</li>{/each}
				</ul>
			{/if}
		</div>
		{/if}
		{/each}
	</div>
</section>

<style>
	.ds-command-center {
		margin: 1rem 0 1.15rem;
		padding: 1rem;
		border: 1px solid color-mix(in srgb, var(--ds-link-hover) 30%, var(--ds-panel-border));
		border-radius: 10px;
		background:
			radial-gradient(circle at 96% 0%, rgba(64, 131, 202, 0.14), transparent 34%),
			linear-gradient(145deg, rgba(19, 27, 35, 0.98), rgba(12, 15, 19, 0.98));
		box-shadow: 0 18px 36px rgba(0, 0, 0, 0.2);
	}

	.ds-command-center-header,
	.ds-card-heading,
	.ds-command-signal,
	.ds-route-item,
	.ds-route-actions,
	.ds-requirement-list label {
		display: flex;
		align-items: center;
	}

	.ds-command-header-tools { display: flex; align-items: center; gap: 0.6rem; }

	.ds-command-center-header,
	.ds-card-heading {
		justify-content: space-between;
		gap: 1rem;
	}

	.ds-command-eyebrow {
		margin: 0 0 0.2rem;
		color: #8fbce9;
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.ds-command-center h2,
	.ds-command-center h3 {
		margin: 0;
		color: #f4f8fc;
	}

	.ds-command-center h2 { font-size: 1.35rem; }
	.ds-command-center h3 { font-size: 1rem; }
	.ds-command-subtitle,
	.ds-command-empty {
		margin: 0.35rem 0 0;
		color: var(--ds-muted);
		font-size: 0.86rem;
	}

	.ds-command-guide {
		max-width: 42rem;
		margin-top: 0.55rem;
		color: #b8c7d5;
		font-size: 0.78rem;
	}

	.ds-command-guide summary {
		width: fit-content;
		color: #c9ddf0;
		cursor: pointer;
	}

	.ds-command-guide ul {
		display: grid;
		gap: 0.2rem;
		margin: 0.45rem 0 0;
		padding-left: 1.1rem;
	}

	.ds-command-signal {
		gap: 0.55rem;
		color: #dcecff;
	}

	.ds-command-signal span { display: grid; gap: 0.05rem; text-align: right; }
	.ds-command-signal strong { font-size: 1.15rem; }
	.ds-command-signal small,
	.ds-command-kpi small,
	.ds-requirement-list small { color: var(--ds-muted); font-size: 0.72rem; }

	.ds-command-kpis {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.55rem;
		margin: 1rem 0;
	}

	.ds-command-kpi {
		display: grid;
		gap: 0.12rem;
		padding: 0.65rem 0.75rem;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 7px;
		background: rgba(255, 255, 255, 0.035);
	}

	.ds-command-kpi span { color: #aebdcb; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
	.ds-command-kpi strong { color: #f3f7fb; font-size: 1.1rem; }
	.ds-command-kpi-ready { border-color: rgba(137, 217, 155, 0.3); }
	.ds-command-kpi-ready strong { color: #89d99b; }

	.ds-command-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.45fr) minmax(260px, 0.85fr);
		gap: 0.75rem;
		align-items: start;
	}

	.ds-command-card {
		min-width: 0;
		padding: 0.8rem;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 8px;
		background: rgba(0, 0, 0, 0.2);
	}

	.ds-card-meta { color: #8fa1b2; font-size: 0.75rem; }
	.ds-route-list,
	.ds-requirement-list { display: grid; gap: 0.4rem; margin: 0.75rem 0 0; padding: 0; list-style: none; }

	.ds-route-item {
		gap: 0.65rem;
		min-width: 0;
		padding: 0.45rem 0;
		border-top: 1px solid rgba(255, 255, 255, 0.065);
	}

	.ds-route-item:first-child { border-top: 0; }
	.ds-route-rank { width: 1.7rem; color: #6f9ecc; font-size: 0.72rem; font-variant-numeric: tabular-nums; }
	.ds-route-copy { display: grid; flex: 1; min-width: 0; gap: 0.12rem; }
	.ds-route-copy strong { overflow: hidden; color: #edf4fb; text-overflow: ellipsis; white-space: nowrap; }
	.ds-route-copy span { overflow: hidden; color: #91a2b2; font-size: 0.75rem; text-overflow: ellipsis; white-space: nowrap; }
	.ds-route-copy small { overflow: hidden; color: #82b9dc; font-size: 0.7rem; text-overflow: ellipsis; white-space: nowrap; }
	.ds-route-actions { gap: 0.3rem; }
	.ds-route-action { min-height: 29px; padding: 0.25rem 0.45rem; border: 1px solid rgba(112, 164, 214, 0.48); border-radius: 5px; background: rgba(64, 131, 202, 0.1); color: #d8eafa; cursor: pointer; font: inherit; font-size: 0.72rem; }
	.ds-route-action:hover,
	.ds-route-action:focus-visible { background: rgba(64, 131, 202, 0.25); color: #fff; }
	.ds-route-action-muted { border-color: rgba(255, 255, 255, 0.16); background: transparent; color: #aebdcb; }

	.ds-requirement-list li { border-top: 1px solid rgba(255, 255, 255, 0.065); }
	.ds-requirement-list li:first-child { border-top: 0; }
	.ds-requirement-list label { gap: 0.55rem; padding: 0.45rem 0; cursor: pointer; }
	.ds-requirement-list input { width: 24px; height: 24px; min-width: 24px; min-height: 24px; accent-color: var(--ds-link-hover); }
	.ds-requirement-list label span { display: grid; gap: 0.1rem; }
	.ds-requirement-done strong { color: #89d99b; text-decoration: line-through; }
	.ds-content-health { display: flex; align-items: center; gap: 0.55rem; margin-top: 0.75rem; padding: 0.55rem 0.65rem; border: 1px solid rgba(137, 217, 155, 0.22); border-radius: 6px; background: rgba(137, 217, 155, 0.045); color: #b9e8c2; font-size: 0.78rem; }
	.ds-content-health > div { display: grid; gap: 0.1rem; min-width: 0; }
	.ds-content-health > div span { color: #9fb9a5; font-size: 0.72rem; }
	.ds-content-health-dot { width: 0.55rem; height: 0.55rem; flex: 0 0 auto; border-radius: 50%; background: #79d18e; box-shadow: 0 0 0 3px rgba(121, 209, 142, 0.12); }
	.ds-content-health ul { display: flex; flex-wrap: wrap; gap: 0.3rem; margin: 0 0 0 auto; padding: 0; list-style: none; color: #ffd48e; }
	.ds-content-warning { border-color: rgba(240, 173, 78, 0.45); background: rgba(240, 173, 78, 0.08); color: #ffe2ae; }
	.ds-content-warning .ds-content-health-dot { background: #f0ad4e; box-shadow: 0 0 0 3px rgba(240, 173, 78, 0.12); }

	@media (max-width: 720px) {
		.ds-command-center-header { align-items: stretch; flex-direction: column; }
		.ds-command-header-tools { justify-content: space-between; width: 100%; }
		.ds-command-guide { margin-top: 0; }
		.ds-command-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.ds-command-grid { grid-template-columns: 1fr; }
	}

	@media (max-width: 480px) {
		.ds-command-center { padding: 0.75rem; }
		.ds-command-signal { display: none; }
		.ds-route-item { align-items: flex-start; }
		.ds-route-actions { flex-direction: column; align-items: stretch; }
	}
</style>
