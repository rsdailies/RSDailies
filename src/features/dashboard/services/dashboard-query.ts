import type { DashboardDataSource } from '../../../entities/dashboard/types.ts';
import {
	type ActivityEvent,
	type ActivityHistoryBucket,
	buildActivityHistory,
} from '../../../shared/observability/activity-events.ts';

export type DashboardQuerySnapshot = {
	totalCount: number;
	activeCount: number;
	readyCount: number;
	completedCount: number;
};

export type DashboardQueryResult = {
	completionRate: number;
	hasHistory: boolean;
	history: ActivityHistoryBucket[];
	sparklineValues: number[];
	historySource: DashboardDataSource;
	snapshotSource: DashboardDataSource;
};

function latestEventAt(events: ActivityEvent[]) {
	return events.reduce((latest, event) => Math.max(latest, event.at), 0) || undefined;
}

/** Derives dashboard metrics from current state and the profile's local event ledger. */
export function queryDashboard(
	snapshot: DashboardQuerySnapshot,
	events: ActivityEvent[],
	options: { now?: Date; days?: number } = {},
): DashboardQueryResult {
	const now = options.now || new Date();
	const history = buildActivityHistory(events, { now, days: options.days || 30 });
	const hasHistory = history.some((bucket) => bucket.completed || bucket.timerStarts || bucket.resets);
	const completionRate =
		snapshot.totalCount > 0 ? Math.round((snapshot.completedCount / snapshot.totalCount) * 100) : 0;
	const currentSnapshot = [
		Math.max(0, snapshot.totalCount - snapshot.activeCount),
		snapshot.activeCount,
		snapshot.readyCount,
		Math.max(0, snapshot.activeCount - snapshot.readyCount),
	];
	const asOf = now.getTime();

	return {
		completionRate,
		hasHistory,
		history,
		sparklineValues: hasHistory ? history.map((bucket) => bucket.completed) : currentSnapshot,
		historySource: hasHistory
			? { kind: 'local-history', asOf: latestEventAt(events) }
			: { kind: 'live-snapshot', asOf },
		snapshotSource: { kind: 'live-snapshot', asOf },
	};
}
