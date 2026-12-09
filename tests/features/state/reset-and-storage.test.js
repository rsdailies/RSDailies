import assert from 'node:assert/strict';
import test from 'node:test';

import { upsertCustomTask } from '../../../src/features/custom-tasks/custom-task-state.ts';
import { checkAutoReset } from '../../../src/features/sections/auto-reset.ts';
import { resetSectionView } from '../../../src/features/sections/reset-view.ts';
import { StorageKeyBuilder } from '../../../src/shared/storage/keys-builder.ts';
import * as StorageService from '../../../src/shared/storage/storage-service.ts';
import { createMemoryStorage } from '../../helpers/memory-storage.js';

function initMemoryProfile() {
	const storage = createMemoryStorage();
	StorageService.initStorageService('default', storage);
	return storage;
}

test('storage service isolates profile keys and export tokens', () => {
	initMemoryProfile();
	StorageService.save('alpha', { ok: true });

	StorageService.setActiveProfile('alt');
	StorageService.save('beta', 42);

	StorageService.setActiveProfile('default');
	assert.deepEqual(StorageService.load('alpha', null), { ok: true });
	assert.equal(StorageService.load('beta', null), null);
	assert.ok(StorageService.buildExportToken().length > 10);
});

test('profile names are normalized at the storage namespace boundary', () => {
	const storage = initMemoryProfile();

	assert.equal(StorageService.normalizeProfileName('  main account  '), 'main account');
	assert.equal(StorageService.normalizeProfileName('unsafe:name'), null);
	assert.equal(StorageService.normalizeProfileName('unsafe\nname'), null);
	assert.equal(StorageService.normalizeProfileName(''), null);
	assert.equal(StorageService.normalizeProfileName('x'.repeat(64)), 'x'.repeat(64));
	assert.equal(StorageService.normalizeProfileName('x'.repeat(65)), null);

	StorageService.setActiveProfile('unsafe:name');
	assert.equal(StorageService.getActiveProfile(), 'default');
	assert.deepEqual(StorageService.getAllProfilesGlobal(), ['default']);
	assert.equal(storage.getItem('rsdailies:unsafe:name:settings'), null);
});

test('profile lists always retain default and remove unsafe entries', () => {
	const storage = initMemoryProfile();
	storage.setItem('rsdailies:profiles', JSON.stringify(['valid', 'unsafe:name', '  trimmed  ', 'valid']));

	assert.deepEqual(StorageService.getAllProfilesGlobal(), ['default', 'valid', 'trimmed']);
});

test('deleting a profile clears owned keys and falls back to default', () => {
	const storage = initMemoryProfile();
	StorageService.setActiveProfile('alternate');
	StorageService.save('settings', { densityMode: 'comfortable' });
	StorageService.save('customTasks', [{ id: 'owned-task' }]);

	StorageService.deleteProfile('alternate');

	assert.equal(StorageService.getActiveProfile(), 'default');
	assert.equal(StorageService.getActiveProfileGlobal(), 'default');
	assert.deepEqual(StorageService.getAllProfilesGlobal(), ['default']);
	assert.equal(storage.getItem('rsdailies:alternate:settings'), null);
	assert.equal(storage.getItem('rsdailies:alternate:customTasks'), null);
});

test('default profile cannot be deleted', () => {
	initMemoryProfile();
	StorageService.save('settings', { keep: true });

	StorageService.deleteProfile('default');

	assert.deepEqual(StorageService.getAllProfilesGlobal(), ['default']);
	assert.deepEqual(StorageService.load('settings', null), { keep: true });
});

test('import export preserves unicode-safe payloads and restores the source profile', () => {
	initMemoryProfile();
	StorageService.save('note', { label: 'RuneScape ✓', detail: 'Vis Wax' });

	const token = StorageService.buildExportToken();
	StorageService.setActiveProfile('blank');
	StorageService.save('note', { label: 'Different' });

	const imported = StorageService.importProfileToken(token);
	assert.equal(imported?.profile, 'default');
	assert.deepEqual(StorageService.load('note', null), { label: 'RuneScape ✓', detail: 'Vis Wax' });
	assert.equal(StorageService.getActiveProfile(), 'default');
});

test('import rejects unscoped or invalid profile entries', () => {
	initMemoryProfile();
	const maliciousToken = btoa(
		JSON.stringify({
			profile: 'default',
			profileData: {
				'rsdailies:profiles': '[]',
				'rsdailies:other:settings': 'not-json',
			},
		}),
	);

	const inspection = StorageService.inspectImportToken(maliciousToken);
	assert.equal(inspection.valid, false);
	if (!inspection.valid) assert.match(inspection.message, /unscoped|invalid/i);
	assert.equal(StorageService.importProfileToken(maliciousToken), null);
	assert.deepEqual(StorageService.getAllProfilesGlobal(), ['default']);
});

test('replaceCurrentProfileEntries rewrites the current profile payload', () => {
	initMemoryProfile();
	StorageService.save('alpha', { old: true });
	StorageService.replaceCurrentProfileEntries({
		alpha: { fresh: true },
		beta: 42,
	});

	assert.deepEqual(StorageService.load('alpha', null), { fresh: true });
	assert.equal(StorageService.load('beta', null), 42);
});

test('section reset clears owned view state', () => {
	initMemoryProfile();
	StorageService.save(StorageKeyBuilder.sectionCompletion('rs3daily'), { a: true });
	StorageService.save(StorageKeyBuilder.sectionHiddenRows('rs3daily'), { a: true });

	resetSectionView('rs3daily', {
		load: StorageService.load,
		save: StorageService.save,
		removeKey: StorageService.remove,
	});

	assert.deepEqual(StorageService.load(StorageKeyBuilder.sectionCompletion('rs3daily'), {}), {});
	assert.deepEqual(StorageService.load(StorageKeyBuilder.sectionHiddenRows('rs3daily'), {}), {});
});

test('auto reset clears custom daily completions exactly once after a missed boundary', () => {
	initMemoryProfile();
	upsertCustomTask({ id: 'custom-daily', name: 'Daily thing', reset: 'daily', game: 'rs3' });
	StorageService.save(StorageKeyBuilder.sectionCompletion('custom'), { 'custom-daily': true });
	StorageService.save(StorageKeyBuilder.lastVisit(), Date.now() - 2 * 86400000);

	const changed = checkAutoReset({
		load: StorageService.load,
		save: StorageService.save,
		removeKey: StorageService.remove,
	});

	assert.equal(changed, true);
	assert.deepEqual(StorageService.load(StorageKeyBuilder.sectionCompletion('custom'), {}), {});
	const resetHistory = StorageService.load(StorageKeyBuilder.resetHistory(), []);
	assert.equal(resetHistory.length, 1);
	assert.deepEqual(resetHistory[0].frequencies, ['daily', 'rolling', 'weekly']);
	assert.equal(resetHistory[0].timezone, 'UTC');
	const activityEvents = StorageService.load(StorageKeyBuilder.activityEvents(), []);
	assert.equal(activityEvents.length, 1);
	assert.equal(activityEvents[0].kind, 'reset');
	assert.equal(activityEvents[0].source, 'system');
});
