<script lang="ts">
import type { DashboardDataSource } from '@entities/dashboard/types';
import DataSourceBadge from './DataSourceBadge.svelte';

let {
	values = [] as number[],
	label = 'Trend',
	accent = 'var(--ds-link-hover)',
	width = 112,
	height = 32,
	source = { kind: 'live-snapshot' } as DashboardDataSource,
} = $props<{
	values?: number[];
	label?: string;
	accent?: string;
	width?: number;
	height?: number;
	source?: DashboardDataSource;
}>();

const points = $derived.by(() => {
	const source = values.length > 1 ? values : [0, 0];
	const min = Math.min(...source);
	const max = Math.max(...source);
	const span = max - min || 1;
	return source
		.map((value, index) => {
			const x = (index / Math.max(1, source.length - 1)) * width;
			const y = height - ((value - min) / span) * (height - 6) - 3;
			return `${x.toFixed(1)},${y.toFixed(1)}`;
		})
		.join(' ');
});

const summary = $derived(`${label}: ${values.at(-1) ?? 0}; ${values.length} data points`);
</script>

<span class="ds-sparkline-group">
	<span class="ds-sparkline" title={summary}>
		<svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={summary}>
			<polyline points={points} fill="none" stroke={accent} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
		<span class="visually-hidden">{summary}</span>
	</span>
	<DataSourceBadge {source} compact={true} />
</span>

<style>
	.ds-sparkline {
		display: inline-flex;
		align-items: center;
		min-width: 112px;
		color: var(--ds-muted);
	}

	.ds-sparkline-group {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-width: 0;
	}

	.ds-sparkline svg {
		display: block;
		overflow: visible;
	}
</style>
