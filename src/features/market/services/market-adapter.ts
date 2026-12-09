import type { MarketAdapter, MarketFeedState, MarketGame } from '../../../entities/market/types.ts';

export const MARKET_ADAPTER_IDS: Readonly<Record<MarketGame, string>> = {
	osrs: 'osrs-ge',
	rs3: 'rs3-ge',
};

const MARKET_SOURCE_LABELS: Readonly<Record<MarketGame, string>> = {
	osrs: 'OSRS Grand Exchange feed',
	rs3: 'RS3 Grand Exchange feed',
};

/**
 * The dashboard consumes this boundary, never a network request. A provider can be
 * added behind it once licensing, identifiers, timestamps, rate limits, and cache
 * behavior have been verified for the target game.
 */
export function createUnavailableMarketAdapter(game: MarketGame): MarketAdapter {
	const state: MarketFeedState = {
		game,
		adapterId: MARKET_ADAPTER_IDS[game],
		status: 'unavailable',
		sourceLabel: MARKET_SOURCE_LABELS[game],
		reason: 'No timestamped market provider is configured for this game.',
		history: [],
	};

	return {
		id: state.adapterId,
		game,
		getState: () => ({ ...state, history: [] }),
		getQuote: async () => null,
		getHistory: async () => [],
	};
}

export function getMarketAdapter(game: MarketGame) {
	return createUnavailableMarketAdapter(game);
}

export function getMarketFeedState(game: MarketGame) {
	return getMarketAdapter(game).getState();
}
