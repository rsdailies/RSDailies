<script lang="ts">
import type { DashboardDataSource } from '@entities/dashboard/types';
import type { RoutePlanSnapshot } from '@features/tracker/services/route-planner';
import type { BoundaryTimezone } from '@shared/time/boundaries';
import { formatDurationMs } from '@shared/time/formatters';
import DataExportButton from '@shared/ui/DataExportButton.svelte';
import DataSourceBadge from '@shared/ui/DataSourceBadge.svelte';
import type { CsvRow } from '@shared/utils/csv';
import { buildResetHorizon, getHorizonPositionPercent } from '../services/reset-horizon';

let {
	snapshot,
	now,
	timezone = 'UTC',
	source = { kind: 'live-snapshot' } as DashboardDataSource,
} = $props<{
	snapshot: RoutePlanSnapshot;
	now: Date;
	timezone?: BoundaryTimezone;
	source?: DashboardDataSource;
}>();

const lanes = $derived(buildResetHorizon(snapshot, now, timezone));
const populatedCount = $derived(lanes.filter((lane) => lane.totalCount > 0).length);

function laneSummary(lane: (typeof lanes)[number]) {
	if (lane.totalCount === 0) return 'No tracked activities';
	return `${lane.openCount} open of ${lane.totalCount}; ${lane.completionRate}% complete`;
}

function resetLabel(lane: (typeof lanes)[number]) {
	if (lane.totalCount === 0) return 'No schedule';
	return lane.minutesUntilReset === 0 ? 'Due now' : formatDurationMs(lane.minutesUntilReset * 60 * 1000);
}

function resetAtLabel(lane: (typeof lanes)[number]) {
	if (lane.totalCount === 0) return 'No schedule';
	const options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };
	if (timezone === 'UTC') options.timeZone = 'UTC';
	return new Intl.DateTimeFormat(undefined, options).format(new Date(lane.resetAt));
}

const resetExportRows = $derived.by((): CsvRow[] => [
	['Clock', 'Open', 'Tracked', 'Complete (%)', 'Time remaining', 'Next reset', 'Reset timezone'],
	...lanes.map((lane) => [
		lane.label,
		lane.openCount,
		lane.totalCount,
		lane.completionRate,
		resetLabel(lane),
		resetAtLabel(lane),
		timezone,
	]),
]);
</script>

<section class="ds-horizon-widget" aria-labelledby="reset-horizon-heading">
	<div class="ds-horizon-header">
		<div>
			<p class="ds-command-eyebrow">Clock map</p>
			<h3 id="reset-horizon-heading">Reset horizon</h3>
			<p class="ds-horizon-subtitle">Separate game clocks keep rolling timers from disguising daily, weekly, and monthly work.</p>
		</div>
		<div class="ds-horizon-meta"><span>{populatedCount} active clocks · {timezone}</span><DataSourceBadge {source} compact={true} /></div>
	</div>

	<div class="ds-horizon-visual" role="img" aria-label={`Reset horizon graph showing time to next reset in ${timezone}`}>
		<div class="ds-horizon-axis" aria-label="Relative time from now to the next reset"><span>Now</span><span>Next reset (relative)</span></div>
		{#each lanes as lane (lane.id)}
			<div class:ds-horizon-lane-empty={lane.totalCount === 0} class="ds-horizon-lane">
				<div class="ds-horizon-lane-label"><strong>{lane.shortLabel}</strong><span>{lane.openCount} open</span></div>
				<div class="ds-horizon-track">
					<div class="ds-horizon-track-fill" style={`--horizon-position: ${getHorizonPositionPercent(lane, lanes, now.getTime())}%`}></div>
					<span class="ds-horizon-marker" style={`left: ${getHorizonPositionPercent(lane, lanes, now.getTime())}%`} aria-hidden="true"></span>
				</div>
				<div class="ds-horizon-lane-time"><strong>{resetLabel(lane)}</strong><span>{laneSummary(lane)}</span></div>
			</div>
		{/each}
	</div>

	<ol class="ds-horizon-list" aria-label="Reset horizon details">
		{#each lanes as lane (lane.id)}
			<li class:ds-horizon-list-empty={lane.totalCount === 0}>
				<span class="ds-horizon-list-dot" aria-hidden="true"></span>
				<div><strong>{lane.label}</strong><span>{lane.totalCount === 0 ? 'No activities in this clock' : `${lane.openCount} open · next ${resetLabel(lane)}`}</span></div>
			</li>
		{/each}
	</ol>

	<div class="ds-horizon-data-actions">
		<details class="ds-horizon-data">
			<summary>View clock data table</summary>
		<div class="ds-horizon-table-wrap">
			<table id="reset-horizon-data-table" class="ds-horizon-table">
				<caption>Reset horizon data; displayed times use the {timezone} reset timezone.</caption>
				<thead>
					<tr><th scope="col">Clock</th><th scope="col">Open</th><th scope="col">Tracked</th><th scope="col">Complete</th><th scope="col">Time remaining</th><th scope="col">Next reset</th></tr>
				</thead>
				<tbody>
					{#each lanes as lane (lane.id)}
						<tr>
							<th scope="row">{lane.label}</th>
							<td>{lane.openCount}</td>
							<td>{lane.totalCount}</td>
							<td>{lane.completionRate}%</td>
							<td>{resetLabel(lane)}</td>
							<td>{resetAtLabel(lane)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		</details>
		<DataExportButton filename="dailyscape-reset-horizon.csv" rows={resetExportRows} label="Export CSV" ariaLabel="Export reset horizon data as CSV" />
	</div>
</section>

<style>
	.ds-horizon-widget { grid-column: 1 / -1; padding: 0.85rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; background: linear-gradient(145deg, rgba(9, 15, 22, 0.72), rgba(0, 0, 0, 0.24)); }
	.ds-horizon-header, .ds-horizon-axis, .ds-horizon-lane, .ds-horizon-list li { display: flex; align-items: center; }
	.ds-horizon-header { justify-content: space-between; gap: 1rem; }
	.ds-horizon-header h3 { margin: 0; color: #f4f8fc; font-size: 1rem; }
	.ds-horizon-subtitle { margin: 0.3rem 0 0; color: var(--ds-muted); font-size: 0.78rem; }
	.ds-horizon-meta { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 0.35rem; color: #8fa1b2; font-size: 0.72rem; }
	.ds-horizon-axis { justify-content: space-between; margin: 0.8rem 0 0.3rem 6rem; color: #748a9f; font-size: 0.66rem; letter-spacing: 0.04em; text-transform: uppercase; }
	.ds-horizon-lane { gap: 0.65rem; min-height: 2.2rem; }
	.ds-horizon-lane-label { display: grid; flex: 0 0 5.35rem; gap: 0.08rem; }
	.ds-horizon-lane-label strong { color: #dcecff; font-size: 0.75rem; }
	.ds-horizon-lane-label span, .ds-horizon-lane-time span { color: #8295a7; font-size: 0.68rem; }
	.ds-horizon-track { position: relative; height: 0.45rem; flex: 1; border-radius: 999px; background: rgba(129, 164, 196, 0.14); }
	.ds-horizon-track::before { position: absolute; top: -0.15rem; bottom: -0.15rem; left: 0; width: 1px; background: rgba(255, 255, 255, 0.28); content: ''; }
	.ds-horizon-track-fill { position: absolute; inset: 0 auto 0 0; width: var(--horizon-position); border-radius: inherit; background: linear-gradient(90deg, rgba(77, 147, 222, 0.55), rgba(137, 217, 155, 0.62)); }
	.ds-horizon-marker { position: absolute; top: 50%; width: 0.7rem; height: 0.7rem; transform: translate(-50%, -50%); border: 2px solid #e9f4ff; border-radius: 50%; background: #4d93de; box-shadow: 0 0 0 3px rgba(77, 147, 222, 0.2), 0 0 14px rgba(77, 147, 222, 0.55); }
	.ds-horizon-lane-time { display: grid; flex: 0 0 8.5rem; gap: 0.08rem; text-align: right; }
	.ds-horizon-lane-time strong { color: #f1f6fb; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
	.ds-horizon-lane-empty { opacity: 0.55; }
	.ds-horizon-lane-empty .ds-horizon-marker { background: #718294; box-shadow: none; }
	.ds-horizon-list { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.5rem; margin: 0.85rem 0 0; padding: 0.7rem 0 0; border-top: 1px solid rgba(255, 255, 255, 0.07); list-style: none; }
	.ds-horizon-list li { gap: 0.45rem; min-width: 0; }
	.ds-horizon-list-dot { width: 0.45rem; height: 0.45rem; flex: 0 0 auto; border-radius: 50%; background: #89d99b; box-shadow: 0 0 0 3px rgba(137, 217, 155, 0.12); }
	.ds-horizon-list div { display: grid; min-width: 0; gap: 0.08rem; }
	.ds-horizon-list strong { overflow: hidden; color: #dcecff; font-size: 0.72rem; text-overflow: ellipsis; white-space: nowrap; }
	.ds-horizon-list span { overflow: hidden; color: #8295a7; font-size: 0.66rem; text-overflow: ellipsis; white-space: nowrap; }
	.ds-horizon-list-empty .ds-horizon-list-dot { background: #718294; box-shadow: none; }
	.ds-horizon-data { margin-top: 0.7rem; color: #bdd7ed; font-size: 0.74rem; }
	.ds-horizon-data-actions { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; margin-top: 0.7rem; }
	.ds-horizon-data-actions .ds-horizon-data { margin-top: 0; }
	.ds-horizon-data summary { width: fit-content; cursor: pointer; }
	.ds-horizon-table-wrap { overflow-x: auto; margin-top: 0.45rem; }
	.ds-horizon-table { width: 100%; border-collapse: collapse; color: #bdcad5; font-size: 0.69rem; }
	.ds-horizon-table caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
	.ds-horizon-table th, .ds-horizon-table td { padding: 0.35rem 0.45rem; border-top: 1px solid rgba(255, 255, 255, 0.07); text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
	.ds-horizon-table th:first-child { text-align: left; }
	@media (max-width: 720px) { .ds-horizon-list { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 520px) { .ds-horizon-data-actions { align-items: stretch; flex-direction: column; } }
	@media (max-width: 520px) { .ds-horizon-header { align-items: flex-start; flex-direction: column; gap: 0.35rem; } .ds-horizon-axis { margin-left: 4.7rem; } .ds-horizon-lane { gap: 0.4rem; } .ds-horizon-lane-label { flex-basis: 4.3rem; } .ds-horizon-lane-time { flex-basis: 5.5rem; } .ds-horizon-lane-time span { display: none; } }
</style>
