import assert from 'node:assert/strict';
import test from 'node:test';

import {
	currentDailyBoundary,
	currentMonthlyBoundary,
	currentWeeklyBoundary,
	nextDailyBoundary,
	nextMonthlyBoundary,
	nextWeeklyBoundary,
} from '../../../src/shared/time/boundaries.ts';

test('UTC boundaries remain anchored to RuneScape reset semantics', () => {
	const now = new Date('2026-12-08T18:30:00.000Z');

	assert.equal(currentDailyBoundary(now, 'UTC').toISOString(), '2026-12-08T00:00:00.000Z');
	assert.equal(nextDailyBoundary(now, 'UTC').toISOString(), '2026-12-09T00:00:00.000Z');
	assert.equal(currentWeeklyBoundary(now, 'UTC').toISOString(), '2026-12-02T00:00:00.000Z');
	assert.equal(nextWeeklyBoundary(now, 'UTC').toISOString(), '2026-12-09T00:00:00.000Z');
	assert.equal(currentMonthlyBoundary(now, 'UTC').toISOString(), '2026-12-01T00:00:00.000Z');
	assert.equal(nextMonthlyBoundary(now, 'UTC').toISOString(), '2027-01-01T00:00:00.000Z');
});

test('local boundaries preserve calendar dates across a DST transition', () => {
	const beforeTransition = new Date(2026, 2, 7, 12, 0, 0);
	const transitionDay = new Date(2026, 2, 8, 12, 0, 0);
	const next = nextDailyBoundary(beforeTransition, 'local');
	const after = nextDailyBoundary(transitionDay, 'local');

	assert.equal(next.getFullYear(), 2026);
	assert.equal(next.getMonth(), 2);
	assert.equal(next.getDate(), 8);
	assert.equal(next.getHours(), 0);
	assert.equal(after.getFullYear(), 2026);
	assert.equal(after.getMonth(), 2);
	assert.equal(after.getDate(), 9);
	assert.equal(after.getHours(), 0);
});
