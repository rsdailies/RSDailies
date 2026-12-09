import assert from 'node:assert/strict';
import test from 'node:test';
import { serializeCsv } from '../../../src/shared/utils/csv.ts';

test('CSV serialization preserves columns and escapes spreadsheet-sensitive punctuation', () => {
	const csv = serializeCsv([
		['Name', 'Count', 'Note'],
		['Bird houses', 12, 'Requires, supplies'],
		['Seaweed', null, 'Quoted "value"'],
		['Farm run', 4, 'Line one\nLine two'],
	]);

	assert.equal(
		csv,
		'Name,Count,Note\r\nBird houses,12,"Requires, supplies"\r\nSeaweed,,"Quoted ""value"""\r\nFarm run,4,"Line one\nLine two"',
	);
});

test('CSV serialization handles empty rows and boolean cells deterministically', () => {
	assert.equal(serializeCsv([[], [true, false, undefined]]), '\r\ntrue,false,');
});
