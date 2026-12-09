import assert from 'node:assert/strict';
import test from 'node:test';
import { getMarketAdapter, getMarketFeedState } from '../../src/features/market/services/market-adapter.ts';

test('OSRS and RS3 market adapters expose an explicit unavailable contract before providers are verified', async () => {
	for (const game of ['osrs', 'rs3']) {
		const adapter = getMarketAdapter(game);
		const state = getMarketFeedState(game);

		assert.equal(adapter.game, game);
		assert.equal(state.game, game);
		assert.equal(state.status, 'unavailable');
		assert.equal(state.history.length, 0);
		assert.match(state.reason, /timestamped market provider/i);
		assert.equal(await adapter.getQuote('unknown-item'), null);
		assert.deepEqual(await adapter.getHistory('unknown-item', 30), []);
	}
});
