import type { BoundaryTimezone } from '../../../shared/time/boundaries.ts';
import type { RoutePlanItem, RoutePlanSnapshot } from '../../tracker/services/route-planner.ts';

export type ResetHorizonLaneId = 'rolling' | 'daily' | 'weekly' | 'monthly';

export type ResetHorizonLane = {
	id: ResetHorizonLaneId;
	label: string;
	shortLabel: string;
	resetAt: number;
	minutesUntilReset: number;
	openCount: number;
	totalCount: number;
	completedCount: number;
	completionRate: number;
	items: RoutePlanItem[];
};

const LANE_ORDER: ResetHorizonLaneId[] = ['rolling', 'daily', 'weekly', 'monthly'];

const LANE_META: Record<ResetHorizonLaneId, { label: string; shortLabel: string }> = {
	rolling: { label: 'Rolling timers', shortLabel: 'Timers' },
	daily: { label: 'Daily reset', shortLabel: 'Daily' },
	weekly: { label: 'Weekly reset', shortLabel: 'Weekly' },
	monthly: { label: 'Monthly reset', shortLabel: 'Monthly' },
};

function laneForItem(item: RoutePlanItem): ResetHorizonLaneId {
	if (item.timerId || item.resetFrequency.toLowerCase().includes('timer')) return 'rolling';
	const frequency = item.resetFrequency.toLowerCase();
	if (frequency.includes('month')) return 'monthly';
	if (frequency.includes('week')) return 'weekly';
	return 'daily';
}

function makeEmptyLane(id: ResetHorizonLaneId): ResetHorizonLane {
	return {
		id,
		label: LANE_META[id].label,
		shortLabel: LANE_META[id].shortLabel,
		resetAt: 0,
		minutesUntilReset: 0,
		openCount: 0,
		totalCount: 0,
		completedCount: 0,
		completionRate: 0,
		items: [],
	};
}

/** Groups route items into separate rolling, daily, weekly, and monthly clocks. */
export function buildResetHorizon(
	snapshot: RoutePlanSnapshot,
	now: Date = new Date(),
	_timezone: BoundaryTimezone = 'UTC',
): ResetHorizonLane[] {
	const lanes = new Map(LANE_ORDER.map((id) => [id, makeEmptyLane(id)]));

	for (const item of snapshot.items) {
		const lane = lanes.get(laneForItem(item));
		if (!lane) continue;
		lane.items.push(item);
		lane.totalCount += 1;
		if (item.completed) lane.completedCount += 1;
	}

	const nowMs = now.getTime();
	for (const lane of lanes.values()) {
		lane.items.sort((left, right) => left.resetAt - right.resetAt || left.name.localeCompare(right.name));
		const active = lane.items.filter((item) => !item.completed);
		lane.openCount = active.length;
		lane.resetAt = (active[0] || lane.items[0])?.resetAt || nowMs;
		lane.minutesUntilReset = Math.max(0, Math.round((lane.resetAt - nowMs) / 60_000));
		lane.completionRate = lane.totalCount > 0 ? Math.round((lane.completedCount / lane.totalCount) * 100) : 0;
	}

	return LANE_ORDER.map((id) => lanes.get(id)).filter((lane): lane is ResetHorizonLane => Boolean(lane));
}

export function getHorizonPositionPercent(lane: ResetHorizonLane, lanes: ResetHorizonLane[], now = Date.now()) {
	const populated = lanes.filter((entry) => entry.totalCount > 0);
	const maxResetAt = Math.max(now + 60_000, ...populated.map((entry) => entry.resetAt));
	const span = maxResetAt - now;
	return Math.max(4, Math.min(100, Math.round(((lane.resetAt - now) / span) * 100)));
}
