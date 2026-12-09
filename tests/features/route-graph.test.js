import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRouteGraph } from '../../src/features/dashboard/services/route-graph.ts';

test('route graph connects bounded activities to their unique requirements', () => {
	const snapshot = {
		items: [
			{
				key: 'daily::birdhouse',
				name: 'Bird house run',
				sectionLabel: 'Timers',
				sectionGame: 'osrs',
				sectionId: 'daily',
				taskId: 'birdhouse',
				resetFrequency: 'timers',
				resetAt: 2,
				minutesUntilReset: 1,
				priorityScore: 1,
				durationMinutes: 50,
				completed: false,
				pinned: false,
				requirements: [{ kind: 'item', label: 'Bird houses' }],
			},
		],
		activeItems: [
			{
				key: 'daily::birdhouse',
				name: 'Bird house run',
				sectionLabel: 'Timers',
				sectionGame: 'osrs',
				sectionId: 'daily',
				taskId: 'birdhouse',
				resetFrequency: 'timers',
				resetAt: 2,
				minutesUntilReset: 1,
				priorityScore: 1,
				durationMinutes: 50,
				completed: false,
				pinned: false,
				requirements: [{ kind: 'item', label: 'Bird houses' }],
			},
		],
		completedItems: [],
		selectedItems: [],
		readyCount: 0,
		completedCount: 0,
		totalCount: 1,
		requirementCount: 1,
	};

	const graph = buildRouteGraph(snapshot);

	assert.deepEqual(
		graph.nodes.map((node) => node.kind),
		['start', 'activity', 'requirement'],
	);
	assert.deepEqual(graph.edges, [
		{ from: 'start', to: 'activity:daily::birdhouse' },
		{ from: 'activity:daily::birdhouse', to: 'requirement:item:Bird houses' },
	]);
});

test('route graph uses only active work and caps graph size', () => {
	const items = Array.from({ length: 6 }, (_, index) => ({
		key: `daily::task-${index}`,
		name: `Task ${index}`,
		sectionLabel: 'Daily',
		sectionGame: 'osrs',
		sectionId: 'daily',
		taskId: `task-${index}`,
		resetFrequency: 'daily',
		resetAt: index,
		minutesUntilReset: index,
		priorityScore: index,
		durationMinutes: 0,
		completed: false,
		pinned: false,
		requirements: [],
	}));
	const graph = buildRouteGraph({
		items,
		activeItems: items,
		selectedItems: [],
		completedItems: [],
		readyCount: 0,
		completedCount: 0,
		totalCount: 6,
		requirementCount: 0,
	});

	assert.equal(graph.items.length, 4);
	assert.equal(graph.nodes.filter((node) => node.kind === 'activity').length, 4);
});
