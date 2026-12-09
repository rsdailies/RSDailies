import type { APIRoute } from 'astro';
import type { MarketGame } from '../../../../entities/market/types.ts';
import {
	MARKET_DEFAULT_RANGE,
	MARKET_PROVIDER_LABEL,
	MARKET_PROVIDER_PAGE,
	MARKET_PROVIDER_URL,
	buildMarketFeedState,
} from '../../../../features/market/services/market-provider.ts';
import { consumeRateLimit } from '../../../../shared/server/rate-limit.ts';

const USER_AGENT = 'Dailyscape/0.0.1 (+https://github.com/rsdailies/RSDailies)';
const VALID_RANGES = new Set(['1d', '7d', '30d', '90d']);

function json(value: unknown, init: ResponseInit = {}) {
	return new Response(JSON.stringify(value), {
		...init,
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			...init.headers,
		},
	});
}

function isGame(value: string | undefined): value is MarketGame {
	return value === 'osrs' || value === 'rs3';
}

export const GET: APIRoute = async ({ params, request, url }) => {
	const game = params.game;
	const itemId = params.itemId || '';
	if (!isGame(game) || !/^\d{1,10}$/.test(itemId)) {
		return json(
			{ error: 'Market game or item id is invalid.' },
			{ status: 400, headers: { 'Cache-Control': 'no-store' } },
		);
	}

	const clientKey = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'anonymous';
	const rate = consumeRateLimit(`market:${clientKey}:${game}`, { limit: 30 });
	if (!rate.allowed) {
		return json(
			{ error: 'Market feed rate limit reached.', retryAfterSeconds: rate.retryAfterSeconds },
			{
				status: 429,
				headers: {
					'Cache-Control': 'no-store',
					'Retry-After': String(rate.retryAfterSeconds),
					'X-RateLimit-Remaining': '0',
				},
			},
		);
	}

	const range = VALID_RANGES.has(url.searchParams.get('range') || '')
		? url.searchParams.get('range')
		: MARKET_DEFAULT_RANGE;
	const headers = { Accept: 'application/json', 'User-Agent': USER_AGENT };
	const itemUrl = `${MARKET_PROVIDER_URL}/api/items/${game}/${itemId}`;
	const seriesUrl = `${itemUrl}/timeseries?range=${range}`;
	try {
		const [itemResponse, seriesResponse] = await Promise.all([
			fetch(itemUrl, { headers, signal: AbortSignal.timeout(8_000) }),
			fetch(seriesUrl, { headers, signal: AbortSignal.timeout(8_000) }),
		]);
		if (!itemResponse.ok || !seriesResponse.ok) {
			return json(
				{ error: 'Market provider did not return a usable quote.', provider: MARKET_PROVIDER_LABEL },
				{ status: 502, headers: { 'Cache-Control': 'no-store' } },
			);
		}
		const item = await itemResponse.json();
		const series = await seriesResponse.json();
		const state = buildMarketFeedState({ game, item, series });
		if (!state.quote) {
			return json(
				{ error: state.reason, provider: MARKET_PROVIDER_LABEL },
				{ status: 502, headers: { 'Cache-Control': 'no-store' } },
			);
		}
		return json(
			{
				...state,
				attribution: { label: MARKET_PROVIDER_LABEL, url: MARKET_PROVIDER_PAGE },
			},
			{
				status: 200,
				headers: {
					'Cache-Control': 'public, max-age=30, s-maxage=30',
					'X-RateLimit-Remaining': String(rate.remaining),
					'X-Market-Provider': MARKET_PROVIDER_LABEL,
				},
			},
		);
	} catch {
		return json(
			{ error: 'Market provider could not be reached.', provider: MARKET_PROVIDER_LABEL },
			{ status: 502, headers: { 'Cache-Control': 'no-store' } },
		);
	}
};
