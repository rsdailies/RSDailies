<script lang="ts">
import type { DashboardDataSource } from '@entities/dashboard/types';
import type { RoutePlanSnapshot } from '@features/tracker/services/route-planner';
import DataExportButton from '@shared/ui/DataExportButton.svelte';
import DataSourceBadge from '@shared/ui/DataSourceBadge.svelte';
import type { CsvRow } from '@shared/utils/csv';
import { buildRouteGraph, getRouteGraphNode } from '../services/route-graph';

let { snapshot, source = { kind: 'live-snapshot' } as DashboardDataSource } = $props<{
	snapshot: RoutePlanSnapshot;
	source?: DashboardDataSource;
}>();
const graph = $derived(buildRouteGraph(snapshot));

function nodeX(x: number) {
	return x * 7.2;
}

function nodeY(y: number) {
	return y * 2.05;
}

function requirementLabels(item: (typeof graph.items)[number]) {
	return item.requirements.length > 0
		? item.requirements.map((requirement) => requirement.label).join(', ')
		: 'None listed';
}

function routeState(item: (typeof graph.items)[number]) {
	return item.timerState === 'ready' ? 'Ready now' : 'Route activity';
}

const routeExportRows = $derived.by((): CsvRow[] => [
	['Step', 'Activity', 'Area', 'State', 'Requirements'],
	...graph.items.map((item, index) => [
		index + 1,
		item.name,
		item.sectionLabel,
		routeState(item),
		requirementLabels(item),
	]),
]);
</script>

<section class="ds-route-graph-widget" aria-labelledby="route-graph-heading">
	<div class="ds-route-graph-header">
		<div>
			<p class="ds-command-eyebrow">Dependency map</p>
			<h3 id="route-graph-heading">Run flow</h3>
			<p class="ds-route-graph-subtitle">See what starts the route, what is next, and which requirements gate the run.</p>
		</div>
		<div class="ds-horizon-meta"><span>{graph.items.length} mapped stops</span><DataSourceBadge {source} compact={true} /></div>
	</div>

	<div class="ds-route-graph-canvas" role="img" aria-label="Route flowchart from the start of the run through activities and requirements">
		<svg viewBox="0 0 720 190" aria-hidden="true" focusable="false">
			<defs>
				<marker id="ds-route-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="#6d9dcc" /></marker>
			</defs>
			{#each graph.edges as edge (edge.from + edge.to)}
				{@const from = getRouteGraphNode(graph, edge.from)}
				{@const to = getRouteGraphNode(graph, edge.to)}
				{#if from && to}
					<line x1={nodeX(from.x) + 55} y1={nodeY(from.y)} x2={nodeX(to.x) - 55} y2={nodeY(to.y)} marker-end="url(#ds-route-arrow)" />
				{/if}
			{/each}
			{#each graph.nodes as node (node.id)}
				<g class={`ds-route-node ds-route-node-${node.kind}`} transform={`translate(${nodeX(node.x)}, ${nodeY(node.y)})`}>
					<rect x="-55" y="-18" width="110" height="36" rx="7" />
					<text class="ds-route-node-label" text-anchor="middle" x="0" y="-1">{node.label}</text>
					<text class="ds-route-node-meta" text-anchor="middle" x="0" y="11">{node.meta}</text>
				</g>
			{/each}
		</svg>
	</div>

	<ol class="ds-route-graph-fallback" aria-label="Run flow steps">
		{#each graph.items as item, index (item.key)}
			<li><span>{index + 1}</span><div><strong>{item.name}</strong><small>{item.sectionLabel} · {item.timerState === 'ready' ? 'Ready now' : 'Route activity'}</small></div></li>
		{/each}
		{#if graph.items.length === 0}<li class="ds-route-graph-empty">No open activities are available to map.</li>{/if}
	</ol>

	<div class="ds-route-graph-data-actions">
		<details class="ds-route-graph-data">
			<summary>View route data table</summary>
		<div class="ds-route-graph-table-wrap">
			<table id="route-graph-data-table" class="ds-route-graph-table">
				<caption>Keyboard-readable run flow data</caption>
				<thead><tr><th scope="col">Step</th><th scope="col">Activity</th><th scope="col">Area</th><th scope="col">State</th><th scope="col">Requirements</th></tr></thead>
				<tbody>
					{#each graph.items as item, index (item.key)}
						<tr>
							<td>{index + 1}</td>
							<th scope="row">{item.name}</th>
							<td>{item.sectionLabel}</td>
							<td>{routeState(item)}</td>
							<td>{requirementLabels(item)}</td>
						</tr>
					{:else}
						<tr><td colspan="5">No open activities are available to map.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		</details>
		<DataExportButton filename="dailyscape-run-flow.csv" rows={routeExportRows} label="Export CSV" ariaLabel="Export run flow data as CSV" />
	</div>
</section>

<style>
	.ds-route-graph-widget { grid-column: 1 / -1; padding: 0.85rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; background: rgba(0, 0, 0, 0.2); }
	.ds-route-graph-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
	.ds-route-graph-header h3 { margin: 0; color: #f4f8fc; font-size: 1rem; }
	.ds-route-graph-subtitle { margin: 0.3rem 0 0; color: var(--ds-muted); font-size: 0.78rem; }
	.ds-horizon-meta { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 0.35rem; color: #8fa1b2; font-size: 0.72rem; }
	.ds-route-graph-canvas { margin: 0.8rem 0 0; overflow: hidden; border: 1px solid rgba(120, 165, 207, 0.14); border-radius: 7px; background: radial-gradient(circle at 50% 50%, rgba(64, 131, 202, 0.08), transparent 65%); }
	.ds-route-graph-canvas svg { display: block; width: 100%; min-height: 12rem; }
	.ds-route-graph-canvas line { stroke: #5e88b0; stroke-dasharray: 3 3; stroke-width: 1.2; }
	.ds-route-node rect { fill: rgba(24, 37, 49, 0.96); stroke: rgba(140, 187, 228, 0.56); stroke-width: 1; }
	.ds-route-node-start rect { fill: rgba(64, 131, 202, 0.22); stroke: #6ca8dc; }
	.ds-route-node-requirement rect { fill: rgba(137, 217, 155, 0.1); stroke: rgba(137, 217, 155, 0.5); }
	.ds-route-node-label { fill: #edf4fb; font-size: 9px; font-weight: 700; }
	.ds-route-node-meta { fill: #9bb0c2; font-size: 7px; }
	.ds-route-graph-fallback { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.5rem; margin: 0.75rem 0 0; padding: 0.7rem 0 0; border-top: 1px solid rgba(255, 255, 255, 0.07); list-style: none; }
	.ds-route-graph-fallback li { display: flex; align-items: flex-start; gap: 0.45rem; min-width: 0; }
	.ds-route-graph-fallback li > span { display: inline-grid; width: 1.25rem; height: 1.25rem; flex: 0 0 auto; place-items: center; border-radius: 50%; background: rgba(64, 131, 202, 0.2); color: #b9d8f4; font-size: 0.68rem; }
	.ds-route-graph-fallback div { display: grid; min-width: 0; gap: 0.08rem; }
	.ds-route-graph-fallback strong { overflow: hidden; color: #dcecff; font-size: 0.72rem; text-overflow: ellipsis; white-space: nowrap; }
	.ds-route-graph-fallback small { overflow: hidden; color: #8295a7; font-size: 0.66rem; text-overflow: ellipsis; white-space: nowrap; }
	.ds-route-graph-empty { color: #8295a7; font-size: 0.75rem; }
	.ds-route-graph-data { margin-top: 0.7rem; color: #bdd7ed; font-size: 0.74rem; }
	.ds-route-graph-data-actions { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; margin-top: 0.7rem; }
	.ds-route-graph-data-actions .ds-route-graph-data { margin-top: 0; }
	.ds-route-graph-data summary { width: fit-content; cursor: pointer; }
	.ds-route-graph-table-wrap { overflow-x: auto; margin-top: 0.45rem; }
	.ds-route-graph-table { width: 100%; border-collapse: collapse; color: #bdcad5; font-size: 0.69rem; }
	.ds-route-graph-table caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
	.ds-route-graph-table th, .ds-route-graph-table td { padding: 0.35rem 0.45rem; border-top: 1px solid rgba(255, 255, 255, 0.07); text-align: left; vertical-align: top; }
	.ds-route-graph-table th:first-child, .ds-route-graph-table td:first-child { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
	@media (max-width: 720px) { .ds-route-graph-fallback { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 520px) { .ds-route-graph-data-actions { align-items: stretch; flex-direction: column; } }
	@media (max-width: 520px) { .ds-route-graph-canvas svg { min-height: 9rem; } .ds-route-graph-fallback { grid-template-columns: 1fr; } }
</style>
