import assert from 'node:assert/strict';

import { TRACKER_PAGES } from '../../src/entities/task/page-definitions.ts';
import { TRACKER_SECTIONS } from '../../src/entities/task/section-definitions.ts';

const sectionIds = new Set();
const pageIds = new Set();
const taskIds = new Set();

function collectTasks(tasks, sectionId) {
	for (const task of tasks || []) {
		assert.ok(task.id && task.name, `Task in ${sectionId} needs an id and name.`);
		assert.equal(taskIds.has(task.id), false, `Task id must be globally unique: ${task.id}`);
		taskIds.add(task.id);
		collectTasks(task.children, sectionId);
		collectTasks(task.childRows, sectionId);
	}
}

for (const section of TRACKER_SECTIONS) {
	assert.equal(sectionIds.has(section.id), false, `Section id must be unique: ${section.id}`);
	sectionIds.add(section.id);
	assert.ok(section.sourceUrls.length > 0, `Section ${section.id} needs at least one source.`);
	assert.match(section.verifiedAt, /^\d{4}-\d{2}-\d{2}$/, `Section ${section.id} has invalid verifiedAt.`);
	collectTasks(section.items, section.id);

	if (section.renderVariant === 'timer-groups') {
		assert.ok(section.groups.length > 0, `Timer section ${section.id} needs timer groups.`);
		for (const group of section.groups) {
			assert.ok(group.id && (group.label || group.name), `Timer group in ${section.id} needs an id and label.`);
			for (const plot of group.plots || []) {
				assert.ok(plot.id && plot.name, `Timer plot in ${section.id} needs an id and name.`);
			}
		}
	}
}

for (const page of TRACKER_PAGES) {
	assert.equal(pageIds.has(page.id), false, `Page id must be unique: ${page.id}`);
	pageIds.add(page.id);
	assert.ok(page.sections.length > 0, `Page ${page.id} needs at least one section.`);
	for (const sectionId of page.sections) {
		assert.equal(sectionIds.has(sectionId), true, `Page ${page.id} references unknown section ${sectionId}.`);
	}
}

assert.equal(
	TRACKER_PAGES.every((page) => page.primaryNav === true),
	true,
	'Tracker pages must explicitly opt into the primary navigation registry.',
);
console.log(
	`Domain invariant audit passed: ${pageIds.size} pages, ${sectionIds.size} sections, ${taskIds.size} nested task ids.`,
);
