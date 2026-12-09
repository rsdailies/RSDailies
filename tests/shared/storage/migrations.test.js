import assert from 'node:assert/strict';
import test from 'node:test';

import { getLastMigrationTelemetry, migrateStorageShape } from '../../../src/shared/storage/migrations.ts';
import {
	migrateLegacyCollapsedBlocks,
	migrateLegacyOverviewPins,
	migrateLegacyPageMode,
	migrateLegacySectionValue,
	migrateSectionTaskIds,
	migrateTaskIds,
} from '../../../src/shared/storage/schema-v3.ts';
import { initStorageService, load } from '../../../src/shared/storage/storage-service.ts';
import { createMemoryStorage } from '../../helpers/memory-storage.js';

function profileStorageKey(profileName, key) {
	return `dailyscape:profile:${profileName}:${key}`;
}

const storageKeyBuilder = {
	overviewPins: () => 'overviewPins',
	collapsedBlocks: () => 'collapsedBlocks',
	timers: () => 'timers',
};

test('migrateLegacyPageMode renames legacy timer page values', () => {
	const storage = createMemoryStorage();
	storage.setItem(profileStorageKey('default', 'pageMode'), JSON.stringify('rs3farming'));

	const changed = migrateLegacyPageMode(storage, 'default', 'pageMode', profileStorageKey);

	assert.equal(changed, true);
	assert.equal(JSON.parse(storage.getItem(profileStorageKey('default', 'pageMode'))), 'timers');
});

test('migrateLegacyOverviewPins rewrites legacy timer prefixes', () => {
	const storage = createMemoryStorage();
	storage.setItem(
		profileStorageKey('default', storageKeyBuilder.overviewPins()),
		JSON.stringify({ 'rs3farming::herb-run': true }),
	);

	const changed = migrateLegacyOverviewPins(storage, 'default', profileStorageKey, storageKeyBuilder);

	assert.equal(changed, true);
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'overviewPins'))), {
		'timers::herb-run': true,
	});
});

test('migrateLegacyCollapsedBlocks rewrites legacy group collapse keys', () => {
	const storage = createMemoryStorage();
	storage.setItem(
		profileStorageKey('default', storageKeyBuilder.collapsedBlocks()),
		JSON.stringify({ 'group-collapse-rs3farming': true }),
	);

	const changed = migrateLegacyCollapsedBlocks(storage, 'default', profileStorageKey, storageKeyBuilder);

	assert.equal(changed, true);
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'collapsedBlocks'))), {
		'group-collapse-timers': true,
	});
});

test('migrateLegacySectionValue moves legacy section values to timers', () => {
	const storage = createMemoryStorage();
	storage.setItem(profileStorageKey('default', 'completed:rs3farming'), JSON.stringify({ 'rs3farming::a': true }));

	const changed = migrateLegacySectionValue(storage, 'default', 'completed', profileStorageKey, (value) => value);

	assert.equal(changed, true);
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'completed:timers'))), {
		'rs3farming::a': true,
	});
	assert.equal(storage.getItem(profileStorageKey('default', 'completed:rs3farming')), null);
});

test('migrateSectionTaskIds moves state and overview pins without losing values', () => {
	const storage = createMemoryStorage();
	storage.setItem(
		profileStorageKey('default', 'completed:osrs-weekly'),
		JSON.stringify({ 'miscellania-approval': true, untouched: true }),
	);
	storage.setItem(
		profileStorageKey('default', 'hiddenRows:osrs-weekly'),
		JSON.stringify({ 'miscellania-resources': true }),
	);
	storage.setItem(
		profileStorageKey('default', 'overviewPins'),
		JSON.stringify({ 'osrs-weekly::miscellania-approval': true }),
	);

	const changed = migrateSectionTaskIds(storage, 'default', profileStorageKey, 'osrs-weekly', 'osrs-daily', [
		'miscellania-approval',
		'miscellania-resources',
	]);

	assert.equal(changed, true);
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'completed:osrs-daily'))), {
		'miscellania-approval': true,
	});
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'completed:osrs-weekly'))), {
		untouched: true,
	});
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'hiddenRows:osrs-daily'))), {
		'miscellania-resources': true,
	});
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'overviewPins'))), {
		'osrs-daily::miscellania-approval': true,
	});
});

test('storage initialization executes schema migrations instead of only stamping a version', () => {
	const storage = createMemoryStorage();
	storage.setItem('rsdailies:profiles', JSON.stringify(['default']));
	storage.setItem('rsdailies:active-profile', JSON.stringify('default'));
	const activeProfileKey = (key) => `rsdailies:default:${key}`;
	storage.setItem(activeProfileKey('schemaVersion'), '3');
	storage.setItem(activeProfileKey('completed:osrs-weekly'), JSON.stringify({ 'miscellania-approval': true }));

	initStorageService('default', storage);

	assert.equal(load('completed:osrs-daily', {})['miscellania-approval'], true);
	assert.equal(load('schemaVersion', 0), 5);
	assert.equal(getLastMigrationTelemetry().rolledBack, false);
	assert.equal(getLastMigrationTelemetry().profilesScanned, 1);
});

test('storage migrations restore the original snapshot when a migration fails', () => {
	const storage = createMemoryStorage();
	storage.setItem('rsdailies:profiles', JSON.stringify(['default']));
	storage.setItem('rsdailies:active-profile', JSON.stringify('default'));
	storage.setItem('rsdailies:default:schemaVersion', '3');
	storage.setItem('rsdailies:default:completed:osrs-weekly', JSON.stringify({ 'miscellania-approval': true }));
	const before = Array.from({ length: storage.length }, (_, index) => storage.key(index)).map((key) => [
		key,
		storage.getItem(key),
	]);
	let failOnce = true;
	const failingStorage = {
		get length() {
			return storage.length;
		},
		getItem: (key) => storage.getItem(key),
		key: (index) => storage.key(index),
		removeItem: (key) => storage.removeItem(key),
		setItem: (key, value) => {
			if (failOnce && key.endsWith(':schemaVersion')) {
				failOnce = false;
				throw new Error('simulated migration write failure');
			}
			storage.setItem(key, value);
		},
	};

	assert.throws(() => migrateStorageShape(failingStorage), /simulated migration write failure/);
	const after = Array.from({ length: storage.length }, (_, index) => storage.key(index)).map((key) => [
		key,
		storage.getItem(key),
	]);
	assert.deepEqual(after, before);
	assert.equal(getLastMigrationTelemetry().rolledBack, true);
});

test('migrateTaskIds preserves OSRS state when ids become globally unique', () => {
	const storage = createMemoryStorage();
	storage.setItem(profileStorageKey('default', 'completed:osrs-daily'), JSON.stringify({ 'zaff-battlestaves': true }));
	storage.setItem(
		profileStorageKey('default', 'overviewPins'),
		JSON.stringify({ 'osrs-daily::zaff-battlestaves': true }),
	);

	const changed = migrateTaskIds(storage, 'default', profileStorageKey, 'osrs-daily', {
		'zaff-battlestaves': 'osrs-zaff-battlestaves',
	});

	assert.equal(changed, true);
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'completed:osrs-daily'))), {
		'osrs-zaff-battlestaves': true,
	});
	assert.deepEqual(JSON.parse(storage.getItem(profileStorageKey('default', 'overviewPins'))), {
		'osrs-daily::osrs-zaff-battlestaves': true,
	});
});
