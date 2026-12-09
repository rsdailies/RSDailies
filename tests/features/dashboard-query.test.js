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

test('dashboard analytics reports windowed activity and current reset load separately', () => {
	const result = queryDashboard(
		{
			...snapshot,
			items: [
				{ resetFrequency: 'rolling', completed: false },
				{ resetFrequency: 'rolling', completed: true },
				{ resetFrequency: 'daily', completed: false },
				{ resetFrequency: 'weekly', completed: true },
			],
		},
		[
			{ id: 'complete-1', kind: 'complete', at: Date.parse('2026-12-08T18:00:00.000Z'), source: 'user' },
			{ id: 'incomplete-1', kind: 'incomplete', at: Date.parse('2026-12-08T19:00:00.000Z'), source: 'user' },
			{ id: 'timer-1', kind: 'timer-start', at: Date.parse('2026-12-09T08:00:00.000Z'), source: 'user' },
			{ id: 'reset-1', kind: 'reset', at: Date.parse('2026-12-09T09:00:00.000Z'), source: 'system' },
			{ id: 'old-1', kind: 'complete', at: Date.parse('2026-01-01T09:00:00.000Z'), source: 'user' },
		],
		{ now: NOW, days: 7 },
	);

	assert.equal(result.analytics.days, 7);
	assert.equal(result.analytics.completedEvents, 1);
	assert.equal(result.analytics.incompleteEvents, 1);
	assert.equal(result.analytics.recordedCompletionShare, 50);
	assert.equal(result.analytics.timerStarts, 1);
	assert.equal(result.analytics.resets, 1);
	assert.equal(result.analytics.activeDays, 2);
	assert.equal(result.analytics.cadenceLoad[0].openCount, 1);
	assert.equal(result.analytics.cadenceLoad[0].totalCount, 2);
	assert.equal(result.analytics.cadenceLoad[1].openCount, 1);
	assert.equal(result.analytics.cadenceLoad[2].openCount, 0);
});

test('dashboard analytics exposes only evidence-backed anomaly signals', () => {
	const result = queryDashboard(snapshot, [], {
		now: NOW,
		days: 7,
		clock: { clockShiftDetected: true, shiftMs: -180000 },
		contentChangeCount: 2,
	});

	assert.deepEqual(
		result.analytics.anomalies.map((anomaly) => [anomaly.id, anomaly.severity]),
		[
			['clock-drift', 'warning'],
			['content-freshness', 'warning'],
		],
	);
	assert.match(result.analytics.anomalies[0].evidence, /backward/);
});

test('dashboard analytics identifies repeated automatic catch-up resets', () => {
	const result = queryDashboard(
		snapshot,
		[
			{ id: 'reset-1', kind: 'reset', at: Date.parse('2026-12-08T08:00:00.000Z'), source: 'system' },
			{ id: 'reset-2', kind: 'reset', at: Date.parse('2026-12-09T08:00:00.000Z'), source: 'system' },
		],
		{ now: NOW, days: 7 },
	);

	assert.equal(result.analytics.anomalies[0].id, 'catch-up-reset');
	assert.equal(result.analytics.anomalies[0].severity, 'warning');
});
