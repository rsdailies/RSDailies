import assert from 'node:assert/strict';

import { TRACKER_PAGES } from '../../src/entities/task/page-definitions.ts';
import { TRACKER_SECTIONS } from '../../src/entities/task/section-definitions.ts';

const MAX_AGE_DAYS = 365;
const now = Date.now();
const dayMs = 24 * 60 * 60 * 1000;

function assertFreshMetadata(entry, kind) {
	assert.ok(
		Number.isInteger(entry.contentVersion) && entry.contentVersion > 0,
		`${kind} ${entry.id} needs a positive contentVersion.`,
	);
	assert.match(
		String(entry.verifiedAt || ''),
		/^\d{4}-\d{2}-\d{2}$/,
		`${kind} ${entry.id} needs verifiedAt in YYYY-MM-DD form.`,
	);
	const verifiedAt = Date.parse(`${entry.verifiedAt}T00:00:00Z`);
	assert.ok(Number.isFinite(verifiedAt), `${kind} ${entry.id} has an invalid verifiedAt date.`);
	assert.ok(verifiedAt <= now, `${kind} ${entry.id} has a future verifiedAt date.`);
	assert.ok(now - verifiedAt <= MAX_AGE_DAYS * dayMs, `${kind} ${entry.id} is older than ${MAX_AGE_DAYS} days.`);
	assert.ok(Array.isArray(entry.sourceUrls) && entry.sourceUrls.length > 0, `${kind} ${entry.id} needs sourceUrls.`);
}

function flattenTasks(items = []) {
	return items.flatMap((task) => [
		task,
		...(Array.isArray(task.children) ? flattenTasks(task.children) : []),
		...(Array.isArray(task.childRows) ? flattenTasks(task.childRows) : []),
	]);
}

TRACKER_PAGES.forEach((page) => assertFreshMetadata(page, 'Page'));
TRACKER_SECTIONS.forEach((section) => assertFreshMetadata(section, 'Section'));

const activities = TRACKER_SECTIONS.flatMap((section) =>
	section.renderVariant === 'timer-groups' ? [] : flattenTasks(section.items || []).map((task) => ({ section, task })),
);
const sourceBackedActivities = activities.filter(
	({ task }) => typeof task.wiki === 'string' && task.wiki.trim() !== '',
);
const missingSources = activities.filter(({ task }) => !task.wiki || task.wiki.trim() === '');

console.log(
	`Content freshness passed for ${TRACKER_PAGES.length} pages and ${TRACKER_SECTIONS.length} sections; ${sourceBackedActivities.length}/${activities.length} activities have direct wiki source URLs.`,
);

const gameIds = [...new Set([...TRACKER_PAGES, ...TRACKER_SECTIONS].map((entry) => entry.game))].sort();
for (const game of gameIds) {
	const gamePages = TRACKER_PAGES.filter((page) => page.game === game);
	const gameSections = TRACKER_SECTIONS.filter((section) => section.game === game);
	const gameActivities = activities.filter(({ section }) => section.game === game);
	const gameSourceBacked = gameActivities.filter(
		({ task }) => typeof task.wiki === 'string' && task.wiki.trim() !== '',
	);
	console.log(
		`  ${game.toUpperCase()} freshness: ${gamePages.length} pages, ${gameSections.length} sections, ${gameSourceBacked.length}/${gameActivities.length} activities source-backed.`,
	);
}

if (missingSources.length > 0) {
	console.warn(
		`Activities still needing direct source URLs: ${missingSources.map(({ section, task }) => `${section.id}/${task.id}`).join(', ')}`,
	);
}
