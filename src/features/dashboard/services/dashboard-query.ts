import type { DashboardDataSource } from '../../../entities/dashboard/types.ts';
import {
	type ActivityEvent,
	type ActivityHistoryBucket,
	buildActivityHistory,
} from '../../../shared/observability/activity-events.ts';
import { type DashboardAnomaly, buildDashboardAnomalies } from './dashboard-anomalies.ts';

export const DASHBOARD_HISTORY_WINDOWS = [7, 30, 90] as const;
export type DashboardHistoryWindow = (typeof DASHBOARD_HISTORY_WINDOWS)[number];

export type DashboardCadenceLoad = {
	id: 'rolling' | 'daily' | 'weekly' | 'monthly' | 'mixed';
	label: string;
	openCount: number;
	totalCount: number;
};

export type DashboardQuerySnapshot = {
	totalCount: number;
	activeCount: number;
	readyCount: number;
	completedCount: number;
	items?: Array<{ resetFrequency: string; completed: boolean }>;
};

export type DashboardClockSignal = {
	clockShiftDetected: boolean;
	shiftMs: number;
};

export type DashboardAnalytics = {
	days: DashboardHistoryWindow;
	hasHistory: boolean;
	completedEvents: number;
	incompleteEvents: number;
	timerStarts: number;
	resets: number;
	activeDays: number;
	recordedCompletionShare: number | null;
	cadenceLoad: DashboardCadenceLoad[];
	anomalies: DashboardAnomaly[];
};

export type DashboardQueryResult = {
	completionRate: number;
	hasHistory: boolean;
	history: ActivityHistoryBucket[];
	sparklineValues: number[];
	historySource: DashboardDataSource;
	snapshotSource: DashboardDataSource;
	analytics: DashboardAnalytics;
};

export type DashboardQueryMap = Record<DashboardHistoryWindow, DashboardQueryResult>;

function latestEventAt(events: ActivityEvent[]) {
	return events.reduce((latest, event) => Math.max(latest, event.at), 0) || undefined;
}

function eventDateKey(at: number) {
	const date = new Date(at);
	date.setHours(0, 0, 0, 0);
	return date.toISOString().slice(0, 10);
}

function cadenceId(value: string): DashboardCadenceLoad['id'] {
	const normalized = value.trim().toLowerCase();
	if (normalized.includes('rolling') || normalized.includes('timer')) return 'rolling';
	if (normalized.includes('daily')) return 'daily';
	if (normalized.includes('weekly')) return 'weekly';
	if (normalized.includes('monthly')) return 'monthly';
	return 'mixed';
}

function buildCadenceLoad(items: DashboardQuerySnapshot['items'] = []) {
	const definitions: Array<[DashboardCadenceLoad['id'], string]> = [
		['rolling', 'Rolling timers'],
		['daily', 'Daily reset'],
		['weekly', 'Weekly reset'],
		['monthly', 'Monthly reset'],
		['mixed', 'Mixed cadence'],
	];
	const load = new Map(
		definitions.map(
			([id, label]) =>
				[id, { id, label, openCount: 0, totalCount: 0 }] satisfies [DashboardCadenceLoad['id'], DashboardCadenceLoad],
		),
	);

	for (const item of items) {
		const entry = load.get(cadenceId(item.resetFrequency));
		if (!entry) continue;
		entry.totalCount += 1;
		if (!item.completed) entry.openCount += 1;
	}

	return definitions.map(([id]) => load.get(id) as DashboardCadenceLoad);
}

/** Derives dashboard metrics from current state and the profile's local event ledger. */
export function queryDashboard(
	snapshot: DashboardQuerySnapshot,
	events: ActivityEvent[],
	options: {
		now?: Date;
		days?: DashboardHistoryWindow;
		clock?: DashboardClockSignal;
		contentChangeCount?: number;
	} = {},
): DashboardQueryResult {
	const now = options.now || new Date();
	const days = options.days || 30;
	const history = buildActivityHistory(events, { now, days });
	const historyDates = new Set(history.map((bucket) => bucket.date));
	const windowEvents = events.filter((event) => historyDates.has(eventDateKey(event.at)));
	const meaningfulEvents = windowEvents.filter((event) =>
		['complete', 'incomplete', 'timer-start', 'reset'].includes(event.kind),
	);
	const hasHistory = meaningfulEvents.length > 0;
	const completedEvents = windowEvents.filter((event) => event.kind === 'complete').length;
	const incompleteEvents = windowEvents.filter((event) => event.kind === 'incomplete').length;
	const outcomeCount = completedEvents + incompleteEvents;
	const completionRate =
		snapshot.totalCount > 0 ? Math.round((snapshot.completedCount / snapshot.totalCount) * 100) : 0;
	const currentSnapshot = [
		Math.max(0, snapshot.totalCount - snapshot.activeCount),
		snapshot.activeCount,
		snapshot.readyCount,
		Math.max(0, snapshot.activeCount - snapshot.readyCount),
	];
	const asOf = now.getTime();
	const activeDays = new Set(meaningfulEvents.map((event) => eventDateKey(event.at))).size;
	const systemResetCount = windowEvents.filter((event) => event.kind === 'reset' && event.source === 'system').length;

	return {
		completionRate,
		hasHistory,
		history,
		sparklineValues: hasHistory ? history.map((bucket) => bucket.completed) : currentSnapshot,
		historySource: hasHistory
			? { kind: 'local-history', asOf: latestEventAt(meaningfulEvents) }
			: { kind: 'live-snapshot', asOf },
		snapshotSource: { kind: 'live-snapshot', asOf },
		analytics: {
			days,
			hasHistory,
			completedEvents,
			incompleteEvents,
			timerStarts: windowEvents.filter((event) => event.kind === 'timer-start').length,
			resets: windowEvents.filter((event) => event.kind === 'reset').length,
			activeDays,
			recordedCompletionShare: outcomeCount > 0 ? Math.round((completedEvents / outcomeCount) * 100) : null,
			cadenceLoad: buildCadenceLoad(snapshot.items),
			anomalies: buildDashboardAnomalies({
				clockShiftDetected: options.clock?.clockShiftDetected,
				shiftMs: options.clock?.shiftMs,
				contentChangeCount: options.contentChangeCount,
				systemResetCount,
			}),
		},
	};
}
