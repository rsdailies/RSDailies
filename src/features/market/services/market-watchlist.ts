import type {
	MarketAlertDirection,
	MarketGame,
	MarketQuote,
	MarketThreshold,
	MarketWatchItem,
} from '../../../entities/market/types.ts';
import { StorageKeyBuilder } from '../../../shared/storage/keys-builder.ts';
import { load, save } from '../../../shared/storage/storage-service.ts';

export const MAX_MARKET_WATCH_ITEMS = 8;
const MAX_LABEL_LENGTH = 80;

function safeText(value: unknown, fallback: string) {
	if (typeof value !== 'string') return fallback;
	const trimmed = value.trim().slice(0, MAX_LABEL_LENGTH);
	return trimmed || fallback;
}

function safeDirection(value: unknown): value is MarketAlertDirection {
	return value === 'above' || value === 'below';
}

function normalizeThreshold(value: unknown): MarketThreshold | undefined {
	if (!value || typeof value !== 'object') return undefined;
	const candidate = value as Partial<MarketThreshold>;
	if (!safeDirection(candidate.direction)) return undefined;
	const price = typeof candidate.price === 'number' ? Math.round(candidate.price) : Number(candidate.price);
	if (!Number.isFinite(price) || price < 1 || price > 2_147_483_647) return undefined;
	return { direction: candidate.direction, price, enabled: candidate.enabled !== false };
}

export function createMarketWatchItem(value: unknown, game: MarketGame): MarketWatchItem | null {
	if (!value || typeof value !== 'object') return null;
	const candidate = value as Partial<MarketWatchItem>;
	const itemId = typeof candidate.itemId === 'string' ? candidate.itemId.trim() : String(candidate.itemId || '').trim();
	if (!/^\d{1,10}$/.test(itemId)) return null;
	return {
		itemId,
		game,
		label: safeText(candidate.label, `Item ${itemId}`),
		alert: normalizeThreshold(candidate.alert),
	};
}

export function normalizeMarketWatchlist(value: unknown, game: MarketGame) {
	if (!Array.isArray(value)) return [] as MarketWatchItem[];
	const seen = new Set<string>();
	const result: MarketWatchItem[] = [];
	for (const entry of value) {
		const item = createMarketWatchItem(entry, game);
		if (!item || seen.has(item.itemId)) continue;
		seen.add(item.itemId);
		result.push(item);
		if (result.length >= MAX_MARKET_WATCH_ITEMS) break;
	}
	return result;
}

export function loadMarketWatchlist(game: MarketGame, read: typeof load = load) {
	return normalizeMarketWatchlist(read<unknown>(StorageKeyBuilder.marketWatchlist(game), []), game);
}

export function saveMarketWatchlist(game: MarketGame, items: MarketWatchItem[], write: typeof save = save) {
	write(StorageKeyBuilder.marketWatchlist(game), normalizeMarketWatchlist(items, game));
}

export function addMarketWatchItem(items: MarketWatchItem[], candidate: unknown, game: MarketGame) {
	const item = createMarketWatchItem(candidate, game);
	if (!item || items.some((entry) => entry.itemId === item.itemId)) return items;
	return [...items, item].slice(0, MAX_MARKET_WATCH_ITEMS);
}

export function removeMarketWatchItem(items: MarketWatchItem[], itemId: string) {
	return items.filter((item) => item.itemId !== itemId);
}

export function updateMarketWatchLabel(items: MarketWatchItem[], itemId: string, label: string) {
	return items.map((item) => (item.itemId === itemId ? { ...item, label: safeText(label, item.label) } : item));
}

export function setMarketWatchAlert(items: MarketWatchItem[], itemId: string, alert: MarketThreshold | undefined) {
	return items.map((item) => (item.itemId === itemId ? { ...item, alert } : item));
}

export function evaluateMarketAlert(item: MarketWatchItem | undefined, quote: MarketQuote | undefined) {
	if (!item?.alert?.enabled || !quote) return null;
	const { direction, price } = item.alert;
	const triggered = direction === 'above' ? quote.price >= price : quote.price <= price;
	return {
		triggered,
		direction,
		threshold: price,
		message: triggered
			? `${item.label} is ${direction === 'above' ? 'at or above' : 'at or below'} ${price.toLocaleString()} gp.`
			: `${item.label} will alert ${direction === 'above' ? 'at or above' : 'at or below'} ${price.toLocaleString()} gp.`,
	};
}
