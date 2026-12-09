import type { MarketFeedState, MarketGame, MarketHistoryPoint, MarketQuote } from '../../../entities/market/types.ts';

export const MARKET_PROVIDER_URL = 'https://api.grandexchange.com';
export const MARKET_PROVIDER_PAGE = 'https://grandexchange.com/developers';
export const MARKET_PROVIDER_LABEL = 'GrandExchange.com';
export const MARKET_DEFAULT_ITEM_ID = '4151';
export const MARKET_DEFAULT_RANGE = '7d';

type ProviderItem = {
	game?: unknown;
	id?: unknown;
	name?: unknown;
	price?: {
		high?: unknown;
		low?: unknown;
		high_time?: unknown;
		low_time?: unknown;
		updated_at?: unknown;
	};
};

type ProviderPoint = {
	time?: unknown;
	high?: unknown;
	low?: unknown;
	high_volume?: unknown;
	low_volume?: unknown;
};

type ProviderSeries = { points?: unknown };

function finiteNumber(value: unknown) {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function positiveNumber(value: unknown) {
	const number = finiteNumber(value);
	return number !== null && number >= 0 ? number : null;
}

function timestamp(value: unknown) {
	if (typeof value === 'number' && Number.isFinite(value)) return value > 10_000_000_000 ? value : value * 1000;
	if (typeof value !== 'string') return null;
	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : null;
}

function midpoint(high: number, low: number) {
	return Math.round((high + low) / 2);
}

function normalizePoint(value: unknown): MarketHistoryPoint | null {
	if (!value || typeof value !== 'object') return null;
	const point = value as ProviderPoint;
	const high = positiveNumber(point.high);
	const low = positiveNumber(point.low);
	const at = timestamp(point.time);
	if (high === null || low === null || at === null) return null;
	const highVolume = positiveNumber(
		typeof point.high_volume === 'string' ? Number(point.high_volume) : point.high_volume,
	);
	const lowVolume = positiveNumber(typeof point.low_volume === 'string' ? Number(point.low_volume) : point.low_volume);
	return {
		at,
		highPrice: high,
		lowPrice: low,
		price: midpoint(high, low),
		volume: highVolume === null && lowVolume === null ? undefined : Math.round((highVolume || 0) + (lowVolume || 0)),
	};
}

export function normalizeMarketHistory(value: unknown) {
	const points: unknown[] =
		value && typeof value === 'object' && Array.isArray((value as ProviderSeries).points)
			? ((value as ProviderSeries).points as unknown[])
			: [];
	return points
		.map(normalizePoint)
		.filter((point): point is MarketHistoryPoint => Boolean(point))
		.sort((left, right) => left.at - right.at)
		.slice(-400);
}

export function normalizeMarketQuote(value: unknown, history: MarketHistoryPoint[] = []): MarketQuote | null {
	if (!value || typeof value !== 'object') return null;
	const item = value as ProviderItem;
	const game = item.game === 'osrs' || item.game === 'rs3' ? item.game : null;
	const itemId = typeof item.id === 'number' || typeof item.id === 'string' ? String(item.id) : '';
	const itemName = typeof item.name === 'string' ? item.name.trim() : '';
	const high = positiveNumber(item.price?.high);
	const low = positiveNumber(item.price?.low);
	const quotedAt = timestamp(item.price?.high_time);
	const lowAt = timestamp(item.price?.low_time);
	const updatedAt = timestamp(item.price?.updated_at) || quotedAt || lowAt;
	if (!game || !itemId || !itemName || high === null || low === null || updatedAt === null) return null;
	const historyPoint = history.at(-1);
	const previousPoint = history.at(-2);
	const changePercent =
		previousPoint && previousPoint.price > 0
			? Math.round(
					(((historyPoint?.price || midpoint(high, low)) - previousPoint.price) / previousPoint.price) * 10000,
				) / 100
			: undefined;
	return {
		itemId,
		itemName,
		game,
		price: midpoint(high, low),
		priceBasis: 'high-low-midpoint',
		highPrice: high,
		lowPrice: low,
		currency: 'gp',
		quotedAt: Math.max(quotedAt || 0, lowAt || 0, updatedAt),
		updatedAt,
		changePercent,
		volume: historyPoint?.volume,
	};
}

export function buildMarketFeedState({
	game,
	item,
	series,
	now = Date.now(),
}: {
	game: MarketGame;
	item: unknown;
	series: unknown;
	now?: number;
}): MarketFeedState {
	const history = normalizeMarketHistory(series);
	const quote = normalizeMarketQuote(item, history);
	if (!quote || quote.game !== game) {
		return {
			game,
			adapterId: `${game}-ge`,
			status: 'error',
			sourceLabel: MARKET_PROVIDER_LABEL,
			reason: 'The market provider returned an invalid quote; no price was displayed.',
			history: [],
			sourceUrl: MARKET_PROVIDER_PAGE,
		};
	}
	const staleAfterMs = game === 'osrs' ? 30 * 60 * 1000 : 36 * 60 * 60 * 1000;
	const stale = now - quote.updatedAt > staleAfterMs;
	return {
		game,
		adapterId: `${game}-ge`,
		status: stale ? 'stale' : 'available',
		sourceLabel: MARKET_PROVIDER_LABEL,
		reason: stale
			? 'The latest quote is older than this game feed allows for a fresh display.'
			: 'Timestamped market quote loaded.',
		asOf: quote.updatedAt,
		sourceUrl: MARKET_PROVIDER_PAGE,
		quote,
		history,
	};
}
