<script lang="ts">
import type { DashboardDataSource } from '@entities/dashboard/types';
import type { MarketFeedState, MarketGame, MarketThreshold, MarketWatchItem } from '@entities/market/types';
import MarketWatchlist from '@features/market/components/MarketWatchlist.svelte';
import { getMarketAdapter } from '@features/market/services/market-adapter';
import { MARKET_DEFAULT_ITEM_ID } from '@features/market/services/market-provider';
import {
	addMarketWatchItem,
	evaluateMarketAlert,
	loadMarketWatchlist,
	removeMarketWatchItem,
	saveMarketWatchlist,
	setMarketWatchAlert,
	updateMarketWatchLabel,
} from '@features/market/services/market-watchlist';
import { STORAGE_EVENT_NAME } from '@shared/storage/namespace';
import { save } from '@shared/storage/storage-service';
import DataExportButton from '@shared/ui/DataExportButton.svelte';
import DataSourceBadge from '@shared/ui/DataSourceBadge.svelte';
import type { CsvRow } from '@shared/utils/csv';

let { game = 'rs3' } = $props<{ game?: MarketGame }>();
let feed = $state<MarketFeedState>({
	game: 'rs3',
	adapterId: 'rs3-ge',
	status: 'unavailable',
	sourceLabel: 'GrandExchange.com',
	reason: 'Market feed is loading through the server-side adapter.',
	history: [],
});
let loading = $state(true);
let watchlist = $state<MarketWatchItem[]>(loadMarketWatchlist(game));
let selectedItemId = $state(MARKET_DEFAULT_ITEM_ID);

$effect(() => {
	const selectedGame = game;
	const saved = loadMarketWatchlist(selectedGame);
	watchlist = saved;
	selectedItemId = saved[0]?.itemId || MARKET_DEFAULT_ITEM_ID;
	if (typeof window === 'undefined') return;
	const refresh = () => {
		const next = loadMarketWatchlist(selectedGame);
		watchlist = next;
		if (selectedItemId !== MARKET_DEFAULT_ITEM_ID && !next.some((item) => item.itemId === selectedItemId)) {
			selectedItemId = next[0]?.itemId || MARKET_DEFAULT_ITEM_ID;
		}
	};
	window.addEventListener(STORAGE_EVENT_NAME, refresh);
	return () => window.removeEventListener(STORAGE_EVENT_NAME, refresh);
});

$effect(() => {
	const selectedGame = game;
	const itemId = selectedItemId;
	const adapter = getMarketAdapter(selectedGame);
	let cancelled = false;
	loading = true;
	feed = adapter.getState();
	void adapter.getQuote(itemId).then(() => {
		if (!cancelled) {
			feed = adapter.getState();
			if (feed.quote && watchlist.some((item) => item.itemId === itemId)) {
				const next = updateMarketWatchLabel(watchlist, itemId, feed.quote.itemName);
				if (next.some((item, index) => item.label !== watchlist[index]?.label)) {
					watchlist = next;
					saveMarketWatchlist(selectedGame, next);
				}
			}
			loading = false;
		}
	});
	return () => {
		cancelled = true;
	};
});

const selectedWatchItem = $derived(watchlist.find((item) => item.itemId === selectedItemId));
const alertEvaluation = $derived(evaluateMarketAlert(selectedWatchItem, feed.quote));

function persistWatchlist(next: MarketWatchItem[]) {
	watchlist = next;
	saveMarketWatchlist(game, next);
}

function addWatchItem(itemId: string) {
	const next = addMarketWatchItem(watchlist, { itemId, label: `Item ${itemId}` }, game);
	if (next.length !== watchlist.length) {
		persistWatchlist(next);
		selectedItemId = itemId;
		return true;
	}
	return false;
}

function removeWatchItem(itemId: string) {
	persistWatchlist(removeMarketWatchItem(watchlist, itemId));
	if (selectedItemId === itemId) selectedItemId = MARKET_DEFAULT_ITEM_ID;
}

function saveAlert(alert: MarketThreshold | undefined) {
	let next = watchlist;
	if (!next.some((item) => item.itemId === selectedItemId)) {
		next = addMarketWatchItem(
			next,
			{ itemId: selectedItemId, label: feed.quote?.itemName || `Item ${selectedItemId}` },
			game,
		);
	}
	persistWatchlist(setMarketWatchAlert(next, selectedItemId, alert));
}

const source = $derived<DashboardDataSource>(
	feed.status === 'available' || feed.status === 'stale'
		? { kind: 'external-feed', asOf: feed.asOf, stale: feed.status === 'stale' }
		: { kind: 'unavailable' },
);
const chart = $derived.by(() => {
	const values = feed.history.map((point) => point.price);
	const width = 640;
	const height = 150;
	const top = 14;
	const bottom = 126;
	const min = Math.min(...values, feed.quote?.lowPrice || Number.POSITIVE_INFINITY);
	const max = Math.max(...values, feed.quote?.highPrice || 1, min + 1);
	const points = values
		.map((value, index) => {
			const x = (index / Math.max(1, values.length - 1)) * width;
			const y = bottom - ((value - min) / Math.max(1, max - min)) * (bottom - top);
			return `${x.toFixed(1)},${y.toFixed(1)}`;
		})
		.join(' ');
	return { width, height, top, bottom, points, min, max };
});

function formatGp(value: number | undefined) {
	return value === undefined
		? '—'
		: `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)} gp`;
}

function formatDate(value: number | undefined) {
	return value
		? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(
				new Date(value),
			)
		: 'Unknown';
}

function formatChange(value: number | undefined) {
	if (value === undefined) return 'Not enough history';
	return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

const marketExportRows = $derived.by((): CsvRow[] => [
	['Time', 'Midpoint (GP/item)', 'High (GP/item)', 'Low (GP/item)', 'Volume', 'Item', 'Source', 'Time interpretation'],
	...feed.history.map((point) => [
		formatDate(point.at),
		point.price,
		point.highPrice,
		point.lowPrice,
		point.volume,
		feed.quote?.itemName || `Item ${selectedItemId}`,
		feed.sourceLabel,
		'Browser local time',
	]),
]);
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

	{#if loading}
		<div class="ds-market-unavailable" role="status" aria-live="polite">
			<div class="ds-market-status-mark" aria-hidden="true">…</div>
			<div><strong>Loading market data</strong><p>Contacting the server-side {game.toUpperCase()} market adapter.</p></div>
		</div>
	{:else if feed.quote}
		<div class:ds-market-quote-stale={feed.status === 'stale'} class="ds-market-quote" role="status">
			<div class="ds-market-quote-main">
				<span>{game.toUpperCase()} · {feed.quote.itemName}</span>
				<strong>{formatGp(feed.quote.price)}</strong>
				<small>High/low midpoint · quoted {formatDate(feed.quote.quotedAt)}</small>
			</div>
			<div class="ds-market-quote-change">
				<span>7-day movement</span>
				<strong>{formatChange(feed.quote.changePercent)}</strong>
				<small>{feed.status === 'stale' ? 'Stale quote — review before acting' : 'Recorded market movement'}</small>
			</div>
		</div>

		<dl class="ds-market-stats">
			<div><dt>Latest high</dt><dd>{formatGp(feed.quote.highPrice)}</dd></div>
			<div><dt>Latest low</dt><dd>{formatGp(feed.quote.lowPrice)}</dd></div>
			<div><dt>Recorded volume</dt><dd>{feed.quote.volume === undefined ? '—' : new Intl.NumberFormat().format(feed.quote.volume)}</dd></div>
			<div><dt>Updated</dt><dd>{formatDate(feed.quote.updatedAt)}</dd></div>
		</dl>

		{#if feed.history.length > 1}
			<figure class="ds-market-chart" aria-labelledby="market-chart-heading">
				<div class="ds-market-chart-heading"><div><h4 id="market-chart-heading">7-day price movement</h4><p>Hourly high/low midpoint from the timestamped feed. Units: GP per item · time: browser local.</p></div><div class="ds-market-chart-actions"><span>{feed.history.length} points</span><DataExportButton filename={`dailyscape-${game}-market-${selectedItemId}.csv`} rows={marketExportRows} label="Export CSV" ariaLabel="Export market price data as CSV" /></div></div>
				<svg viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label={`7-day ${feed.quote.itemName} market chart from ${formatGp(chart.min)} to ${formatGp(chart.max)}`} preserveAspectRatio="none">
					<line x1="0" y1={chart.bottom} x2={chart.width} y2={chart.bottom} />
					<line x1="0" y1={chart.top} x2={chart.width} y2={chart.top} />
					<polyline points={chart.points} />
				</svg>
				<figcaption><span>{formatDate(feed.history[0].at)}</span><span>{formatDate(feed.history.at(-1)?.at)}</span></figcaption>
			</figure>
			<details class="ds-market-details"><summary>View market data table</summary><div class="ds-market-table-wrap"><table class="ds-market-table"><caption>7-day {feed.quote.itemName} price history</caption><thead><tr><th scope="col">Time</th><th scope="col">Midpoint</th><th scope="col">Volume</th></tr></thead><tbody>{#each feed.history as point (point.at)}<tr><th scope="row">{formatDate(point.at)}</th><td>{formatGp(point.price)}</td><td>{point.volume === undefined ? '—' : new Intl.NumberFormat().format(point.volume)}</td></tr>{/each}</tbody></table></div></details>
		{/if}
	<p class="ds-market-attribution">Source: <a href={feed.sourceUrl || 'https://grandexchange.com/developers'} target="_blank" rel="noreferrer">{feed.sourceLabel}</a>. Prices are in GP and are informational, not financial certainty.</p>
	{:else}
		<div class="ds-market-unavailable" role="status" aria-live="polite">
			<div class="ds-market-status-mark" aria-hidden="true">—</div>
			<div>
				<strong>{feed.status === 'error' ? 'Market feed error' : 'Market data unavailable'}</strong>
				<p>{feed.reason}</p>
				<small>{feed.sourceLabel} · adapter boundary: {feed.adapterId}</small>
			</div>
		</div>
		<details class="ds-market-details"><summary>Why there are no prices</summary><p>This panel will not invent a value when the server-side provider fails, returns invalid data, or is unavailable.</p></details>
	{/if}

	<MarketWatchlist
		{game}
		items={watchlist}
		selectedItemId={selectedItemId}
		onSelect={(itemId) => (selectedItemId = itemId)}
		onAdd={addWatchItem}
		onRemove={removeWatchItem}
		onSaveAlert={saveAlert}
		evaluation={alertEvaluation}
	/>
</section>

<style>
	.ds-market-widget { grid-column: 1 / -1; min-width: 0; scroll-margin-top: 5rem; padding: 0.85rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; background: linear-gradient(145deg, rgba(17, 20, 28, 0.88), rgba(0, 0, 0, 0.22)); }
	.ds-market-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
	.ds-market-heading h3 { margin: 0; color: #f4f8fc; font-size: 1rem; }
	.ds-market-subtitle { margin: 0.3rem 0 0; color: var(--ds-muted); font-size: 0.78rem; }
	.ds-market-unavailable { display: flex; align-items: flex-start; gap: 0.65rem; margin-top: 0.75rem; padding: 0.75rem; border: 1px dashed rgba(170, 181, 194, 0.32); border-radius: 6px; background: rgba(170, 181, 194, 0.055); }
	.ds-market-status-mark { display: grid; width: 1.5rem; height: 1.5rem; flex: 0 0 auto; place-items: center; border: 1px solid rgba(170, 181, 194, 0.45); border-radius: 50%; color: #b8c4cf; font-weight: 900; }
	.ds-market-unavailable strong { color: #e6edf4; font-size: 0.8rem; }
	.ds-market-unavailable p { margin: 0.25rem 0 0; color: #b7c3ce; font-size: 0.74rem; }
	.ds-market-unavailable small { display: block; margin-top: 0.3rem; color: #81909d; font-size: 0.67rem; }
	.ds-market-quote { display: flex; align-items: stretch; justify-content: space-between; gap: 0.75rem; margin-top: 0.75rem; padding: 0.75rem; border: 1px solid rgba(121, 209, 142, 0.25); border-radius: 6px; background: rgba(121, 209, 142, 0.055); }
	.ds-market-quote-stale { border-color: rgba(240, 173, 78, 0.45); background: rgba(240, 173, 78, 0.08); }
	.ds-market-quote-main, .ds-market-quote-change { display: grid; gap: 0.16rem; min-width: 0; }
	.ds-market-quote-main > span, .ds-market-quote-change > span { color: #b9c9d7; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; }
	.ds-market-quote-main strong { color: #d9f3df; font-size: 1.5rem; font-variant-numeric: tabular-nums; }
	.ds-market-quote-stale .ds-market-quote-main strong { color: #ffe2ae; }
	.ds-market-quote small { color: #91a59a; font-size: 0.68rem; }
	.ds-market-quote-change { flex: 0 0 auto; align-content: center; text-align: right; }
	.ds-market-quote-change strong { color: #9ce3ac; font-size: 1rem; font-variant-numeric: tabular-nums; }
	.ds-market-quote-stale .ds-market-quote-change strong { color: #ffc86e; }
	.ds-market-quote-change small { max-width: 12rem; }
	.ds-market-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.45rem; margin: 0.6rem 0 0; }
	.ds-market-stats div { min-width: 0; padding: 0.5rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 5px; background: rgba(255, 255, 255, 0.03); }
	.ds-market-stats dt { color: #8fa1b2; font-size: 0.65rem; }
	.ds-market-stats dd { overflow: hidden; margin: 0.18rem 0 0; color: #e3edf6; font-size: 0.76rem; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
	.ds-market-chart { margin: 0.7rem 0 0; padding: 0.7rem; border: 1px solid rgba(120, 165, 207, 0.14); border-radius: 7px; background: radial-gradient(circle at 50% 50%, rgba(64, 131, 202, 0.08), transparent 65%); }
	.ds-market-chart-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
	.ds-market-chart-heading h4 { margin: 0; color: #f4f8fc; font-size: 0.9rem; }
	.ds-market-chart-heading p { margin: 0.25rem 0 0; color: var(--ds-muted); font-size: 0.72rem; }
	.ds-market-chart-actions { flex: 0 0 auto; }
	.ds-market-chart-actions > span { color: #8fa1b2; font-size: 0.68rem; }
	.ds-market-chart svg { display: block; width: 100%; height: 9rem; margin-top: 0.5rem; }
	.ds-market-chart line { stroke: rgba(146, 173, 199, 0.2); stroke-dasharray: 4 4; stroke-width: 1; }
	.ds-market-chart polyline { fill: none; stroke: #79d18e; stroke-linecap: round; stroke-linejoin: round; stroke-width: 3; vector-effect: non-scaling-stroke; }
	.ds-market-chart figcaption { display: flex; justify-content: space-between; margin-top: 0.25rem; color: #8295a7; font-size: 0.65rem; }
	.ds-market-table-wrap { overflow-x: auto; margin-top: 0.45rem; }
	.ds-market-table { width: 100%; border-collapse: collapse; color: #bdcad5; font-size: 0.69rem; }
	.ds-market-table caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
	.ds-market-table th, .ds-market-table td { padding: 0.35rem 0.45rem; border-top: 1px solid rgba(255, 255, 255, 0.07); text-align: right; font-variant-numeric: tabular-nums; }
	.ds-market-table th:first-child { text-align: left; }
	.ds-market-attribution { margin: 0.55rem 0 0; color: #8295a7; font-size: 0.67rem; }
	.ds-market-attribution a { color: #b9d8f4; }
	.ds-market-details { margin-top: 0.6rem; color: #bdd7ed; font-size: 0.74rem; }
	.ds-market-details summary { width: fit-content; cursor: pointer; }
	.ds-market-details p { max-width: 54rem; margin: 0.45rem 0 0; color: #9eacb8; line-height: 1.45; }
	@media (max-width: 720px) { .ds-market-quote { align-items: flex-start; flex-direction: column; } .ds-market-quote-change { text-align: left; } .ds-market-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 520px) { .ds-market-heading { align-items: stretch; flex-direction: column; gap: 0.55rem; } .ds-market-heading .ds-source-badge { align-self: flex-start; } .ds-market-chart-heading { flex-direction: column; gap: 0.2rem; } }
</style>
