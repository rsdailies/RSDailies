import assert from 'node:assert/strict';
import test from 'node:test';
import {
	buildActivityHistory,
	listActivityEvents,
	recordActivityEvent,
} from '../../../src/shared/observability/activity-events.ts';

function createMemoryStore() {
	const values = new Map();
	return {
		load(key, fallback) {
			return values.has(key) ? values.get(key) : fallback;
		},
		save(key, value) {
			values.set(key, value);
		},
	};
}

test('activity events keep only normalized profile-safe records', () => {
	const store = createMemoryStore();

	assert.equal(
		recordActivityEvent(
			{
				kind: 'complete',
				sectionId: 'daily',
				taskId: 'daily-challenge',
				at: 1_700_000_000_000,
			},
			{ load: store.load, save: store.save },
		),
		true,
	);
	assert.equal(
		recordActivityEvent({ kind: 'not-a-real-event', sectionId: 'ignored' }, { load: store.load, save: store.save }),
		false,
	);

	const events = listActivityEvents.call(null);
	const stored = store.load('activityEvents', []);
	assert.equal(stored.length, 1);
	assert.equal(stored[0].taskId, 'daily-challenge');
	assert.equal(Object.hasOwn(stored[0], 'name'), false);
	assert.equal(events.length, 0);
});

test('activity history produces stable day buckets and counts event categories', () => {
	const now = new Date('2026-12-09T15:00:00.000Z');
	const events = [
		{ id: '1', kind: 'complete', at: Date.parse('2026-12-09T10:00:00.000Z'), source: 'user' },
		{ id: '2', kind: 'complete', at: Date.parse('2026-12-09T11:00:00.000Z'), source: 'user' },
		{ id: '3', kind: 'timer-start', at: Date.parse('2026-12-08T11:00:00.000Z'), source: 'user' },
		{ id: '4', kind: 'reset', at: Date.parse('2026-12-08T12:00:00.000Z'), source: 'user' },
		{ id: '5', kind: 'complete', at: Date.parse('2026-11-01T12:00:00.000Z'), source: 'user' },
	];

	const history = buildActivityHistory(events, { now, days: 3 });

	assert.deepEqual(
		history.map((bucket) => bucket.date),
		['2026-12-07', '2026-12-08', '2026-12-09'],
	);
	assert.deepEqual(history[1], {
		date: '2026-12-08',
		completed: 0,
		timerStarts: 1,
		resets: 1,
		routeSelections: 0,
	});
	assert.equal(history[2].completed, 2);
});
