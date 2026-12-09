import assert from 'node:assert/strict';
import test from 'node:test';
import { buildResetHorizon, getHorizonPositionPercent } from '../../src/features/dashboard/services/reset-horizon.ts';

function item(overrides) {
	return {
		key: `${overrides.sectionId}::${overrides.taskId}`,
		sectionLabel: overrides.sectionLabel || 'Activities',
		sectionGame: 'osrs',
		name: overrides.name || overrides.taskId,
		resetFrequency: overrides.resetFrequency || 'daily',
		resetAt: overrides.resetAt,
		minutesUntilReset: 60,
		priorityScore: 1,
		durationMinutes: 0,
		completed: Boolean(overrides.completed),
		pinned: false,
		requirements: [],
		sectionId: overrides.sectionId,
		taskId: overrides.taskId,
		timerId: overrides.timerId,
	};
}

test('reset horizon separates rolling timers from reset cadences and counts completion', () => {
	const now = new Date('2026-12-09T12:00:00.000Z');
	const nowMs = now.getTime();
	const lanes = buildResetHorizon(
		{
			items: [
				item({
					sectionId: 'timers',
					taskId: 'birdhouse',
					resetFrequency: 'timers',
					timerId: 'birdhouse',
					resetAt: nowMs + 50 * 60_000,
				}),
				item({
					sectionId: 'daily',
					taskId: 'shop',
					resetFrequency: 'daily',
					resetAt: nowMs + 12 * 60 * 60_000,
					completed: true,
				}),
				item({
					sectionId: 'weekly',
					taskId: 'penguins',
					resetFrequency: 'weekly',
					resetAt: nowMs + 4 * 24 * 60 * 60_000,
				}),
				item({
					sectionId: 'monthly',
					taskId: 'oyster',
					resetFrequency: 'monthly',
					resetAt: nowMs + 20 * 24 * 60 * 60_000,
				}),
			],
			activeItems: [],
			completedItems: [],
			selectedItems: [],
			readyCount: 0,
			completedCount: 1,
			totalCount: 4,
			requirementCount: 0,
		},
		now,
	);

	assert.deepEqual(
		lanes.map((lane) => lane.id),
		['rolling', 'daily', 'weekly', 'monthly'],
	);
	assert.equal(lanes[0].openCount, 1);
	assert.equal(lanes[1].completedCount, 1);
	assert.equal(lanes[1].completionRate, 100);
	assert.equal(lanes[2].minutesUntilReset, 4 * 24 * 60);
	assert.equal(
		getHorizonPositionPercent(lanes[0], lanes, nowMs) < getHorizonPositionPercent(lanes[3], lanes, nowMs),
		true,
	);
});

test('reset horizon keeps empty clocks visible for an honest schedule', () => {
	const lanes = buildResetHorizon({
		items: [],
		activeItems: [],
		completedItems: [],
		selectedItems: [],
		readyCount: 0,
		completedCount: 0,
		totalCount: 0,
		requirementCount: 0,
	});

	assert.equal(
		lanes.every((lane) => lane.totalCount === 0),
		true,
	);
	assert.equal(
		lanes.every((lane) => lane.resetAt > 0),
		true,
	);
});
