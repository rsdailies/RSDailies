import assert from 'node:assert/strict';
import test from 'node:test';
import { queryDashboard } from '../../src/features/dashboard/services/dashboard-query.ts';

const NOW = new Date('2026-12-09T12:00:00.000Z');
const snapshot = {
	totalCount: 10,
	activeCount: 6,
	readyCount: 2,
	completedCount: 5,
};

test('dashboard query labels current metrics as a live snapshot when history is empty', () => {
	const result = queryDashboard(snapshot, [], { now: NOW, days: 7 });

	assert.equal(result.hasHistory, false);
	assert.deepEqual(result.sparklineValues, [4, 6, 2, 4]);
	assert.equal(result.completionRate, 50);
	assert.equal(result.historySource.kind, 'live-snapshot');
	assert.equal(result.historySource.asOf, NOW.getTime());
	assert.equal(result.snapshotSource.kind, 'live-snapshot');
});

test('dashboard query uses local event history without manufacturing a current trend', () => {
	const eventAt = Date.parse('2026-12-08T18:00:00.000Z');
	const result = queryDashboard(
		snapshot,
		[
			{ id: 'complete-1', kind: 'complete', at: eventAt, sectionId: 'daily', taskId: 'one', source: 'user' },
			{ id: 'timer-1', kind: 'timer-start', at: eventAt, sectionId: 'timers', taskId: 'one', source: 'user' },
		],
		{ now: NOW, days: 7 },
	);

	assert.equal(result.hasHistory, true);
	assert.equal(result.historySource.kind, 'local-history');
	assert.equal(result.historySource.asOf, eventAt);
	assert.equal(result.sparklineValues.at(-2), 1);
	assert.equal(result.sparklineValues.at(-1), 0);
	assert.equal(result.snapshotSource.asOf, NOW.getTime());
});
