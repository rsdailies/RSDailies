import type { MarketAdapter, MarketFeedState, MarketGame, MarketQuote } from '../../../entities/market/types.ts';
import { MARKET_DEFAULT_ITEM_ID, MARKET_DEFAULT_RANGE } from './market-provider.ts';

export const MARKET_ADAPTER_IDS: Readonly<Record<MarketGame, string>> = {
	osrs: 'osrs-ge',
	rs3: 'rs3-ge',
};

const MARKET_SOURCE_LABELS: Readonly<Record<MarketGame, string>> = {
	osrs: 'OSRS Grand Exchange feed',
	rs3: 'RS3 Grand Exchange feed',
};

function initialState(game: MarketGame): MarketFeedState {
	return {
		game,
		adapterId: MARKET_ADAPTER_IDS[game],
		status: 'unavailable',
		sourceLabel: MARKET_SOURCE_LABELS[game],
		reason: 'Market feed is loading through the server-side adapter.',
		history: [],
	};
}

/**
 * The dashboard consumes this boundary, never a network request. A provider can be
 * added behind it once licensing, identifiers, timestamps, rate limits, and cache
 * behavior have been verified for the target game.
 */
export function createUnavailableMarketAdapter(game: MarketGame): MarketAdapter {
	const state = { ...initialState(game), reason: 'No timestamped market provider is configured for this game.' };

	return {
		id: state.adapterId,
		game,
		getState: () => ({ ...state, history: [] }),
		getQuote: async () => null,
		getHistory: async () => [],
	};
}

export function createRemoteMarketAdapter(
	game: MarketGame,
	{ fetcher = fetch, endpoint = '/api/market' }: { fetcher?: typeof fetch; endpoint?: string } = {},
): MarketAdapter {
	let state = initialState(game);
	let loadedItemId = '';

	async function load(itemId: string) {
		const safeItemId = /^\d{1,10}$/.test(itemId) ? itemId : MARKET_DEFAULT_ITEM_ID;
		const response = await fetcher(`${endpoint}/${game}/${safeItemId}?range=${MARKET_DEFAULT_RANGE}`, {
			headers: { Accept: 'application/json' },
		});
		const payload = (await response.json()) as Partial<MarketFeedState> & { error?: string };
		if (!response.ok || !payload.quote || payload.game !== game || !Array.isArray(payload.history)) {
			throw new Error(payload.error || 'Market adapter returned an invalid response.');
		}
		state = {
			...state,
			...payload,
			game,
			history: payload.history,
		};
		loadedItemId = safeItemId;
		return state;
	}

	return {
		id: MARKET_ADAPTER_IDS[game],
		game,
		getState: () => ({ ...state, history: [...state.history] }),
		getQuote: async (itemId: string): Promise<MarketQuote | null> => {
			try {
				const next = await load(itemId);
				return next.quote || null;
			} catch (error) {
				state = {
					...state,
					status: 'error',
					reason: error instanceof Error ? error.message : 'Market adapter failed to load a quote.',
				};
				return null;
			}
		},
		getHistory: async (itemId: string) => {
			if (loadedItemId !== itemId) await load(itemId);
			return [...state.history];
		},
	};
}

export function getMarketAdapter(game: MarketGame) {
	return createRemoteMarketAdapter(game);
}

export function getMarketFeedState(game: MarketGame) {
	return getMarketAdapter(game).getState();
}
