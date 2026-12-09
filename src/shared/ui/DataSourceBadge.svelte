<script lang="ts">
import type { DashboardDataSource } from '@entities/dashboard/types';

let { source, compact = false } = $props<{
	source: DashboardDataSource;
	compact?: boolean;
}>();

const sourceLabels: Record<DashboardDataSource['kind'], string> = {
	'live-snapshot': 'Live snapshot',
	'local-history': 'Local history',
	'external-feed': 'External feed',
	unavailable: 'Data unavailable',
};

const sourceDescriptions: Record<DashboardDataSource['kind'], string> = {
	'live-snapshot': 'Calculated from the current tracker state.',
	'local-history': 'Calculated from locally stored activity events on this profile.',
	'external-feed': 'Provided by a timestamped external data source.',
	unavailable: 'A source was not available, so no value was invented.',
};

const label = $derived(sourceLabels[source.kind]);
const description = $derived(`${sourceDescriptions[source.kind]}${source.stale ? ' This source may be stale.' : ''}`);
const formattedAsOf = $derived(
	source.asOf
		? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(source.asOf))
		: '',
);
const accessibleLabel = $derived(
	`${label}${source.stale ? ', stale' : ''}${formattedAsOf ? `, as of ${formattedAsOf}` : ''}`,
);
</script>

<span class:ds-source-badge-compact={compact} class:ds-source-badge-stale={source.stale} class:ds-source-badge-unavailable={source.kind === 'unavailable'} class="ds-source-badge" title={description} aria-label={accessibleLabel}>
	<span class="ds-source-badge-dot" aria-hidden="true"></span>
	<span>{label}</span>
	{#if formattedAsOf}<time datetime={new Date(source.asOf || 0).toISOString()}>· {formattedAsOf}</time>{/if}
</span>

<style>
	.ds-source-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		max-width: 100%;
		padding: 0.2rem 0.42rem;
		border: 1px solid rgba(137, 217, 155, 0.28);
		border-radius: 999px;
		background: rgba(137, 217, 155, 0.08);
		color: #b9e8c2;
		font-size: 0.68rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.ds-source-badge time {
		color: #9fb9a5;
		font-variant-numeric: tabular-nums;
	}

	.ds-source-badge-dot {
		width: 0.4rem;
		height: 0.4rem;
		flex: 0 0 auto;
		border-radius: 50%;
		background: #79d18e;
		box-shadow: 0 0 0 2px rgba(121, 209, 142, 0.12);
	}

	.ds-source-badge-compact {
		font-size: 0.62rem;
	}

	.ds-source-badge-stale {
		border-color: rgba(240, 173, 78, 0.42);
		background: rgba(240, 173, 78, 0.1);
		color: #ffe2ae;
	}

	.ds-source-badge-stale .ds-source-badge-dot {
		background: #f0ad4e;
		box-shadow: 0 0 0 2px rgba(240, 173, 78, 0.12);
	}

	.ds-source-badge-unavailable {
		border-color: rgba(170, 181, 194, 0.35);
		background: rgba(170, 181, 194, 0.08);
		color: #c0cbd5;
	}

	.ds-source-badge-unavailable .ds-source-badge-dot {
		background: #9aa8b5;
		box-shadow: 0 0 0 2px rgba(154, 168, 181, 0.12);
	}
</style>
