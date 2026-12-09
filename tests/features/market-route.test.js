import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from '../../src/pages/api/market/[game]/[itemId].ts';
import { resetRateLimitsForTests } from '../../src/shared/server/rate-limit.ts';

function context(path, headers = {}) {
	const url = new URL(`http://localhost${path}`);
	return {
		params: { game: 'osrs', itemId: '4151' },
		request: new Request(url, { headers }),
		url,
	};
}

test.afterEach(() => {
	resetRateLimitsForTests();
});

test('market API rejects invalid route parameters before contacting a provider', async () => {
	const response = await GET({
		...context('/api/market/osrs/not-an-id'),
		params: { game: 'osrs', itemId: 'not-an-id' },
	});

	assert.equal(response.status, 400);
	assert.match(await response.text(), /invalid/i);
});

test('market API normalizes provider data, adds attribution, and returns cache metadata', async () => {
	const originalFetch = globalThis.fetch;
	globalThis.fetch = async (input) => {
		const url = String(input);
		if (url.includes('/timeseries')) {
			return new Response(
				JSON.stringify({
					points: [{ time: '2026-12-09T11:00:00.000Z', high: 110, low: 90, high_volume: '5', low_volume: '7' }],
				}),
				{ status: 200 },
			);
		}
		return new Response(
			JSON.stringify({
				game: 'osrs',
				id: 4151,
				name: 'Abyssal whip',
				price: {
					high: 110,
					low: 90,
					high_time: '2026-12-09T11:00:00.000Z',
					low_time: '2026-12-09T11:00:00.000Z',
					updated_at: '2026-12-09T11:00:00.000Z',
				},
			}),
			{ status: 200 },
		);
	};

	try {
		const response = await GET(context('/api/market/osrs/4151?range=7d', { 'x-forwarded-for': 'market-route-test' }));
		const payload = await response.json();
		assert.equal(response.status, 200);
		assert.equal(response.headers.get('x-market-provider'), 'GrandExchange.com');
		assert.equal(response.headers.get('cache-control'), 'public, max-age=30, s-maxage=30');
		assert.equal(payload.quote.itemName, 'Abyssal whip');
		assert.equal(payload.quote.price, 100);
		assert.equal(payload.quote.currency, 'gp');
		assert.equal(payload.attribution.label, 'GrandExchange.com');
	} finally {
		globalThis.fetch = originalFetch;
	}
});
