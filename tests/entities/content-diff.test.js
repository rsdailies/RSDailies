import assert from 'node:assert/strict';
import test from 'node:test';
import { createContentManifest, diffContentManifest } from '../../src/entities/content/content-diff.ts';

const baseSection = {
	id: 'daily',
	label: 'Daily',
	game: 'osrs',
	contentVersion: 1,
	verifiedAt: '2026-12-09',
	resetFrequency: 'daily',
	displayOrder: 1,
	items: [{ id: 'one', name: 'One', reset: 'daily' }],
};

test('content manifest fingerprints activities and normalizes section order', () => {
	const manifest = createContentManifest([baseSection, { ...baseSection, id: 'other', label: 'Other' }]);

	assert.deepEqual(
		manifest.map((entry) => entry.id),
		['daily', 'other'],
	);
	assert.equal(manifest[0].activityCount, 1);
	assert.match(manifest[0].activityFingerprint, /^[0-9a-f]{8}$/);
});

test('content diff reports changed, added, and removed sections', () => {
	const current = createContentManifest([
		{ ...baseSection, items: [{ id: 'one', name: 'Updated', reset: 'daily' }] },
		{ ...baseSection, id: 'added', label: 'Added' },
	]);
	const previous = createContentManifest([baseSection, { ...baseSection, id: 'removed', label: 'Removed' }]);
	const diff = diffContentManifest(current, previous);

	assert.deepEqual(
		diff.map((entry) => [entry.id, entry.status]),
		[
			['added', 'added'],
			['daily', 'changed'],
			['removed', 'removed'],
		],
	);
});
