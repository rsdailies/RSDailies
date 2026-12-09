import assert from 'node:assert/strict';

import { TRACKER_SECTIONS } from '../../src/entities/task/section-definitions.ts';

const rs3Sections = TRACKER_SECTIONS.filter((section) => section.game === 'rs3');
const tasks = rs3Sections.flatMap((section) => (section.items || []).map((task) => ({ section, task })));
const byId = new Map(tasks.map(({ task }) => [task.id, task]));

const removedActivities = [
	'vis-wax',
	'wicked-hood',
	'soul-reaper',
	'divine-locations',
	'crystal-tree-blossom',
	'travelling-merchant',
	'motherlode-maw',
	'wildy-flash-events',
	'sandstone-red-sandstone',
];

for (const id of removedActivities) {
	assert.equal(byId.has(id), false, `Removed or re-cadenced RS3 activity is still present: ${id}`);
}

const dailySection = rs3Sections.find((section) => section.id === 'rs3daily');
assert.ok(dailySection, 'RS3 daily section is required.');
assert.ok(
	dailySection.sourceUrls.some((url) => url.includes('DailyScape_Overhaul') || url.includes('Dailyscape_Overhaul')),
	'RS3 daily content must cite the current DailyScape overhaul source.',
);

const soulReaperWeekly = byId.get('soul-reaper-weekly-cap');
assert.ok(soulReaperWeekly, 'Soul Reaper must be represented by its weekly cap after the overhaul.');
assert.equal(soulReaperWeekly.reset, 'weekly', 'Soul Reaper weekly cap must use weekly reset semantics.');

const missingDirectSources = tasks.filter(({ task }) => !task.wiki || task.wiki.trim() === '');
assert.equal(
	missingDirectSources.length,
	0,
	`RS3 activities missing direct sources: ${missingDirectSources.map(({ task }) => task.id).join(', ')}`,
);

const metadataGaps = tasks.filter(
	({ task }) => !task.activityType || !task.activityTier || !task.accountState || !Array.isArray(task.requirements),
);
assert.equal(
	metadataGaps.length,
	0,
	`RS3 activities missing explicit metadata: ${metadataGaps.map(({ task }) => task.id).join(', ')}`,
);

const classified = tasks.filter(({ task }) => task.activityType).length;
console.log(
	`RS3 content regression audit passed: ${tasks.length} activities, ${classified}/${tasks.length} explicitly classified with account-state metadata, removed/cadence-checked activities absent, and current overhaul source present.`,
);
