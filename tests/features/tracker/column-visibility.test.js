import assert from 'node:assert/strict';
import test from 'node:test';
import {
	getTableColumnLabel,
	normalizeTableColumnWidth,
	normalizeTableColumns,
	normalizeTablePresetName,
	orderTableColumns,
} from '../../../src/shared/ui/table-columns.ts';

test('table column normalization removes empty and duplicate ids without changing order', () => {
	assert.deepEqual(
		normalizeTableColumns(['activity_col_notes', '', 'activity_col_notes', null], ['activity_col_name']),
		['activity_col_notes'],
	);
});

test('table column normalization falls back when content has no usable columns', () => {
	assert.deepEqual(normalizeTableColumns([null, 4], ['activity_col_name', 'activity_col_status']), [
		'activity_col_name',
		'activity_col_status',
	]);
});

test('table column labels are human-readable for known and custom columns', () => {
	assert.equal(getTableColumnLabel('activity_col_status'), 'Status');
	assert.equal(getTableColumnLabel('custom_col_requirements'), 'requirements');
});

test('table column ordering keeps saved columns first and appends new columns', () => {
	assert.deepEqual(
		orderTableColumns(
			['activity_col_status', 'missing', 'activity_col_name'],
			['activity_col_name', 'activity_col_notes', 'activity_col_status'],
		),
		['activity_col_status', 'activity_col_name', 'activity_col_notes'],
	);
});

test('table column widths are bounded and fall back to known defaults', () => {
	assert.equal(normalizeTableColumnWidth(undefined, 'activity_col_name'), 280);
	assert.equal(normalizeTableColumnWidth(20, 'activity_col_notes'), 64);
	assert.equal(normalizeTableColumnWidth(1000, 'activity_col_notes'), 640);
});

test('table preset names are normalized for safe profile storage', () => {
	assert.equal(normalizeTablePresetName('  Focus   mode  '), 'Focus mode');
	assert.equal(normalizeTablePresetName(''), '');
});
