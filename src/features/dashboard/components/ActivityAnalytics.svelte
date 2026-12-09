<script lang="ts">
import DataExportButton from '@shared/ui/DataExportButton.svelte';
import DataSourceBadge from '@shared/ui/DataSourceBadge.svelte';
import type { CsvRow } from '@shared/utils/csv';
import type { DashboardHistoryWindow, DashboardQueryMap } from '../services/dashboard-query';

let { queries } = $props<{ queries: DashboardQueryMap }>();

const windowOptions: readonly DashboardHistoryWindow[] = [7, 30, 90];
let selectedWindow = $state<DashboardHistoryWindow>(30);
const selected = $derived(queries[selectedWindow]);
const chart = $derived.by(() => {
	const values = selected.history.map((bucket) => bucket.completed);
	const width = 640;
	const height = 150;
	const top = 14;
	const bottom = 126;
	const max = Math.max(1, ...values);
	const points = values
		.map((value, index) => {
			const x = (index / Math.max(1, values.length - 1)) * width;
			const y = bottom - (value / max) * (bottom - top);
			return `${x.toFixed(1)},${y.toFixed(1)}`;
		})
		.join(' ');
	return { max, points, width, height, top, bottom };
});

function formatDate(value: string) {
	return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`));
}

function percent(value: number, total: number) {
	return total > 0 ? Math.round((value / total) * 100) : 0;
}

const activityExportRows = $derived.by((): CsvRow[] => [
	['Date', 'Completed events', 'Timer starts', 'Resets', 'Window (days)', 'Date interpretation'],
	...selected.history.map((bucket) => [
		bucket.date,
		bucket.completed,
		bucket.timerStarts,
		bucket.resets,
		selectedWindow,
		'Browser local calendar date',
	]),
]);
</script>

<section class="ds-analytics-widget" aria-labelledby="activity-analytics-heading">
	<div class="ds-analytics-header">
		<div>
			<p class="ds-command-eyebrow">Measured routine</p>
			<h3 id="activity-analytics-heading">Activity analytics</h3>
			<p class="ds-analytics-subtitle">See recorded behavior over time without turning current state into a fake trend.</p>
		</div>
		<div class="ds-analytics-controls" role="group" aria-label="Analytics time window">
			{#each windowOptions as window}
				<button
				type="button"
				class:ds-analytics-window-active={selectedWindow === window}
				aria-pressed={selectedWindow === window}
				aria-label={`Show the last ${window} days`}
				title={`Show the last ${window} days`}
				onclick={() => (selectedWindow = window)}
				>{window}d</button
			>
			{/each}
		</div>
	</div>

	<div class="ds-analytics-meta">
		<span>{selectedWindow}-day window</span>
		<DataSourceBadge source={selected.historySource} compact={true} />
	</div>

	{#if selected.analytics.hasHistory}
		<div class="ds-analytics-metrics" aria-label="Activity analytics summary">
			<article>
				<span>Completion share</span>
				<strong>{selected.analytics.recordedCompletionShare === null ? 'Not enough data' : `${selected.analytics.recordedCompletionShare}%`}</strong>
				<small>{selected.analytics.completedEvents} complete / {selected.analytics.incompleteEvents} undone</small>
			</article>
			<article>
				<span>Completed events</span>
				<strong>{selected.analytics.completedEvents}</strong>
				<small>in this window</small>
			</article>
			<article>
				<span>Active days</span>
				<strong>{selected.analytics.activeDays}</strong>
				<small>with recorded activity</small>
			</article>
			<article>
				<span>Timer starts</span>
				<strong>{selected.analytics.timerStarts}</strong>
				<small>in this window</small>
			</article>
		</div>

		<figure class="ds-analytics-chart" aria-labelledby="completion-activity-heading">
			<div class="ds-analytics-chart-heading">
				<div>
					<h4 id="completion-activity-heading">Completed activity by day</h4>
					<p>Each point is a locally recorded completion event.</p>
				</div>
				<div class="ds-analytics-chart-actions"><span>Peak: {chart.max} events/day</span><DataExportButton filename={`dailyscape-activity-${selectedWindow}d.csv`} rows={activityExportRows} label="Export CSV" ariaLabel={`Export ${selectedWindow}-day activity data as CSV`} /></div>
			</div>
			<svg viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label={`${selectedWindow}-day completed activity chart; peak ${chart.max} events in one day`} preserveAspectRatio="none">
				<line x1="0" y1={chart.bottom} x2={chart.width} y2={chart.bottom} />
				<line x1="0" y1={chart.top} x2={chart.width} y2={chart.top} />
				<polyline points={chart.points} />
			</svg>
			<figcaption>
				<span>{formatDate(selected.history[0].date)} · local date</span>
				<span>{formatDate(selected.history.at(-1)?.date || selected.history[0].date)}</span>
			</figcaption>
		</figure>

		<details class="ds-analytics-table-details">
			<summary>View daily data table</summary>
			<div class="ds-analytics-table-wrap">
				<table class="ds-analytics-table">
					<caption>{selectedWindow}-day local activity history</caption>
					<thead><tr><th scope="col">Date</th><th scope="col">Completed</th><th scope="col">Timer starts</th><th scope="col">Resets</th></tr></thead>
					<tbody>
						{#each selected.history as bucket (bucket.date)}
							<tr><th scope="row">{formatDate(bucket.date)}</th><td>{bucket.completed}</td><td>{bucket.timerStarts}</td><td>{bucket.resets}</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</details>
	{:else}
		<div class="ds-analytics-empty" role="status">
			<strong>No local activity history in this window.</strong>
			<p>Complete a task, undo one, start a timer, or run a reset to build a real trend. Current tracker state is not presented as history.</p>
		</div>
	{/if}

	<section class="ds-reset-load" aria-labelledby="reset-load-heading">
		<div class="ds-reset-load-heading">
			<div>
				<h4 id="reset-load-heading">Open work by reset cadence</h4>
				<p>Current tracker state grouped by the clock that governs it.</p>
			</div>
			<DataSourceBadge source={selected.snapshotSource} compact={true} />
		</div>
		<div class="ds-reset-load-bars" role="img" aria-label="Open work grouped by rolling, daily, weekly, monthly, and mixed reset cadence">
			{#each selected.analytics.cadenceLoad as cadence (cadence.id)}
				<div class="ds-reset-load-row">
					<div class="ds-reset-load-label"><strong>{cadence.label}</strong><span>{cadence.openCount} open / {cadence.totalCount}</span></div>
					<div class="ds-reset-load-track"><span style={`--load-width: ${percent(cadence.openCount, Math.max(1, cadence.totalCount))}%`}></span></div>
				</div>
			{/each}
		</div>
		<table class="ds-reset-load-table">
			<caption>Current reset-load data</caption>
			<thead><tr><th scope="col">Cadence</th><th scope="col">Open</th><th scope="col">Tracked</th></tr></thead>
			<tbody>
				{#each selected.analytics.cadenceLoad as cadence (cadence.id)}
					<tr><th scope="row">{cadence.label}</th><td>{cadence.openCount}</td><td>{cadence.totalCount}</td></tr>
				{/each}
			</tbody>
		</table>
	</section>

	<section class="ds-anomaly-review" aria-labelledby="anomaly-review-heading">
		<div class="ds-anomaly-review-heading">
			<div>
				<h4 id="anomaly-review-heading">Signal review</h4>
				<p>Evidence-based checks for timing, content freshness, and automatic reset catch-up.</p>
			</div>
			<span>{selected.analytics.anomalies.length} signal{selected.analytics.anomalies.length === 1 ? '' : 's'}</span>
		</div>
		<ul class="ds-anomaly-list" aria-label="Dashboard anomaly signals">
			{#each selected.analytics.anomalies as anomaly (anomaly.id)}
				<li class:ds-anomaly-warning={anomaly.severity === 'warning'} class="ds-anomaly-item">
					<div class="ds-anomaly-item-heading">
						<strong>{anomaly.title}</strong>
						<span>{anomaly.severity === 'warning' ? 'Review' : 'Info'}</span>
					</div>
					<p>{anomaly.summary}</p>
					<small>{anomaly.evidence}</small>
				</li>
			{/each}
		</ul>
	</section>
</section>

<style>
	.ds-analytics-widget { grid-column: 1 / -1; min-width: 0; scroll-margin-top: 5rem; padding: 0.85rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; background: linear-gradient(145deg, rgba(9, 15, 22, 0.78), rgba(0, 0, 0, 0.25)); }
	.ds-analytics-header, .ds-analytics-chart-heading, .ds-reset-load-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
	.ds-analytics-header h3, .ds-analytics-chart-heading h4, .ds-reset-load-heading h4 { margin: 0; color: #f4f8fc; font-size: 1rem; }
	.ds-analytics-subtitle, .ds-analytics-chart-heading p, .ds-reset-load-heading p { margin: 0.3rem 0 0; color: var(--ds-muted); font-size: 0.78rem; }
	.ds-analytics-controls { display: inline-flex; flex: 0 0 auto; gap: 0.25rem; padding: 0.2rem; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 6px; background: rgba(0, 0, 0, 0.24); }
	.ds-analytics-controls button { min-width: 2.4rem; min-height: 2rem; padding: 0.2rem 0.4rem; border: 1px solid transparent; border-radius: 4px; background: transparent; color: #b7c5d2; cursor: pointer; font: inherit; font-size: 0.72rem; font-weight: 700; }
	.ds-analytics-controls button:hover, .ds-analytics-controls button:focus-visible { border-color: rgba(112, 164, 214, 0.5); color: #fff; }
	.ds-analytics-controls .ds-analytics-window-active { border-color: rgba(112, 164, 214, 0.6); background: rgba(64, 131, 202, 0.28); color: #edf6ff; }
	.ds-analytics-meta { display: flex; align-items: center; justify-content: flex-end; gap: 0.45rem; margin-top: 0.65rem; color: #8fa1b2; font-size: 0.72rem; }
	.ds-analytics-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.5rem; margin-top: 0.75rem; }
	.ds-analytics-metrics article { display: grid; gap: 0.12rem; min-width: 0; padding: 0.6rem 0.65rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 6px; background: rgba(255, 255, 255, 0.035); }
	.ds-analytics-metrics span { overflow: hidden; color: #aebdcb; font-size: 0.68rem; font-weight: 700; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
	.ds-analytics-metrics strong { color: #f3f7fb; font-size: 1.05rem; }
	.ds-analytics-metrics small { color: var(--ds-muted); font-size: 0.68rem; }
	.ds-analytics-chart { margin: 0.75rem 0 0; padding: 0.7rem; border: 1px solid rgba(120, 165, 207, 0.14); border-radius: 7px; background: radial-gradient(circle at 50% 50%, rgba(64, 131, 202, 0.08), transparent 65%); }
	.ds-analytics-chart-heading > span { color: #8fa1b2; font-size: 0.7rem; font-variant-numeric: tabular-nums; }
	.ds-analytics-chart-actions, .ds-market-chart-actions { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 0.45rem; }
	.ds-analytics-chart-actions > span { color: #8fa1b2; font-size: 0.7rem; font-variant-numeric: tabular-nums; }
	.ds-analytics-chart svg { display: block; width: 100%; height: 10rem; margin-top: 0.6rem; overflow: visible; }
	.ds-analytics-chart line { stroke: rgba(146, 173, 199, 0.2); stroke-dasharray: 4 4; stroke-width: 1; }
	.ds-analytics-chart polyline { fill: none; stroke: #79d18e; stroke-linecap: round; stroke-linejoin: round; stroke-width: 3; vector-effect: non-scaling-stroke; }
	.ds-analytics-chart figcaption { display: flex; justify-content: space-between; margin-top: 0.25rem; color: #8295a7; font-size: 0.68rem; }
	.ds-analytics-table-details { margin-top: 0.6rem; color: #b9d8f4; font-size: 0.75rem; }
	.ds-analytics-table-details summary { width: fit-content; cursor: pointer; }
	.ds-analytics-table-wrap { overflow-x: auto; margin-top: 0.45rem; }
	.ds-analytics-table, .ds-reset-load-table { width: 100%; border-collapse: collapse; color: #bdcad5; font-size: 0.7rem; }
	.ds-analytics-table caption, .ds-reset-load-table caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
	.ds-analytics-table th, .ds-analytics-table td, .ds-reset-load-table th, .ds-reset-load-table td { padding: 0.35rem 0.45rem; border-top: 1px solid rgba(255, 255, 255, 0.07); text-align: right; font-variant-numeric: tabular-nums; }
	.ds-analytics-table th:first-child, .ds-reset-load-table th:first-child { text-align: left; }
	.ds-analytics-empty { display: grid; gap: 0.2rem; margin-top: 0.75rem; padding: 0.75rem; border: 1px dashed rgba(137, 217, 155, 0.3); border-radius: 6px; background: rgba(137, 217, 155, 0.045); color: #b9e8c2; }
	.ds-analytics-empty p { margin: 0; color: #9fb9a5; font-size: 0.75rem; }
	.ds-reset-load { margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid rgba(255, 255, 255, 0.08); }
	.ds-reset-load-bars { display: grid; gap: 0.55rem; margin-top: 0.65rem; }
	.ds-reset-load-row { display: grid; grid-template-columns: minmax(9rem, 0.42fr) minmax(0, 1fr); align-items: center; gap: 0.7rem; }
	.ds-reset-load-label { display: flex; justify-content: space-between; gap: 0.5rem; min-width: 0; }
	.ds-reset-load-label strong { overflow: hidden; color: #dcecff; font-size: 0.72rem; text-overflow: ellipsis; white-space: nowrap; }
	.ds-reset-load-label span { flex: 0 0 auto; color: #8295a7; font-size: 0.68rem; font-variant-numeric: tabular-nums; }
	.ds-reset-load-track { position: relative; height: 0.55rem; overflow: hidden; border-radius: 999px; background: rgba(129, 164, 196, 0.14); }
	.ds-reset-load-track span { display: block; width: var(--load-width); height: 100%; border-radius: inherit; background: linear-gradient(90deg, rgba(77, 147, 222, 0.75), rgba(137, 217, 155, 0.8)); }
	.ds-reset-load-table { margin-top: 0.7rem; }
	.ds-anomaly-review { margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid rgba(255, 255, 255, 0.08); }
	.ds-anomaly-review-heading, .ds-anomaly-item-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; }
	.ds-anomaly-review-heading h4 { margin: 0; color: #f4f8fc; font-size: 0.92rem; }
	.ds-anomaly-review-heading p { margin: 0.3rem 0 0; color: var(--ds-muted); font-size: 0.75rem; }
	.ds-anomaly-review-heading > span { flex: 0 0 auto; color: #8295a7; font-size: 0.7rem; }
	.ds-anomaly-list { display: grid; gap: 0.45rem; margin: 0.65rem 0 0; padding: 0; list-style: none; }
	.ds-anomaly-item { padding: 0.6rem 0.65rem; border: 1px solid rgba(137, 217, 155, 0.22); border-radius: 6px; background: rgba(137, 217, 155, 0.045); }
	.ds-anomaly-item.ds-anomaly-warning { border-color: rgba(240, 173, 78, 0.38); background: rgba(240, 173, 78, 0.08); }
	.ds-anomaly-item-heading strong { color: #d9f3df; font-size: 0.76rem; }
	.ds-anomaly-warning .ds-anomaly-item-heading strong { color: #ffe2ae; }
	.ds-anomaly-item-heading span { flex: 0 0 auto; color: #9ccaa5; font-size: 0.65rem; font-weight: 800; text-transform: uppercase; }
	.ds-anomaly-warning .ds-anomaly-item-heading span { color: #ffc86e; }
	.ds-anomaly-item p { margin: 0.25rem 0 0; color: #b8cdbd; font-size: 0.73rem; line-height: 1.4; }
	.ds-anomaly-warning .ds-anomaly-item p { color: #e5cda5; }
	.ds-anomaly-item small { display: block; margin-top: 0.28rem; color: #829b88; font-size: 0.67rem; }
	.ds-anomaly-warning .ds-anomaly-item small { color: #b9a27a; }
	@media (max-width: 720px) { .ds-analytics-header { align-items: stretch; flex-direction: column; gap: 0.55rem; } .ds-analytics-controls { align-self: flex-start; } .ds-analytics-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 520px) { .ds-analytics-widget { padding: 0.7rem; } .ds-reset-load-row { grid-template-columns: 1fr; gap: 0.25rem; } .ds-reset-load-label { justify-content: flex-start; } .ds-reset-load-label span { margin-left: auto; } .ds-analytics-chart svg { height: 8rem; } }
</style>
