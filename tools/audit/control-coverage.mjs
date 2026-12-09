import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const routes = [
	{
		path: 'index.html',
		label: 'home',
		markers: ['main-nav', 'main-nav-toggle', 'dashboard-container'],
	},
	{
		path: 'rs3/tasks/index.html',
		label: 'RS3 tasks',
		markers: [
			'main-nav',
			'resources-button',
			'profile-button',
			'settings-button',
			'token-button',
			'rs3daily-table',
			'rs3weekly-table',
			'rs3monthly-table',
			'custom-tasks-title',
		],
	},
	{
		path: 'rs3/gathering/index.html',
		label: 'RS3 gathering',
		markers: [
			'main-nav',
			'resources-button',
			'profile-button',
			'settings-button',
			'token-button',
			'gathering-table',
			'custom-tasks-title',
		],
	},
	{
		path: 'rs3/timers/index.html',
		label: 'RS3 timers',
		markers: [
			'main-nav',
			'resources-button',
			'profile-button',
			'settings-button',
			'token-button',
			'timers-container',
			'timers-table',
			'custom-tasks-title',
		],
	},
	{
		path: 'osrs/tasks/index.html',
		label: 'OSRS tasks',
		markers: [
			'main-nav',
			'resources-button',
			'profile-button',
			'settings-button',
			'token-button',
			'osrsdaily-table',
			'osrsweekly-table',
			'osrsmonthly-table',
			'osrstimers-container',
			'osrstimers-table',
			'Tears of Guthix',
			'Bird House 1',
			'Ortus Farm',
			'custom-tasks-title',
		],
	},
	{
		path: 'osrs/ironman/index.html',
		label: 'OSRS Ironman',
		markers: [
			'main-nav',
			'resources-button',
			'profile-button',
			'settings-button',
			'token-button',
			'osrsironman-container',
			'osrsironman-table',
			'Ironman Bird House Route',
			'custom-tasks-title',
		],
	},
];

for (const route of routes) {
	const file = join(root, 'dist', 'client', route.path);
	assert.ok(existsSync(file), `Missing built route for ${route.label}: ${route.path}`);
	const html = readFileSync(file, 'utf8');
	for (const marker of route.markers) {
		assert.ok(html.includes(marker), `${route.label} is missing control/content marker: ${marker}`);
	}
}

console.log(
	`Control coverage audit passed for ${routes.length} built routes and ${routes.reduce((total, route) => total + route.markers.length, 0)} route markers.`,
);
