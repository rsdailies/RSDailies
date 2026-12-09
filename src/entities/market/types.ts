export type MarketGame = 'rs3' | 'osrs';

export type MarketFeedStatus = 'available' | 'stale' | 'unavailable' | 'error';

export type MarketQuote = {
	itemId: string;
	itemName: string;
	game: MarketGame;
	price: number;
	currency: 'gp';
	quotedAt: number;
	changePercent?: number;
	volume?: number;
};

export type MarketHistoryPoint = {
	at: number;
	price: number;
};

export type MarketFeedState = {
	game: MarketGame;
	adapterId: string;
	status: MarketFeedStatus;
	sourceLabel: string;
	reason: string;
	quote?: MarketQuote;
	history: MarketHistoryPoint[];
};

export type MarketAdapter = {
	id: string;
	game: MarketGame;
	getState(): MarketFeedState;
	getQuote(itemId: string): Promise<MarketQuote | null>;
	getHistory(itemId: string, days: number): Promise<MarketHistoryPoint[]>;
};
