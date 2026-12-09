export type MarketGame = 'rs3' | 'osrs';

export type MarketAlertDirection = 'above' | 'below';

export type MarketThreshold = {
	direction: MarketAlertDirection;
	price: number;
	enabled: boolean;
};

export type MarketWatchItem = {
	itemId: string;
	label: string;
	game: MarketGame;
	alert?: MarketThreshold;
};

export type MarketFeedStatus = 'available' | 'stale' | 'unavailable' | 'error';

export type MarketQuote = {
	itemId: string;
	itemName: string;
	game: MarketGame;
	price: number;
	priceBasis: 'high-low-midpoint';
	highPrice: number;
	lowPrice: number;
	currency: 'gp';
	quotedAt: number;
	updatedAt: number;
	changePercent?: number;
	volume?: number;
};

export type MarketHistoryPoint = {
	at: number;
	price: number;
	highPrice: number;
	lowPrice: number;
	volume?: number;
};

export type MarketFeedState = {
	game: MarketGame;
	adapterId: string;
	status: MarketFeedStatus;
	sourceLabel: string;
	reason: string;
	asOf?: number;
	sourceUrl?: string;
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
