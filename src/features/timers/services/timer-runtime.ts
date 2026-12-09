import type { TimerDefinition, TrackerTask } from '../../../entities/task/types.ts';
import { recordActivityEvent } from '../../../shared/observability/activity-events.ts';
import { StorageKeyBuilder } from '../../../shared/storage/keys-builder.ts';
import { formatDurationMs } from '../../../shared/time/formatters.ts';
import { getSettings } from '../../settings/settings-service.ts';
import { getTimerMinutes } from './timer-math.ts';

type LoadFn = <T>(key: string, fallback: T) => T;
type SaveFn = (key: string, value: unknown) => void;
type TimerTaskLike = Partial<TimerDefinition & TrackerTask> & {
	id: string;
	name?: string;
	timerCategory?: string;
};

export type TimerRuntimeEntry = {
	id: string;
	name: string;
	timerCategory: string;
	startedAt: number;
	readyAt: number;
	growthMinutes: number;
	pausedAt?: number;
	pausedRemainingMs?: number;
};

export const TIMER_SECTION_KEY = 'timers';
export const LEGACY_TIMER_SECTION_KEY = 'rs3farming';

function getNow() {
	return Date.now();
}

function reader(load?: LoadFn) {
	return load || (<T>(_: string, fallback: T) => fallback);
}

function writer(save?: SaveFn) {
	return save || (() => {});
}

export function isTimerSectionKey(sectionKey: string) {
	return sectionKey === TIMER_SECTION_KEY || sectionKey === LEGACY_TIMER_SECTION_KEY;
}

export function getTimerChildStorageId(taskId: string, childId: string) {
	return StorageKeyBuilder.childTaskStorageId(TIMER_SECTION_KEY, taskId, childId);
}

export function getTimers({ load }: { load?: LoadFn } = {}) {
	const value = reader(load)<Record<string, TimerRuntimeEntry>>(StorageKeyBuilder.timers(), {});
	return value && typeof value === 'object' ? value : {};
}

export function saveTimers(nextTimers: Record<string, TimerRuntimeEntry>, { save }: { save?: SaveFn } = {}) {
	writer(save)(StorageKeyBuilder.timers(), nextTimers);
}

function clearChildProgressForTimer(taskId: string, { load, save }: { load?: LoadFn; save?: SaveFn }) {
	if (!taskId) return false;

	const read = reader(load);
	const write = writer(save);
	const prefix = `${TIMER_SECTION_KEY}::${taskId}::`;
	const completed = {
		...(read<Record<string, boolean>>(StorageKeyBuilder.sectionCompletion(TIMER_SECTION_KEY), {}) || {}),
	};
	const hiddenRows = {
		...(read<Record<string, boolean>>(StorageKeyBuilder.sectionHiddenRows(TIMER_SECTION_KEY), {}) || {}),
	};

	let changed = false;
	Object.keys(completed).forEach((key) => {
		if (key.startsWith(prefix)) {
			delete completed[key];
			changed = true;
		}
	});

	Object.keys(hiddenRows).forEach((key) => {
		if (key.startsWith(prefix)) {
			delete hiddenRows[key];
			changed = true;
		}
	});

	if (changed) {
		write(StorageKeyBuilder.sectionCompletion(TIMER_SECTION_KEY), completed);
		write(StorageKeyBuilder.sectionHiddenRows(TIMER_SECTION_KEY), hiddenRows);
	}

	return changed;
}

export function startTimer(
	task: TimerTaskLike,
	{
		load,
		save,
		getSettingsValue = getSettings,
	}: { load?: LoadFn; save?: SaveFn; getSettingsValue?: typeof getSettings } = {},
) {
	if (!task?.id) return false;

	const minutes = getTimerMinutes(task, getSettingsValue());
	if (!minutes || minutes < 1) return false;

	clearChildProgressForTimer(task.id, { load, save });

	const startedAt = getNow();
	const readyAt = startedAt + minutes * 60 * 1000;
	const timers = { ...getTimers({ load }) };
	timers[task.id] = {
		id: task.id,
		name: task.name || '',
		timerCategory: task.timerCategory || 'default',
		startedAt,
		readyAt,
		growthMinutes: minutes,
	};

	saveTimers(timers, { save });
	recordActivityEvent({ kind: 'timer-start', sectionId: TIMER_SECTION_KEY, taskId: task.id });
	return true;
}

export function clearTimer(taskId: string, { load, save }: { load?: LoadFn; save?: SaveFn } = {}) {
	if (!taskId) return false;

	const timers = { ...getTimers({ load }) };
	const hadTimer = !!timers[taskId];

	if (hadTimer) {
		delete timers[taskId];
		saveTimers(timers, { save });
	}

	const clearedChildren = clearChildProgressForTimer(taskId, { load, save });
	if (hadTimer || clearedChildren) {
		recordActivityEvent({ kind: 'timer-clear', sectionId: TIMER_SECTION_KEY, taskId, source: 'system' });
	}
	return hadTimer || clearedChildren;
}

export function pauseTimer(taskId: string, { load, save }: { load?: LoadFn; save?: SaveFn } = {}) {
	if (!taskId) return false;
	const timers = { ...getTimers({ load }) };
	const entry = timers[taskId];
	if (!entry || entry.pausedAt) return false;

	const now = getNow();
	timers[taskId] = {
		...entry,
		pausedAt: now,
		pausedRemainingMs: Math.max(0, entry.readyAt - now),
	};
	saveTimers(timers, { save });
	recordActivityEvent({ kind: 'timer-pause', sectionId: TIMER_SECTION_KEY, taskId });
	return true;
}

export function resumeTimer(taskId: string, { load, save }: { load?: LoadFn; save?: SaveFn } = {}) {
	if (!taskId) return false;
	const timers = { ...getTimers({ load }) };
	const entry = timers[taskId];
	if (!entry?.pausedAt || !Number.isFinite(entry.pausedRemainingMs)) return false;

	const startedAt = getNow();
	timers[taskId] = {
		...entry,
		startedAt,
		readyAt: startedAt + Math.max(0, entry.pausedRemainingMs || 0),
		pausedAt: undefined,
		pausedRemainingMs: undefined,
	};
	saveTimers(timers, { save });
	recordActivityEvent({ kind: 'timer-resume', sectionId: TIMER_SECTION_KEY, taskId });
	return true;
}

export function cleanupReadyTimers({ load, save }: { load?: LoadFn; save?: SaveFn } = {}) {
	const timers = { ...getTimers({ load }) };
	const now = getNow();
	let changed = false;

	Object.keys(timers).forEach((taskId) => {
		const entry = timers[taskId];

		if (!entry || !Number.isFinite(entry.readyAt)) {
			delete timers[taskId];
			clearChildProgressForTimer(taskId, { load, save });
			changed = true;
			return;
		}

		if (entry.pausedAt) return;

		if (entry.readyAt <= now) {
			delete timers[taskId];
			clearChildProgressForTimer(taskId, { load, save });
			changed = true;
		}
	});

	if (changed) {
		saveTimers(timers, { save });
	}

	return changed;
}

export function getTimerHeaderStatus(task: TimerTaskLike | null | undefined, { load }: { load?: LoadFn } = {}) {
	if (!task?.id) {
		return { state: 'idle', note: task?.note || '' };
	}

	const entry = getTimers({ load })[task.id];
	if (!entry) {
		return { state: 'idle', note: task?.note || '' };
	}

	const remaining = entry.readyAt - getNow();
	if (entry.pausedAt) {
		return {
			state: 'paused',
			note: `Paused with ${formatDurationMs(Math.max(0, entry.pausedRemainingMs || 0))} remaining`,
		};
	}
	if (remaining <= 0) {
		return { state: 'ready', note: 'Ready now' };
	}

	return { state: 'running', note: `Ready in ${formatDurationMs(remaining)}` };
}
