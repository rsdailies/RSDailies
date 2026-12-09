import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRoutePlan, getPlanRequirements } from '../../../src/features/tracker/services/route-planner.ts';

const sections = [
	{
		id: 'daily',
		label: 'Dailies',
		game: 'osrs',
		resetFrequency: 'daily',
		displayOrder: 1,
		items: [
			{
				id: 'recommended',
				name: 'Recommended route',
				activityTier: 'recommended',
				requirements: [{ kind: 'item', label: 'Spade' }],
			},
			{
				id: 'optional',
				name: 'Optional route',
				activityTier: 'optional',
			},
		],
	},
	{
		id: 'timers',
		label: 'Timers',
		game: 'osrs',
		resetFrequency: 'rolling',
		displayOrder: 2,
		items: [],
		groups: [
			{
				id: 'bird-houses',
				plots: [{ id: 'bird-1', name: 'Bird House 1', cycleMinutes: 50 }],
			},
		],
	},
];

test('route planner includes timer plots and prioritizes pinned work', () => {
	const now = new Date('2026-12-09T12:00:00.000Z');
	const snapshot = buildRoutePlan(sections, { pins: { 'daily::optional': true }, timers: {} }, { now });

	assert.equal(snapshot.totalCount, 3);
	assert.equal(snapshot.selectedItems[0]?.name, 'Optional route');
	assert.equal(
		snapshot.items.some((item) => item.taskId === 'timers::bird-1'),
		true,
	);
});

test('route planner exposes generated unique requirements from selected tasks', () => {
	const snapshot = buildRoutePlan(sections, { pins: { 'daily::recommended': true } }, { now: new Date() });
	const requirements = getPlanRequirements(snapshot);

	assert.deepEqual(
		requirements.map((requirement) => requirement.label),
		['Spade'],
	);
});

test('route planner marks an active timer ready without changing completion state', () => {
	const now = new Date('2026-12-09T12:00:00.000Z');
	const snapshot = buildRoutePlan(
		sections,
		{
			timers: {
				'bird-1': {
					id: 'bird-1',
					name: 'Bird House 1',
					timerCategory: 'hunter',
					startedAt: now.getTime() - 60 * 60 * 1000,
					readyAt: now.getTime() - 1,
					growthMinutes: 50,
				},
			},
		},
		{ now },
	);

	const timer = snapshot.items.find((item) => item.taskId === 'timers::bird-1');
	assert.equal(timer?.timerState, 'ready');
	assert.equal(timer?.completed, false);
	assert.equal(snapshot.readyCount, 1);
});
