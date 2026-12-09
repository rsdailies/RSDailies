import assert from 'node:assert/strict';
import test from 'node:test';
import {
	createRemoteMarketAdapter,
	createUnavailableMarketAdapter,
} from '../../src/features/market/services/market-adapter.ts';
import {
	buildMarketFeedState,
	normalizeMarketHistory,
	normalizeMarketQuote,
} from '../../src/features/market/services/market-provider.ts';

test('unavailable market adapters never invent a quote or history', async () => {
	for (const game of ['osrs', 'rs3']) {
		const adapter = createUnavailableMarketAdapter(game);
		const state = adapter.getState();

		assert.equal(adapter.game, game);
		assert.equal(state.game, game);
		assert.equal(state.status, 'unavailable');
		assert.equal(state.history.length, 0);
		assert.match(state.reason, /timestamped market provider/i);
		assert.equal(await adapter.getQuote('unknown-item'), null);
		assert.deepEqual(await adapter.getHistory('unknown-item', 30), []);
	}
});

test('remote market adapter normalizes a timestamped quote through the local boundary', async () => {
	const adapter = createRemoteMarketAdapter('osrs', {
		fetcher: async () =>
			new Response(
				JSON.stringify({
					game: 'osrs',
					adapterId: 'osrs-ge',
					status: 'available',
					sourceLabel: 'GrandExchange.com',
					reason: 'Timestamped market quote loaded.',
					asOf: 1_735_000_000_000,
					sourceUrl: 'https://grandexchange.com/developers',
					quote: {
						itemId: '4151',
						itemName: 'Abyssal whip',
						game: 'osrs',
						price: 100,
						priceBasis: 'high-low-midpoint',
						highPrice: 110,
						lowPrice: 90,
						currency: 'gp',
						quotedAt: 1_735_000_000_000,
						updatedAt: 1_735_000_000_000,
					},
					history: [{ at: 1_735_000_000_000, price: 100, highPrice: 110, lowPrice: 90 }],
				}),
			),
	});

	assert.equal(adapter.getState().status, 'unavailable');
	const quote = await adapter.getQuote('4151');
	assert.equal(quote?.itemName, 'Abyssal whip');
	assert.equal(adapter.getState().status, 'available');
	assert.equal((await adapter.getHistory('4151')).length, 1);
});

test('market provider preserves units, midpoint semantics, history bounds, and stale status', () => {
	const now = Date.parse('2026-12-09T12:00:00.000Z');
	const history = normalizeMarketHistory({
		points: [
			{ time: '2026-12-09T10:00:00.000Z', high: 120, low: 80, high_volume: '4', low_volume: '6' },
			{ time: '2026-12-09T11:00:00.000Z', high: 130, low: 90, high_volume: '5', low_volume: '7' },
		],
	});
	const quote = normalizeMarketQuote(
		{
			game: 'rs3',
			id: 4151,
			name: 'Abyssal whip',
			price: {
				high: 130,
				low: 90,
				high_time: '2026-12-09T11:00:00.000Z',
				low_time: '2026-12-09T11:00:00.000Z',
				updated_at: '2026-12-09T11:00:00.000Z',
			},
		},
		history,
	);
	const state = buildMarketFeedState({
		game: 'osrs',
		item: {
			game: 'osrs',
			id: 4151,
			name: 'Abyssal whip',
			price: {
				high: 130,
				low: 90,
				high_time: '2026-12-09T11:00:00.000Z',
				low_time: '2026-12-09T11:00:00.000Z',
				updated_at: '2026-12-09T11:00:00.000Z',
			},
		},
		series: { points: [] },
		now,
	});

	assert.equal(history.at(-1)?.volume, 12);
	assert.equal(quote?.price, 110);
	assert.equal(quote?.priceBasis, 'high-low-midpoint');
	assert.equal(quote?.currency, 'gp');
	assert.equal(state.status, 'stale');
	assert.equal(state.quote?.itemName, 'Abyssal whip');
});
