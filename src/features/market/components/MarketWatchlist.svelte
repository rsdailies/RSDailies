<script lang="ts">
import type { MarketAlertDirection, MarketGame, MarketThreshold, MarketWatchItem } from '@entities/market/types';

let {
	game,
	items = [],
	selectedItemId,
	onSelect,
	onAdd,
	onRemove,
	onSaveAlert,
	evaluation,
} = $props<{
	game: MarketGame;
	items: MarketWatchItem[];
	selectedItemId: string;
	onSelect: (itemId: string) => void;
	onAdd: (itemId: string) => boolean;
	onRemove: (itemId: string) => void;
	onSaveAlert: (alert: MarketThreshold | undefined) => void;
	evaluation: { triggered: boolean; message: string } | null;
}>();

let itemId = $state('');
let threshold = $state('');
let direction = $state<MarketAlertDirection>('above');
let message = $state('');
const selected = $derived(items.find((item) => item.itemId === selectedItemId));

$effect(() => {
	const alert = selected?.alert;
	if (alert) {
		direction = alert.direction;
		threshold = String(alert.price);
	} else {
		threshold = '';
	}
});

function addItem(event: SubmitEvent) {
	event.preventDefault();
	const normalized = itemId.trim();
	if (!/^\d{1,10}$/.test(normalized)) {
		message = 'Enter a numeric Grand Exchange item ID.';
		return;
	}
	const added = onAdd(normalized);
	itemId = '';
	message = added
		? `Added item ${normalized} to this profile's watchlist.`
		: `Item ${normalized} is already saved or the watchlist is full.`;
}

function saveAlert(event: SubmitEvent) {
	event.preventDefault();
	const price = Number(threshold);
	if (!Number.isFinite(price) || price < 1) {
		message = 'Enter a GP threshold greater than zero.';
		return;
	}
	onSaveAlert({ direction, price: Math.round(price), enabled: true });
	message = 'Threshold saved locally. Delivery is not enabled.';
}

function clearAlert() {
	onSaveAlert(undefined);
	message = 'Threshold cleared.';
}
</script>

<section class="ds-market-watchlist" aria-labelledby="market-watchlist-heading">
	<div class="ds-market-watchlist-heading">
		<div><h4 id="market-watchlist-heading">Profile watchlist</h4><p>Saved locally for this {game.toUpperCase()} profile.</p></div>
		<span>{items.length}/8 saved</span>
	</div>
	<div class="ds-market-watch-items" role="list" aria-label="Market watchlist items">
		{#each items as item (item.itemId)}
			<div class:ds-market-watch-selected={item.itemId === selectedItemId} class="ds-market-watch-item" role="listitem">
				<button type="button" class="ds-market-watch-select" aria-pressed={item.itemId === selectedItemId} onclick={() => onSelect(item.itemId)}>{item.label}<small>GE ID {item.itemId}</small></button>
				<button type="button" class="ds-market-watch-remove" aria-label={`Remove ${item.label} from market watchlist`} onclick={() => onRemove(item.itemId)}>Remove</button>
			</div>
		{/each}
		{#if items.length === 0}<p class="ds-market-watch-empty">The default Abyssal whip view is not saved yet. Add items below to build a personal list.</p>{/if}
	</div>
	<form class="ds-market-watch-add" onsubmit={addItem}>
		<label for="market-watch-item-id">Add by GE item ID</label>
		<div><input id="market-watch-item-id" inputmode="numeric" pattern={'[0-9]{1,10}'} maxlength="10" placeholder="e.g. 4151" bind:value={itemId} /><button type="submit">Add item</button></div>
		<small>Item names are resolved from the timestamped provider after adding.</small>
	</form>

	{#if selected}
		<details class="ds-market-alert-details">
			<summary>Set a price threshold for {selected.label}</summary>
			<form class="ds-market-alert-form" onsubmit={saveAlert}>
				<label for="market-alert-direction">Alert when price is</label>
				<select id="market-alert-direction" bind:value={direction}><option value="above">at or above</option><option value="below">at or below</option></select>
				<label for="market-alert-price">GP</label>
				<input id="market-alert-price" type="number" min="1" step="1" inputmode="numeric" placeholder="750000" bind:value={threshold} />
				<div class="ds-market-alert-actions"><button type="submit">Save threshold</button>{#if selected.alert}<button type="button" class="ds-market-alert-clear" onclick={clearAlert}>Clear</button>{/if}</div>
			</form>
			<p class="ds-market-alert-note">Stored per profile. This only evaluates the visible quote; notification and webhook delivery are intentionally separate.</p>
		</details>
	{/if}
	{#if evaluation}<p class:ds-market-alert-triggered={evaluation.triggered} class="ds-market-alert-status" role="status">{evaluation.message}</p>{/if}
	{#if message}<p class="ds-market-watch-message" role="status" aria-live="polite">{message}</p>{/if}
</section>

<style>
	.ds-market-watchlist { margin-top: 0.75rem; padding-top: 0.7rem; border-top: 1px solid rgba(255, 255, 255, 0.08); }
	.ds-market-watchlist-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; }
	.ds-market-watchlist-heading h4 { margin: 0; color: #edf4fb; font-size: 0.84rem; }
	.ds-market-watchlist-heading p { margin: 0.2rem 0 0; color: var(--ds-muted); font-size: 0.7rem; }
	.ds-market-watchlist-heading > span { color: #8295a7; font-size: 0.68rem; }
	.ds-market-watch-items { display: grid; gap: 0.35rem; margin-top: 0.55rem; }
	.ds-market-watch-item { display: flex; align-items: stretch; justify-content: space-between; gap: 0.5rem; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 5px; background: rgba(255, 255, 255, 0.025); }
	.ds-market-watch-selected { border-color: rgba(121, 209, 142, 0.42); background: rgba(121, 209, 142, 0.07); }
	.ds-market-watch-select { display: grid; flex: 1; gap: 0.14rem; min-width: 0; padding: 0.45rem 0.55rem; border: 0; background: transparent; color: #dcecff; cursor: pointer; font: inherit; font-size: 0.73rem; text-align: left; }
	.ds-market-watch-select small { color: #8295a7; font-size: 0.64rem; }
	.ds-market-watch-remove { align-self: center; margin-right: 0.35rem; padding: 0.3rem 0.4rem; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 4px; background: transparent; color: #a9b8c5; cursor: pointer; font: inherit; font-size: 0.64rem; }
	.ds-market-watch-remove:hover, .ds-market-watch-remove:focus-visible { border-color: rgba(240, 173, 78, 0.5); color: #ffe2ae; }
	.ds-market-watch-empty { margin: 0; padding: 0.5rem; border: 1px dashed rgba(255, 255, 255, 0.14); color: #9eacb8; font-size: 0.7rem; }
	.ds-market-watch-add, .ds-market-alert-form { display: grid; gap: 0.35rem; margin-top: 0.6rem; }
	.ds-market-watch-add label, .ds-market-alert-form label { color: #b9c9d7; font-size: 0.68rem; font-weight: 700; }
	.ds-market-watch-add > div { display: flex; gap: 0.35rem; }
	.ds-market-watch-add input, .ds-market-alert-form input, .ds-market-alert-form select { min-height: 2rem; min-width: 0; padding: 0.35rem 0.45rem; border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 4px; background: rgba(0, 0, 0, 0.28); color: #edf4fb; font: inherit; font-size: 0.72rem; }
	.ds-market-watch-add input { flex: 1; }
	.ds-market-watch-add button, .ds-market-alert-form button { min-height: 2rem; padding: 0.3rem 0.55rem; border: 1px solid rgba(112, 164, 214, 0.5); border-radius: 4px; background: rgba(64, 131, 202, 0.2); color: #dcecff; cursor: pointer; font: inherit; font-size: 0.68rem; font-weight: 700; }
	.ds-market-watch-add small, .ds-market-alert-note { color: #8295a7; font-size: 0.65rem; }
	.ds-market-alert-details { margin-top: 0.6rem; color: #bdd7ed; font-size: 0.72rem; }
	.ds-market-alert-details summary { width: fit-content; cursor: pointer; }
	.ds-market-alert-form { grid-template-columns: auto minmax(7rem, 1fr) auto minmax(7rem, 1fr); align-items: center; }
	.ds-market-alert-form select, .ds-market-alert-form input { width: 100%; }
	.ds-market-alert-actions { display: flex; grid-column: 1 / -1; gap: 0.35rem; }
	.ds-market-alert-form .ds-market-alert-clear { border-color: rgba(255, 255, 255, 0.16); background: transparent; color: #a9b8c5; }
	.ds-market-alert-note { margin: 0.4rem 0 0; line-height: 1.4; }
	.ds-market-alert-status, .ds-market-watch-message { margin: 0.5rem 0 0; color: #b9d8f4; font-size: 0.68rem; }
	.ds-market-alert-triggered { color: #ffe2ae; }
	@media (max-width: 520px) { .ds-market-alert-form { grid-template-columns: auto 1fr; } .ds-market-alert-form label:nth-of-type(2) { grid-column: 1; } .ds-market-alert-form input { grid-column: 2; } }
</style>
