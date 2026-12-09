import assert from 'node:assert/strict';
import test from 'node:test';

import {
	cleanupReadyTimers,
	getTimerHeaderStatus,
	getTimers,
	pauseTimer,
	resumeTimer,
	startTimer,
} from '../../../src/features/timers/services/timer-runtime.ts';
import { createMemoryStorage } from '../../helpers/memory-storage.js';

function makeDeps(storage) {
	return {
		load: (key, fallback) => {
			const raw = storage.getItem(`rsdailies:default:${key}`);
			return raw === null ? fallback : JSON.parse(raw);
		},
		save: (key, value) => storage.setItem(`rsdailies:default:${key}`, JSON.stringify(value)),
	};
}

test('timer pause and resume preserve the remaining duration', () => {
	const storage = createMemoryStorage();
	const deps = makeDeps(storage);
	const task = { id: 'test-timer', name: 'Test timer', cooldownMinutes: 5 };

	assert.equal(startTimer(task, { ...deps, getSettingsValue: () => ({}) }), true);
	const started = getTimers(deps)['test-timer'];
	assert.ok(started.readyAt > started.startedAt);

	assert.equal(pauseTimer('test-timer', deps), true);
	const paused = getTimers(deps)['test-timer'];
	assert.ok(paused.pausedAt);
	assert.ok(paused.pausedRemainingMs > 0);
	assert.equal(getTimerHeaderStatus(task, deps).state, 'paused');

	assert.equal(resumeTimer('test-timer', deps), true);
	const resumed = getTimers(deps)['test-timer'];
	assert.equal(resumed.pausedAt, undefined);
	assert.equal(resumed.pausedRemainingMs, undefined);
	assert.ok(resumed.readyAt >= resumed.startedAt);
});

test('paused timers are not cleaned up when their original readyAt passes', () => {
	const storage = createMemoryStorage();
	const deps = makeDeps(storage);
	const pausedEntry = {
		id: 'paused-timer',
		name: 'Paused timer',
		timerCategory: 'default',
		startedAt: 1,
		readyAt: 2,
		growthMinutes: 1,
		pausedAt: Date.now(),
		pausedRemainingMs: 60_000,
	};
	deps.save('timers', { 'paused-timer': pausedEntry });

	assert.equal(cleanupReadyTimers(deps), false);
	assert.deepEqual(getTimers(deps)['paused-timer'], pausedEntry);
});

test('active timers are not removed while their readyAt is still in the future', () => {
	const storage = createMemoryStorage();
	const deps = makeDeps(storage);
	const task = { id: 'active-timer', name: 'Active timer', cooldownMinutes: 5 };

	assert.equal(startTimer(task, { ...deps, getSettingsValue: () => ({}) }), true);
	assert.equal(cleanupReadyTimers(deps), false);
	assert.ok(getTimers(deps)['active-timer']);
});

test('timer starts preserve farming metadata and apply speedy growth', () => {
	const storage = createMemoryStorage();
	const deps = makeDeps(storage);
	const task = {
		id: 'herb-timer',
		name: 'Herb run',
		cooldownMinutes: 80,
		timerCategory: 'farming',
		useHerbSetting: true,
	};

	assert.equal(
		startTimer(task, {
			...deps,
			getSettingsValue: () => ({ herbTicks: 3, growthOffsetMinutes: 20 }),
		}),
		true,
	);
	assert.equal(getTimers(deps)['herb-timer'].growthMinutes, 60);
});
