import type { TrackerSection, TrackerTask } from '../../../entities/task/types.ts';
import { nextDailyBoundary, nextMonthlyBoundary, nextWeeklyBoundary } from '../../../shared/time/boundaries.ts';
import type { BoundaryTimezone } from '../../../shared/time/boundaries.ts';
import { getTimerPlotTaskId } from '../../timers/services/timer-ids.ts';
import { getTimerMinutes } from '../../timers/services/timer-math.ts';
import type { TimerRuntimeEntry } from '../../timers/services/timer-runtime.ts';

export type PlannerState = {
	completed?: Record<string, Record<string, boolean>>;
	pins?: Record<string, boolean>;
	timers?: Record<string, TimerRuntimeEntry>;
};

export type RoutePlanItem = {
	key: string;
	sectionId: string;
	sectionLabel: string;
	sectionGame: string;
	taskId: string;
	name: string;
	resetFrequency: string;
	resetAt: number;
	minutesUntilReset: number;
	priorityScore: number;
	durationMinutes: number;
	completed: boolean;
	pinned: boolean;
	requirements: NonNullable<TrackerTask['requirements']>;
	activityTier?: TrackerTask['activityTier'];
	activityType?: TrackerTask['activityType'];
	timerId?: string;
	timerState?: 'idle' | 'running' | 'paused' | 'ready';
};

export type RoutePlanSnapshot = {
	items: RoutePlanItem[];
	activeItems: RoutePlanItem[];
	completedItems: RoutePlanItem[];
	selectedItems: RoutePlanItem[];
	readyCount: number;
	completedCount: number;
	totalCount: number;
	requirementCount: number;
};

function flattenTask(task: TrackerTask): TrackerTask[] {
	return [task, ...(task.children || []).flatMap(flattenTask), ...(task.childRows || []).flatMap(flattenTask)];
}

function taskEntries(section: TrackerSection) {
	const entries = (section.items || []).flatMap(flattenTask).map((task) => ({ task, timerId: task.timerId }));

	for (const group of section.groups || []) {
		for (const plot of group.plots || []) {
			entries.push({
				timerId: plot.id,
				task: {
					id: getTimerPlotTaskId(plot.id),
					name: plot.name,
					wiki: plot.wiki,
					note: plot.locationNote || plot.note,
					cooldownMinutes: getTimerMinutes(plot),
				},
			});
		}
	}

	return entries;
}

function nextBoundary(resetFrequency: string, now: Date, timezone: BoundaryTimezone) {
	switch (resetFrequency.toLowerCase()) {
		case 'weekly':
			return nextWeeklyBoundary(now, timezone).getTime();
		case 'monthly':
			return nextMonthlyBoundary(now, timezone).getTime();
		case 'daily':
			return nextDailyBoundary(now, timezone).getTime();
		default:
			return now.getTime() + 24 * 60 * 60 * 1000;
	}
}

function getTimerStatus(entry: TimerRuntimeEntry | undefined, nowMs: number): RoutePlanItem['timerState'] {
	if (!entry) return 'idle';
	if (entry.pausedAt) return 'paused';
	return entry.readyAt <= nowMs ? 'ready' : 'running';
}

function getResetAt(
	section: TrackerSection,
	task: TrackerTask,
	timerId: string | undefined,
	timer: TimerRuntimeEntry | undefined,
	now: Date,
	timezone: BoundaryTimezone,
) {
	if (timer) return timer.readyAt;
	if (timerId && task.cooldownMinutes && task.cooldownMinutes > 0) {
		return now.getTime() + task.cooldownMinutes * 60 * 1000;
	}
	return nextBoundary(section.resetFrequency, now, timezone);
}

function getPriorityScore(
	minutesUntilReset: number,
	task: TrackerTask,
	pinned: boolean,
	timerState: RoutePlanItem['timerState'],
) {
	const urgency = Math.max(0, 1_440 - Math.min(minutesUntilReset, 1_440)) / 1_440;
	const tierBoost = task.activityTier === 'recommended' ? 24 : task.activityTier === 'situational' ? 4 : 10;
	const stateBoost = timerState === 'ready' ? 80 : timerState === 'paused' ? 18 : 0;
	return urgency * 100 + tierBoost + (pinned ? 32 : 0) + stateBoost;
}

/**
 * Builds a cross-section route queue from content DTOs and profile state.
 * The service is intentionally pure so route ordering can be tested without a browser.
 */
export function buildRoutePlan(
	sections: TrackerSection[],
	state: PlannerState = {},
	options: { now?: Date; timezone?: BoundaryTimezone } = {},
): RoutePlanSnapshot {
	const now = options.now || new Date();
	const nowMs = now.getTime();
	const timezone = options.timezone || 'UTC';
	const items = sections.flatMap((section) =>
		taskEntries(section).map(({ task, timerId }) => {
			const key = `${section.id}::${task.id}`;
			const timer = timerId ? state.timers?.[timerId] : undefined;
			const timerState = getTimerStatus(timer, nowMs);
			const resetAt = getResetAt(section, task, timerId, timer, now, timezone);
			const minutesUntilReset = Math.max(0, Math.round((resetAt - nowMs) / 60_000));
			const completed = Boolean(state.completed?.[section.id]?.[task.id]);
			const pinned = Boolean(state.pins?.[key]);

			return {
				key,
				sectionId: section.id,
				sectionLabel: section.label,
				sectionGame: section.game,
				taskId: task.id,
				name: task.name,
				resetFrequency: section.resetFrequency,
				resetAt,
				minutesUntilReset,
				priorityScore: getPriorityScore(minutesUntilReset, task, pinned, timerState),
				durationMinutes: task.cooldownMinutes || 0,
				completed,
				pinned,
				requirements: task.requirements || [],
				activityTier: task.activityTier,
				activityType: task.activityType,
				timerId,
				timerState,
			} satisfies RoutePlanItem;
		}),
	);

	const sorted = items.sort(
		(left, right) =>
			right.priorityScore - left.priorityScore || left.resetAt - right.resetAt || left.name.localeCompare(right.name),
	);
	const activeItems = sorted.filter((item) => !item.completed);
	const completedItems = sorted.filter((item) => item.completed);
	const selectedItems = activeItems.filter((item) => item.pinned);
	const requirementKeys = new Set(
		(selectedItems.length > 0 ? selectedItems : activeItems.slice(0, 6)).flatMap((item) =>
			item.requirements.map((requirement) => `${requirement.kind}:${requirement.label}`),
		),
	);

	return {
		items: sorted,
		activeItems,
		completedItems,
		selectedItems,
		readyCount: activeItems.filter((item) => item.timerState === 'ready').length,
		completedCount: completedItems.length,
		totalCount: items.length,
		requirementCount: requirementKeys.size,
	};
}

export function getPlanRequirements(snapshot: RoutePlanSnapshot) {
	const source = snapshot.selectedItems.length > 0 ? snapshot.selectedItems : snapshot.activeItems.slice(0, 6);
	const requirements = new Map<string, (typeof source)[number]['requirements'][number]>();

	for (const item of source) {
		for (const requirement of item.requirements) {
			const key = `${requirement.kind}:${requirement.label}`;
			if (!requirements.has(key)) requirements.set(key, requirement);
		}
	}

	return Array.from(requirements.values()).sort((left, right) => left.label.localeCompare(right.label));
}
