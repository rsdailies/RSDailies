<script lang="ts">
import type { DashboardDataSource } from '@entities/dashboard/types';
import type { MarketGame } from '@entities/market/types';
import { getMarketFeedState } from '@features/market/services/market-adapter';
import DataSourceBadge from '@shared/ui/DataSourceBadge.svelte';

let { game = 'rs3' } = $props<{ game?: MarketGame }>();
const feed = $derived(getMarketFeedState(game));
const source = $derived<DashboardDataSource>({ kind: 'unavailable' });
</script>

<section class="ds-market-widget" aria-labelledby="market-intelligence-heading">
	<div class="ds-market-heading">
		<div>
			<p class="ds-command-eyebrow">Provenance-first tools</p>
			<h3 id="market-intelligence-heading">Market intelligence</h3>
			<p class="ds-market-subtitle">Price cards and sparklines appear only when a timestamped game feed is available.</p>
		</div>
		<DataSourceBadge {source} compact={true} />
	</div>

	<div class="ds-market-unavailable" role="status">
		<div class="ds-market-status-mark" aria-hidden="true">—</div>
		<div>
			<strong>Market data unavailable</strong>
			<p>{feed.reason}</p>
			<small>{feed.sourceLabel} · adapter boundary: {feed.adapterId}</small>
		</div>
	</div>

	<details class="ds-market-details">
		<summary>Why there are no prices yet</summary>
		<p>This workspace has the provider boundary, but no feed is enabled until item identifiers, licensing, quote timestamps, stale-data rules, caching, and rate-limit behavior are verified for {game.toUpperCase()}.</p>
	</details>
</section>

<style>
	.ds-market-widget { grid-column: 1 / -1; min-width: 0; padding: 0.85rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; background: linear-gradient(145deg, rgba(17, 20, 28, 0.88), rgba(0, 0, 0, 0.22)); }
	.ds-market-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
	.ds-market-heading h3 { margin: 0; color: #f4f8fc; font-size: 1rem; }
	.ds-market-subtitle { margin: 0.3rem 0 0; color: var(--ds-muted); font-size: 0.78rem; }
	.ds-market-unavailable { display: flex; align-items: flex-start; gap: 0.65rem; margin-top: 0.75rem; padding: 0.75rem; border: 1px dashed rgba(170, 181, 194, 0.32); border-radius: 6px; background: rgba(170, 181, 194, 0.055); }
	.ds-market-status-mark { display: grid; width: 1.5rem; height: 1.5rem; flex: 0 0 auto; place-items: center; border: 1px solid rgba(170, 181, 194, 0.45); border-radius: 50%; color: #b8c4cf; font-weight: 900; }
	.ds-market-unavailable strong { color: #e6edf4; font-size: 0.8rem; }
	.ds-market-unavailable p { margin: 0.25rem 0 0; color: #b7c3ce; font-size: 0.74rem; }
	.ds-market-unavailable small { display: block; margin-top: 0.3rem; color: #81909d; font-size: 0.67rem; }
	.ds-market-details { margin-top: 0.6rem; color: #bdd7ed; font-size: 0.74rem; }
	.ds-market-details summary { width: fit-content; cursor: pointer; }
	.ds-market-details p { max-width: 54rem; margin: 0.45rem 0 0; color: #9eacb8; line-height: 1.45; }
	@media (max-width: 520px) { .ds-market-heading { align-items: stretch; flex-direction: column; gap: 0.55rem; } .ds-market-heading .ds-source-badge { align-self: flex-start; } }
</style>
