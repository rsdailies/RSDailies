import assert from 'node:assert/strict';
import test from 'node:test';

import { toTrackerSectionViewModel } from '../../../src/entities/task/view-models.ts';

test('content section DTOs are mapped into tracker view models without mutating source data', () => {
	const dto = {
		id: 'dto-section',
		label: 'DTO section',
		game: 'rs3',
		items: [{ id: 'dto-task', name: 'DTO task', children: [{ id: 'child', name: 'Child' }] }],
		renderVariant: 'standard',
	};

	const viewModel = toTrackerSectionViewModel(dto);
	assert.equal(viewModel.resetFrequency, 'daily');
	assert.equal(viewModel.displayOrder, 100);
	assert.equal(viewModel.items[0].children?.[0].id, 'child');
	assert.notEqual(viewModel.items, dto.items);
	assert.notEqual(viewModel.items[0].children, dto.items[0].children);
});

test('timer DTO groups become timer view models with normalized plot arrays', () => {
	const viewModel = toTrackerSectionViewModel({
		id: 'timer-dto',
		label: 'Timer DTO',
		game: 'osrs',
		renderVariant: 'timer-groups',
		groups: [{ id: 'group', plots: [{ id: 'plot', name: 'Plot', cycleMinutes: 50 }] }],
	});

	assert.equal(viewModel.renderVariant, 'timer-groups');
	assert.equal(viewModel.groups[0].plots?.[0].cycleMinutes, 50);
});
