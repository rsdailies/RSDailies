import { recordActivityEvent } from '../../shared/observability/activity-events.ts';
import { StorageKeyBuilder } from '../../shared/storage/keys-builder.ts';
import { currentDailyBoundary, currentMonthlyBoundary, currentWeeklyBoundary } from '../../shared/time/boundaries.ts';
import { recordResetHistory } from './reset-history.ts';
import { type LoadFn, type RemoveFn, type SaveFn, reader, writer } from './reset-internals.ts';
import {
	clearGatheringCompletions,
	getResettableSectionsForFrequency,
	resetCustomCompletions,
} from './reset-policy.ts';
import { clearCompletionFor } from './reset-storage.ts';

export function checkAutoReset({ load, save, removeKey }: { load?: LoadFn; save?: SaveFn; removeKey?: RemoveFn }) {
	const read = reader(load);
	const write = writer(save);
	const now = Date.now();
	const lastVisit = read<number>(StorageKeyBuilder.lastVisit(), 0);
	const resetTimezone =
		read<{ resetTimezone?: string }>(StorageKeyBuilder.settings(), {}).resetTimezone === 'local' ? 'local' : 'UTC';

	if (lastVisit === 0) {
		write(StorageKeyBuilder.lastVisit(), now);
		return false;
	}

	let changed = false;
	const resetFrequencies: string[] = [];
	const prevDaily = currentDailyBoundary(new Date(now), resetTimezone).getTime();
	const prevWeekly = currentWeeklyBoundary(new Date(now), resetTimezone).getTime();
	const prevMonthly = currentMonthlyBoundary(new Date(now), resetTimezone).getTime();

	if (lastVisit < prevDaily) {
		getResettableSectionsForFrequency('daily').forEach((sectionKey) =>
			clearCompletionFor(sectionKey, { load, save, removeKey }),
		);
		clearGatheringCompletions('daily', { load, save, removeKey });
		getResettableSectionsForFrequency('rolling').forEach((sectionKey) =>
			clearCompletionFor(sectionKey, { load, save, removeKey }),
		);
		resetCustomCompletions('daily', { load, save, removeKey });
		changed = true;
		resetFrequencies.push('daily', 'rolling');
	}

	if (lastVisit < prevWeekly) {
		getResettableSectionsForFrequency('weekly').forEach((sectionKey) =>
			clearCompletionFor(sectionKey, { load, save, removeKey }),
		);
		clearGatheringCompletions('weekly', { load, save, removeKey });
		resetCustomCompletions('weekly', { load, save, removeKey });
		changed = true;
		resetFrequencies.push('weekly');
	}

	if (lastVisit < prevMonthly) {
		getResettableSectionsForFrequency('monthly').forEach((sectionKey) =>
			clearCompletionFor(sectionKey, { load, save, removeKey }),
		);
		resetCustomCompletions('monthly', { load, save, removeKey });
		changed = true;
		resetFrequencies.push('monthly');
	}

	write(StorageKeyBuilder.lastVisit(), now);
	if (changed) {
		recordActivityEvent({ kind: 'reset', source: 'system' }, { load, save });
		recordResetHistory(
			{
				at: now,
				timezone: resetTimezone,
				frequencies: Array.from(new Set(resetFrequencies)),
			},
			{ load, save },
		);
	}
	return changed;
}
