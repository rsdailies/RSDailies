import assert from 'node:assert/strict';
import test from 'node:test';
import {
	MAX_MARKET_WATCH_ITEMS,
	addMarketWatchItem,
	evaluateMarketAlert,
	loadMarketWatchlist,
	normalizeMarketWatchlist,
	removeMarketWatchItem,
	saveMarketWatchlist,
	setMarketWatchAlert,
	updateMarketWatchLabel,
} from '../../src/features/market/services/market-watchlist.ts';

test('market watchlists normalize ids, labels, alerts, duplicates, and caps', () => {
	const raw = [
		{ itemId: 4151, label: ' Whip ' },
		{ itemId: '4151', label: 'Duplicate' },
		{ itemId: 'not-an-id', label: 'Rejected' },
		{ itemId: '11832', label: '', alert: { direction: 'below', price: '250000', enabled: true } },
		...Array.from({ length: MAX_MARKET_WATCH_ITEMS + 2 }, (_, index) => ({ itemId: String(20000 + index) })),
	];

	const result = normalizeMarketWatchlist(raw, 'osrs');

	assert.equal(result.length, MAX_MARKET_WATCH_ITEMS);
	assert.deepEqual(result[0], { itemId: '4151', game: 'osrs', label: 'Whip', alert: undefined });
	assert.deepEqual(result[1].alert, { direction: 'below', price: 250000, enabled: true });
	assert.equal(
		result.every((item) => item.game === 'osrs'),
		true,
	);
});

test('market watchlist operations return new arrays and keep profile storage game-scoped', () => {
	const initial = [{ itemId: '4151', game: 'rs3', label: 'Abyssal whip' }];
	const added = addMarketWatchItem(initial, { itemId: '11832', label: 'Rune platebody' }, 'rs3');
	const alerted = setMarketWatchAlert(added, '11832', { direction: 'above', price: 100000, enabled: true });
	const relabeled = updateMarketWatchLabel(alerted, '11832', 'Rune platebody (resolved)');
	const removed = removeMarketWatchItem(relabeled, '4151');
	const saved = new Map();

	saveMarketWatchlist('rs3', removed, (key, value) => saved.set(key, value));

	assert.notEqual(added, initial);
	assert.equal(removed.length, 1);
	assert.equal(removed[0].label, 'Rune platebody (resolved)');
	assert.equal(saved.has('marketWatchlist:rs3'), true);
	assert.equal(saved.has('marketWatchlist:osrs'), false);
	assert.deepEqual(
		loadMarketWatchlist('rs3', (key, fallback) => saved.get(key) ?? fallback),
		removed,
	);
});

test('market thresholds evaluate only an enabled current quote', () => {
	const item = {
		itemId: '4151',
		game: 'osrs',
		label: 'Abyssal whip',
		alert: { direction: 'above', price: 100, enabled: true },
	};
	const quote = { itemId: '4151', itemName: 'Abyssal whip', game: 'osrs', price: 125 };

	assert.equal(evaluateMarketAlert(item, quote)?.triggered, true);
	assert.match(evaluateMarketAlert(item, quote)?.message || '', /at or above 100 gp/);
	assert.equal(
		evaluateMarketAlert({ ...item, alert: { direction: 'below', price: 100, enabled: true } }, quote)?.triggered,
		false,
	);
	assert.equal(evaluateMarketAlert({ ...item, alert: { ...item.alert, enabled: false } }, quote), null);
	assert.equal(evaluateMarketAlert(item, undefined), null);
});
