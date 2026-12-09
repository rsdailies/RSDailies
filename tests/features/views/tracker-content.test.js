import assert from 'node:assert/strict';
import test from 'node:test';

import { TRACKER_PAGES } from '../../../src/entities/task/page-definitions.ts';
import { TRACKER_SECTIONS } from '../../../src/entities/task/section-definitions.ts';
import {
	getTrackerPage,
	getTrackerSectionsForPage,
	normalizeTrackerView,
} from '../../../src/entities/task/tracker-content.ts';
import { mapPinnedTasks } from '../../../src/features/tracker/services/pins-manager.ts';
import { buildSectionTaskGroups } from '../../../src/features/tracker/services/section-groups.ts';
import { resolveWikiHref } from '../../../src/shared/utils/wiki.ts';

test('tracker page lookup resolves canonical pages', () => {
	const page = getTrackerPage('rs3', 'rs3-tasks', TRACKER_PAGES);

	assert.ok(page);
	assert.equal(page.route, '/rs3/tasks');
});

test('task views normalize invalid values to the first supported view', () => {
	const page = getTrackerPage('rs3', 'rs3-tasks', TRACKER_PAGES);

	assert.equal(normalizeTrackerView(page, 'bad-value'), 'all');
	assert.equal(normalizeTrackerView(page, 'weekly'), 'weekly');
});

test('gathering daily view filters weekly tasks out of the section items', () => {
	const [section] = getTrackerSectionsForPage('rs3', 'rs3-gathering', 'daily', TRACKER_PAGES, TRACKER_SECTIONS);

	assert.ok(section);
	assert.ok(section.items.length > 0);
	assert.ok(section.items.every((task) => task.reset === 'daily'));
});

test('grouped sections honor independent daily and weekly split settings', () => {
	const section = TRACKER_SECTIONS.find((entry) => entry.id === 'gathering');
	assert.ok(section);

	const splitGroups = buildSectionTaskGroups(section, section.items, {
		splitDailyTables: true,
		splitWeeklyTables: true,
	});
	assert.deepEqual(
		splitGroups.map((group) => group.name),
		['Daily', 'Weekly'],
	);

	const combinedDailyGroups = buildSectionTaskGroups(section, section.items, {
		splitDailyTables: false,
		splitWeeklyTables: true,
	});
	assert.equal(combinedDailyGroups[0].name, '');
	assert.ok(combinedDailyGroups[0].tasks.every((task) => task.reset === 'daily'));
	assert.equal(combinedDailyGroups[1].name, 'Weekly');

	const combinedGroups = buildSectionTaskGroups(section, section.items, {
		splitDailyTables: false,
		splitWeeklyTables: false,
	});
	assert.equal(combinedGroups.length, 1);
	assert.equal(combinedGroups[0].name, '');
});

test('osrs task page retains a monthly section when monthly view is advertised', () => {
	const page = getTrackerPage('osrs', 'osrs-tasks', TRACKER_PAGES);

	assert.ok(page);
	assert.ok(page.availableViews.some((view) => view.id === 'monthly'));
	assert.ok(page.sections.includes('osrs-monthly'));
});

test('pinned timer rows use the same task id format as the tracker timer renderer', () => {
	const pinnedTasks = mapPinnedTasks(
		TRACKER_SECTIONS.map((data) => ({ data })),
		{ 'timers::timers::herb-falador': true },
	);

	assert.equal(pinnedTasks.length, 1);
	assert.equal(pinnedTasks[0].id, 'timers::herb-falador');
	assert.equal(pinnedTasks[0].sectionKey, 'timers');
});

test('wiki href resolution supports both slugs and full URLs', () => {
	assert.equal(resolveWikiHref('Vis_wax'), 'https://runescape.wiki/w/Vis_wax');
	assert.equal(resolveWikiHref('https://runescape.wiki/w/Vis_wax'), 'https://runescape.wiki/w/Vis_wax');
});
