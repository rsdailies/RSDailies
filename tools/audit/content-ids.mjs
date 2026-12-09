import assert from 'node:assert/strict';

import { TRACKER_SECTIONS } from '../../src/entities/task/section-definitions.ts';

const seen = new Map();

function visit(section, task, path) {
	const locations = seen.get(task.id) || [];
	locations.push(path);
	seen.set(task.id, locations);

	for (const child of [...(task.children || []), ...(task.childRows || [])]) {
		visit(section, child, `${section.game}/${section.id}/${child.id}`);
	}
}

for (const section of TRACKER_SECTIONS) {
	for (const task of section.items || []) {
		visit(section, task, `${section.game}/${section.id}/${task.id}`);
	}
}

const duplicates = [...seen.entries()].filter(([, locations]) => locations.length > 1);
assert.equal(
	duplicates.length,
	0,
	`Task ids must be globally unique across games and sections:\n${duplicates
		.map(([id, locations]) => `${id}: ${locations.join(', ')}`)
		.join('\n')}`,
);

console.log(`Content id audit passed for ${seen.size} task ids across ${TRACKER_SECTIONS.length} sections.`);
