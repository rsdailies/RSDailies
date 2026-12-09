import assert from 'node:assert/strict';
import test from 'node:test';
import { validateCommunityPack } from '../../../src/features/content-packs/content-packs.ts';

const validPack = {
	schemaVersion: 1,
	id: 'iron-routines',
	name: 'Iron Routines',
	version: '1.0.0',
	game: 'osrs',
	author: 'Example Author',
	sourceUrl: 'https://example.com/iron-routines',
	license: 'CC BY-SA 4.0',
	provenance: 'Curated from the author guide, reviewed 2026-12-09.',
	sections: [
		{
			id: 'daily',
			label: 'Daily routes',
			resetFrequency: 'daily',
			items: [{ id: 'runes', name: 'Rune stock check', wiki: 'https://oldschool.runescape.wiki/w/Runes' }],
		},
	],
};

test('community pack validation normalizes ids and namespaces task state', () => {
	const result = validateCommunityPack(validPack);

	assert.equal(result.valid, true);
	if (result.valid) {
		assert.equal(result.pack.id, 'iron-routines');
		assert.equal(result.pack.sections[0].items[0].id, 'iron-routines::runes');
		assert.equal(result.pack.enabled, true);
	}
});

test('community pack validation rejects missing provenance and unsafe links', () => {
	const missingProvenance = validateCommunityPack({ ...validPack, provenance: '' });
	const unsafeSource = validateCommunityPack({ ...validPack, sourceUrl: 'javascript:alert(1)' });

	assert.equal(missingProvenance.valid, false);
	assert.equal(unsafeSource.valid, false);
});

test('community pack validation rejects duplicate task ids', () => {
	const result = validateCommunityPack({
		...validPack,
		sections: [
			{
				...validPack.sections[0],
				items: [
					{ id: 'same', name: 'One' },
					{ id: 'same', name: 'Two' },
				],
			},
		],
	});

	assert.equal(result.valid, false);
	if (!result.valid) assert.match(result.message, /Duplicate task id/);
});
